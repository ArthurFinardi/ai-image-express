import type { Handlers } from "$fresh/server.ts";
import { clearSessionCookies } from "../features/auth/data/infra/session.server.ts";

export const handler: Handlers = {
  GET(req) {
    const headers = new Headers();
    for (const c of clearSessionCookies()) headers.append("set-cookie", c);
    // limpa cookies do chat para garantir novo chat ao retornar
    headers.append(
      "set-cookie",
      "chat_cid=; Path=/; SameSite=Lax; Max-Age=0",
    );
    headers.append(
      "set-cookie",
      "chat_aid=; Path=/; SameSite=Lax; Max-Age=0",
    );
    const url = new URL(req.url);
    url.pathname = "/";
    headers.set("location", url.toString());
    return new Response(null, { status: 307, headers });
  },
  POST(_req) {
    const headers = new Headers();
    for (const c of clearSessionCookies()) headers.append("set-cookie", c);
    headers.append(
      "set-cookie",
      "chat_cid=; Path=/; SameSite=Lax; Max-Age=0",
    );
    headers.append(
      "set-cookie",
      "chat_aid=; Path=/; SameSite=Lax; Max-Age=0",
    );
    headers.set("content-type", "application/json");
    return new Response(JSON.stringify({ ok: true }), { headers });
  },
};

export default function LogoutPage() {
  return null;
}
