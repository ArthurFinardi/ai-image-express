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
      const user = await getUserFromRequest(req);
      if (!user) return new Response("Unauthorized", { status: 401 });

      const parts = ctx.params["parts"]?.split("/") ?? [];
      if (parts.length === 0) return new Response("Not Found", { status: 404 });
      const objectPath = parts.join("/");

      const urlObj = new URL(req.url);
      const conversationId = urlObj.searchParams.get("conversationId") ?? "";
      if (!conversationId || !objectPath.startsWith(`${conversationId}/`)) {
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
        return new Response(
          JSON.stringify({ error: error?.message || "fail" }),
          {
            status: 502,
            headers: { "content-type": "application/json" },
          },
        );
      }
      return new Response(JSON.stringify({ url: data.signedUrl }), {
        headers: { "content-type": "application/json" },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro";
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

      const cfg = loadSupabaseConfigFromEnv();
      const factory = new SupabaseClientFactory({
        url: cfg.url,
        serviceRoleKey: cfg.serviceRoleKey ?? cfg.anonKey,
      });
      const client = factory.getClient();
      const bucket = readBucketName();
      const { error } = await client.storage.from(bucket).remove([objectPath]);
      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 502,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ ok: true }), {
        headers: { "content-type": "application/json" },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro";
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
