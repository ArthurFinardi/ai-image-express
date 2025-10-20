import process from "node:process";

// Framework HTTP (Hono via npm)
export { Hono } from "npm:hono@4.3.11";
export type { Context, MiddlewareHandler } from "npm:hono@4.3.11";
export { cors } from "npm:hono@4.3.11/cors";
export { swaggerUI } from "npm:@hono/swagger-ui@0.2.1";
export { apiReference, Scalar } from "npm:@scalar/hono-api-reference@0.9.22";

// Supabase SDK (browser build)
export {
  createClient,
  type SupabaseClient,
} from "npm:@supabase/supabase-js@2.45.4";

// Para testes unitarios
export { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
export { loadSync } from "https://deno.land/std@0.224.0/dotenv/mod.ts";
export { existsSync } from "https://deno.land/std@0.224.0/fs/exists.ts";

// Compatibilidade Node (Deno)
export { process as nodeProcess };

// Dependencies for web (Fresh + Preact)
export { start } from "$fresh/server.ts";
export { default as dev } from "$fresh/dev.ts";
export type { AppProps } from "$fresh/server.ts";
export { type Manifest } from "$fresh/server.ts";
export { copy } from "$std/fs/copy.ts";
export { ensureDir } from "$std/fs/ensure_dir.ts";
export { h, options } from "preact";
export type { ComponentChildren, JSX } from "preact";
export { useEffect, useMemo, useRef, useState } from "preact/hooks";
export { renderToString } from "preact-render-to-string";
