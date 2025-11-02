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
      const user = await getUserFromRequest(req); // { id, email, roles? } | null
      const form = await req.formData();
      const file = form.get("file");
      if (!(file instanceof File)) {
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

      // Resolver baseUrl e Authorization p/ chamar funções do módulo chat_message
      const { baseUrl, authHeader } = resolveFunctionsAuth(
        req.headers.get("authorization"),
      );
      if (!baseUrl || !authHeader) {
        return new Response(JSON.stringify({ error: "Configuração ausente" }), {
          status: 500,
          headers: { "content-type": "application/json" },
        });
      }
      const repo = createPublicChatRepository();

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
        let userId: string | null = null;
        if (user?.email) {
          userId = await repo.resolveUserIdByEmail(
            baseUrl,
            authHeader,
            user.email,
          ).catch(() => null);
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
        return new Response(JSON.stringify({ error: upErr.message }), {
          status: 502,
          headers: { "content-type": "application/json" },
        });
      }

      // Criar mensagem com metadata de anexo
      const attachment = {
        path: objectPath,
        mime: file.type || "application/octet-stream",
        size: file.size ?? null,
        filename: safeName,
      } as Record<string, unknown>;

      const resMsg = await repo.sendMessage(
        baseUrl,
        authHeader,
        conversationId,
        {
          senderRole,
          senderId: user?.id ?? null,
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
        return new Response(JSON.stringify({ error: msg }), {
          status: 502,
          headers: { "content-type": "application/json" },
        });
      }

      return new Response(
        JSON.stringify({
          ok: true,
          conversationId,
          attachment,
          message: msgData,
        }),
        { headers: { "content-type": "application/json" } },
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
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
