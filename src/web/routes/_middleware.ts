import { MiddlewareHandlerContext } from "$fresh/server.ts";

/**
 * Centraliza pequenos rewrites das rotas estaticas.
 */
export function handler(
  request: Request,
  ctx: MiddlewareHandlerContext,
) {
  const url = new URL(request.url);

  if (url.pathname === "/chat/") {
    url.pathname = "/chat";
    return Response.redirect(url, 308);
  }

  if (url.pathname === "/site/") {
    url.pathname = "/site";
    return Response.redirect(url, 308);
  }

  return ctx.next();
}
