import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../core/infra/auth/session.server.ts";
import {
  loadSupabaseConfigFromEnv,
  SupabaseClientFactory,
} from "../../../../core/infra/supabase/index.ts";
import { resolveFunctionsAuth } from "../../../../core/infra/api/config.ts";
import { createPublicChatRepository } from "../../../features/chat/data/repository/public.chat.repository.ts";

const BUCKET_ENV_KEYS = [
  "SUPABASE_CUSTOMER_MEDIA_BUCKET",
  "SUPABASE_STORAGE_BUCKET_IMAGES",
  "SUPABASE_IMAGES_BUCKET",
];

const readBucketName = () => {
  for (const k of BUCKET_ENV_KEYS) {
    try {
      const v = (typeof Deno !== "undefined" && Deno.env.get(k)) || undefined;
      if (v && v.trim()) return v.trim();
    } catch (_) {
      /* ignore */
    }
  }
  return "customer-media"; // default informado pelo usuário
};

const sanitizeFileName = (name: string) =>
  name.replace(/[^a-zA-Z0-9_.-]+/g, "-").replace(/-+/g, "-");

const b64 = (s: string) => {
  try {
    return btoa(s);
  } catch {
    return s;
  }
};

const parseCookies = (req: Request): Record<string, string> => {
  const raw = req.headers.get("cookie") ?? "";
  const out: Record<string, string> = {};
  for (const part of raw.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  }
  return out;
};

