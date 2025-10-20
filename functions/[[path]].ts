import server from "../src/web/build/main.js";

export const onRequest: PagesFunction = (context) => {
  return server.fetch(context.request, context.env, context);
};
