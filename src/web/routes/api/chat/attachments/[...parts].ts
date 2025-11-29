import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../../core/infra/auth/session.server.ts";
import {
  loadSupabaseConfigFromEnv,
  SupabaseClientFactory,
} from "../../../../../core/infra/supabase/index.ts";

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
  return "customer-media";
};

export const handler: Handlers = {
  async GET(req, ctx) {
    try {
      // Permite anônimo desde que forneça conversationId e possua o cookie da conversa
      const user = await getUserFromRequest(req);
      console.log(
        "[chat.attachments.GET] start",
        user ? { userId: user.id, email: user.email } : null,
      );

      const parts = ctx.params["parts"]?.split("/") ?? [];
      if (parts.length === 0) return new Response("Not Found", { status: 404 });
      const objectPath = parts.join("/");
      console.log("[chat.attachments.GET] objectPath:", objectPath);

      const urlObj = new URL(req.url);
      const conversationId = urlObj.searchParams.get("conversationId") ?? "";
      console.log("[chat.attachments.GET] conversationId:", conversationId);
      const cookies = req.headers.get("cookie") ?? "";
      const jar: Record<string, string> = {};
      cookies.split(";").forEach((p) => {
        const idx = p.indexOf("=");
        if (idx > 0) {
          jar[p.slice(0, idx).trim()] = decodeURIComponent(
            p.slice(idx + 1).trim(),
          );
        }
      });
      const cookieConv = jar["chat_cid"] ?? "";
      const allowAnon = cookieConv && cookieConv === conversationId;
      console.log("[chat.attachments.GET] allow", {
        allowAnon,
        hasUser: !!user,
        cookieConv,
      });
      if (!user && !allowAnon) {
        return new Response("Unauthorized", { status: 401 });
      }
      if (!conversationId || !objectPath.startsWith(`${conversationId}/`)) {
        console.warn("[chat.attachments.GET] forbidden prefix", {
          conversationId,
          objectPath,
        });
        return new Response("Forbidden", { status: 403 });
      }

      // Gera URL assinada
      const cfg = loadSupabaseConfigFromEnv();
      const factory = new SupabaseClientFactory({
        url: cfg.url,
        serviceRoleKey: cfg.serviceRoleKey ?? cfg.anonKey,
      });
      const client = factory.getClient();
      const bucket = readBucketName();
      const expire = Number(urlObj.searchParams.get("exp") ?? 300); // 5 min default
      const { data, error } = await client.storage.from(bucket).createSignedUrl(
        objectPath,
        expire,
      );
      if (error || !data?.signedUrl) {
        console.error("[chat.attachments.GET] sign error", error?.message);
        return new Response(
          JSON.stringify({ error: error?.message || "fail" }),
          {
            status: 502,
            headers: { "content-type": "application/json" },
          },
        );
      }
      console.log("[chat.attachments.GET] signed ok");
      return new Response(JSON.stringify({ url: data.signedUrl }), {
        headers: { "content-type": "application/json" },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro";
      console.error("[chat.attachments.GET] uncaught", message);
      return new Response(JSON.stringify({ error: message }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  },

  async DELETE(req, ctx) {
    try {
      const user = await getUserFromRequest(req);
      if (!user) return new Response("Unauthorized", { status: 401 });
      const roles = new Set((user.roles ?? []) as string[]);
      if (!roles.has("system")) {
        return new Response("Forbidden", { status: 403 });
      }

      const parts = ctx.params["parts"]?.split("/") ?? [];
      if (parts.length === 0) return new Response("Not Found", { status: 404 });
      const objectPath = parts.join("/");
      console.log("[chat.attachments.DELETE]", { userId: user.id, objectPath });

      const cfg = loadSupabaseConfigFromEnv();
      const factory = new SupabaseClientFactory({
        url: cfg.url,
        serviceRoleKey: cfg.serviceRoleKey ?? cfg.anonKey,
      });
      const client = factory.getClient();
      const bucket = readBucketName();
      const { error } = await client.storage.from(bucket).remove([objectPath]);
      if (error) {
        console.error(
          "[chat.attachments.DELETE] storage remove error",
          error.message,
        );
        return new Response(JSON.stringify({ error: error.message }), {
          status: 502,
          headers: { "content-type": "application/json" },
        });
      }
      console.log("[chat.attachments.DELETE] removed");
      return new Response(JSON.stringify({ ok: true }), {
        headers: { "content-type": "application/json" },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro";
      console.error("[chat.attachments.DELETE] uncaught", message);
      return new Response(JSON.stringify({ error: message }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  },
};

export default function ApiChatAttachment() {
  return null;
}
