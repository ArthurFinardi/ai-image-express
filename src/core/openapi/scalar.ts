import { apiReference } from "../../deps.ts";

export interface ScalarDocsOptions {
  title: string;
  specUrl: string;
}

/**
 * Cria middleware Hono para UI Scalar.
 */
export const createScalarDocs = (options: ScalarDocsOptions) =>
  apiReference({
    title: options.title,
    spec: {
      url: options.specUrl,
    },
  });
