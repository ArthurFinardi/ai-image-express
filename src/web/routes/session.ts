import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../features/auth/data/infra/session.server.ts";

export const handler: Handlers = {
  async GET(req) {
    const user = await getUserFromRequest(req);
    const headers = new Headers();
    headers.set("content-type", "application/json");
    headers.set("cache-control", "no-store, no-cache, must-revalidate");
    return new Response(JSON.stringify({ user }), { headers });
  },
};

export default function SessionRoute() {
  return null;
}