export const handler: Handlers = {
  async POST(req) {
    try {
      console.log("[chat.upload] start");
      const user = await getUserFromRequest(req); // { id, email, roles? } | null
      console.log(
        "[chat.upload] user:",
        user ? { id: user.id, email: user.email, roles: user.roles } : null,
      );
      const form = await req.formData();
      const file = form.get("file");
      if (!(file instanceof File)) {
        console.warn("[chat.upload] missing file in formData");
        return new Response(JSON.stringify({ error: "Arquivo ausente" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      const caption = (form.get("caption") ?? "") as string;
      let conversationId = (form.get("conversationId") ?? "") as string;
      const senderRole = ((form.get("role") as string) || "user") as
        | "user"
        | "agent"
        | "system";
      console.log("[chat.upload] received:", {
        filename: (file as File).name,
        size: (file as File).size ?? undefined,
        type: (file as File).type,
        caption: caption?.slice(0, 80),
        conversationId,
        senderRole,
      });

      // Resolver baseUrl e Authorization p/ chamar funções do módulo chat_message
      const { baseUrl, authHeader } = resolveFunctionsAuth(
        req.headers.get("authorization"),
      );
      if (!baseUrl || !authHeader) {
        console.error("[chat.upload] missing baseUrl/authHeader", {
          baseUrl: !!baseUrl,
          authHeader: !!authHeader,
        });
        return new Response(JSON.stringify({ error: "Configuração ausente" }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
      const repo = createPublicChatRepository();

      // Resolve internal user id (users.id) from email when available to satisfy FK
      let internalUserId: string | null = null;
      if (user?.email) {
        try {
          internalUserId = await repo.resolveUserIdByEmail(
            baseUrl,
            authHeader,
            user.email,
          );
        } catch (_) {
          internalUserId = null;
        }
      }

      // Abrir/obter conversa se não informada
      if (!conversationId) {
        const cookies = parseCookies(req);
        let anonChatId = cookies["chat_aid"];
        if (!anonChatId) {
          const ip = req.headers.get("x-forwarded-for")?.split(",")[0]
            ?.trim() || req.headers.get("cf-connecting-ip") || "unknown";
          const ua = req.headers.get("user-agent") ?? "";
          anonChatId = b64(`${ip}|${ua}`);
        }
        console.log("[chat.upload] opening conversation", {
          hasUser: !!user?.email,
          hasAnon: !!anonChatId,
        });
        let userId: string | null = internalUserId;
        if (user?.email && !userId) {
          userId = await repo.resolveUserIdByEmail(
            baseUrl,
            authHeader,
            user.email,
          ).catch(() => null);
          console.log("[chat.upload] resolved userId:", userId);
        }
        const openRes = await repo.openConversation(
          baseUrl,
          authHeader,
          userId
            ? { userId, channel: "web", forceNew: true }
            : { anonChatId, channel: "web", forceNew: true },
        );
        const data = await openRes.json().catch(
          () => ({} as Record<string, unknown>),
        );
        if (!openRes.ok) {
          const msg = String(
            data?.["message"] ?? data?.["error"] ?? "Falha ao abrir conversa",
          );
          console.error("[chat.upload] openConversation failed", msg, data);
          return new Response(JSON.stringify({ error: msg }), {
            status: 502,
            headers: { "content-type": "application/json" },
          });
        }
        const get = (o: unknown, k: string) =>
          (o && typeof o === "object")
            ? (o as Record<string, unknown>)[k]
            : undefined;
        conversationId = String(
          get(data, "id") ?? get(get(data, "conversation"), "id") ?? "",
        );
        console.log("[chat.upload] conversation id:", conversationId);
        // Define cookies de conversa e anônimo quando aplicável
        const headers = new Headers();
        const setCookie = (name: string, value: string, maxAgeDays = 30) => {
          const maxAge = maxAgeDays * 24 * 60 * 60;
          const parts = [
            `${name}=${encodeURIComponent(value)}`,
            "Path=/",
            "SameSite=Lax",
            `Max-Age=${maxAge}`,
          ];
          headers.append("set-cookie", parts.join("; "));
        };
        if (conversationId) setCookie("chat_cid", conversationId);
        if (!cookies["chat_aid"] && anonChatId) {
          setCookie("chat_aid", anonChatId);
        }
        (req as unknown as { __uploadHeaders?: Headers }).__uploadHeaders =
          headers;
      }

      // Upload no Storage (bucket privado)
      const bucket = readBucketName();
      const cfg = loadSupabaseConfigFromEnv();
      const serviceFactory = new SupabaseClientFactory({
        url: cfg.url,
        serviceRoleKey: cfg.serviceRoleKey ?? cfg.anonKey, // prefer service role
      });
      const client = serviceFactory.getClient();
      const uuid = crypto.randomUUID();
      const originalName = file.name || `upload-${uuid}`;
      const safeName = sanitizeFileName(originalName);
      const ext = safeName.includes(".")
        ? safeName.split(".").pop()
        : undefined;
      const now = new Date();
      const yyyy = String(now.getUTCFullYear());
      const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
      const objectPath = `${conversationId}/${yyyy}/${mm}/${uuid}${
        ext ? `.${ext}` : ""
      }`;
      console.log("[chat.upload] uploading to storage", {
        bucket,
        conversationId,
      });
      const { error: upErr } = await client.storage.from(bucket)
        .upload(
          objectPath,
          file,
          {
            contentType: file.type || "application/octet-stream",
            upsert: false,
          },
        );
      if (upErr) {
        console.error("[chat.upload] storage upload error:", upErr.message);
        return new Response(JSON.stringify({ error: upErr.message }), {
          status: 502,
          headers: { "content-type": "application/json" },
        });
      }
      console.log("[chat.upload] storage uploaded", {
        path: objectPath,
        size: file.size ?? undefined,
      });

      // Criar mensagem com metadata de anexo
      const attachment = {
        path: objectPath,
        mime: file.type || "application/octet-stream",
        size: file.size ?? null,
        filename: safeName,
      } as Record<string, unknown>;

      console.log("[chat.upload] creating message");
      const resMsg = await repo.sendMessage(
        baseUrl,
        authHeader,
        conversationId,
        {
          senderRole,
          senderId: internalUserId ?? null,
          content: caption || safeName,
          contentType: "image",
          metadata: { attachments: [attachment] },
        },
      );
      const msgData = await resMsg.json().catch(
        () => ({} as Record<string, unknown>),
      );
      if (!resMsg.ok) {
        const msg = String(
          msgData?.["message"] ?? msgData?.["error"] ??
            "Falha ao criar mensagem",
        );
        console.error("[chat.upload] create message failed:", msg, msgData);
        return new Response(JSON.stringify({ error: msg }), {
          status: 502,
          headers: { "content-type": "application/json" },
        });
      }
      console.log("[chat.upload] message created", msgData);

      const headers = new Headers({ "content-type": "application/json" });
      const injected =
        (req as unknown as { __uploadHeaders?: Headers }).__uploadHeaders;
      if (injected) {
        for (const [k, v] of injected.entries()) headers.append(k, v);
      }
      console.log("[chat.upload] success", { conversationId, attachment });
      return new Response(
        JSON.stringify({
          ok: true,
          conversationId,
          attachment,
          message: msgData,
        }),
        { headers },
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      console.error("[chat.upload] uncaught error:", message);
      return new Response(JSON.stringify({ error: message }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  },
};

export default function ApiChatUpload() {
  return null;
}
