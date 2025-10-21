import type { Handlers } from "$fresh/server.ts";
import { clearSessionCookies } from "../features/auth/data/infra/session.server.ts";

export const handler: Handlers = {
  async GET(req) {
    const headers = new Headers();
    for (const c of clearSessionCookies()) headers.append("set-cookie", c);
    const url = new URL(req.url);
    url.pathname = "/";
    headers.set("location", url.toString());
    return new Response(null, { status: 307, headers });
  },
  async POST(req) {
    const headers = new Headers();
    for (const c of clearSessionCookies()) headers.append("set-cookie", c);
    headers.set("content-type", "application/json");
    return new Response(JSON.stringify({ ok: true }), { headers });
  },
};

export default function LogoutPage() {
  return null;
}
