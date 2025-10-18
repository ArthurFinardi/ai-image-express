import { swaggerUI } from "../../deps.ts";

export interface SwaggerDocsOptions {
  title: string;
  specUrl: string;
}

/**
 * Cria middleware Hono para Swagger UI.
 */
export const createSwaggerDocs = (options: SwaggerDocsOptions) =>
  swaggerUI({
    title: options.title,
    swaggerUrl: options.specUrl,
  });
