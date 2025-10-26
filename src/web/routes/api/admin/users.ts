import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../features/auth/data/infra/session.server.ts";

export const handler: Handlers = {
  async GET(req) {
    const user = await getUserFromRequest(req);
    const roles = new Set((user?.roles ?? []) as string[]);
    if (!user) return new Response("Unauthorized", { status: 401 });
    if (!roles.has("user")) return new Response("Forbidden", { status: 403 });

    const url = new URL(req.url);
    const q = (url.searchParams.get("q") ?? "").trim();
    const limit = url.searchParams.get("limit") ?? undefined;

    const baseUrl = Deno.env.get("SUPABASE_API_BASE_URL");
    const envAuth = Deno.env.get("SUPABASE_API_AUTHORIZATION") ?? undefined;
    const reqAuth = req.headers.get("authorization") ?? undefined;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
    const chosenAuth = envAuth || reqAuth ||
      (anonKey ? `Bearer ${anonKey}` : undefined);
    if (!baseUrl || !chosenAuth) {
      return new Response(JSON.stringify([]), {
        headers: { "content-type": "application/json" },
      });
    }

    const target = new URL(q ? `${baseUrl}/user/search` : `${baseUrl}/user`);
    if (q) target.searchParams.set("name", q);
    if (limit) target.searchParams.set("limit", limit);

    const r = await fetch(target, {
      headers: { authorization: chosenAuth, accept: "application/json" },
    });
    const data = await r.json().catch(() => []);
    return new Response(JSON.stringify(Array.isArray(data) ? data : []), {
      headers: { "content-type": "application/json" },
      status: r.ok ? 200 : 200,
    });
  },
};

export default function ApiAdminUsers() {
  return null;
}
