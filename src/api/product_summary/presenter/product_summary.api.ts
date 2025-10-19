import {
  type AppError,
  createAppError,
  createOpenApiDocs,
  type Result,
  result,
} from "../../../core/index.ts";
import { type Context, Hono } from "../../../deps.ts";
import type {
  ProductSummary,
  ProductSummarySnapshot,
} from "../domain/index.ts";
import type {
  CreateProductSummaryRequest,
  IProductSummaryViewModel,
  UpdateProductSummaryRequest,
} from "./product_summary.viewmodel.ts";
import { productSummaryOpenApiDocument } from "./product_summary.openapi.ts";

type ApiResult<T> = Result<T, AppError>;
type JsonOutput = Record<string, unknown> | Array<Record<string, unknown>>;

/**
 * Cria rotas HTTP para resumos de produto.
 * Exemplo de uso:
 * ```ts
 * const app = createProductSummaryApi(viewModel);
 * ```
 */
export const createProductSummaryApi = (
  viewModel: IProductSummaryViewModel,
): Hono => {
  const app = new Hono();
  const docs = createOpenApiDocs({
    title: "Product Summary API",
    specUrl: "./openapi.json",
  });

  app.get(
    "/openapi.json",
    (c: Context) => c.json(productSummaryOpenApiDocument),
  );
  app.get("/scalar", docs.scalar);
  app.get("/swagger", docs.swagger);

  app.get("/", async (c: Context) => {
    const outcome = await viewModel.list();
    return handleResult<ProductSummary[]>(
      c,
      outcome,
      (list) =>
        list.map((summary) => toProductSummaryJson(summary.toSnapshot())),
    );
  });

  app.get("/search", async (c: Context) => {
    const term = c.req.query("name") ?? c.req.query("q") ?? "";
    const outcome = await viewModel.findByName(term);
    return handleResult<ProductSummary[]>(
      c,
      outcome,
      (list) =>
        list.map((summary) => toProductSummaryJson(summary.toSnapshot())),
    );
  });

  app.get("/:id", async (c: Context) => {
    const outcome = await viewModel.get(c.req.param("id"));
    return handleResult<ProductSummary>(
      c,
      outcome,
      (summary) => toProductSummaryJson(summary.toSnapshot()),
    );
  });

  app.post("/", async (c: Context) => {
    const payload = result.from(
      await parseJson<CreateProductSummaryRequest>(c),
    );
    if (payload.isError()) {
      return respondError(c, payload.ErrorValue());
    }
    const outcome = await viewModel.create(payload.SuccessValue());
    return handleResult<ProductSummary>(
      c,
      outcome,
      (summary) => toProductSummaryJson(summary.toSnapshot()),
      201,
    );
  });

  app.put("/:id", async (c: Context) => {
    const body = result.from(
      await parseJson<Partial<UpdateProductSummaryRequest>>(c),
    );
    if (body.isError()) {
      return respondError(c, body.ErrorValue());
    }
    const outcome = await viewModel.update({
      ...body.SuccessValue(),
      id: c.req.param("id"),
    });
    return handleResult<ProductSummary>(
      c,
      outcome,
      (summary) => toProductSummaryJson(summary.toSnapshot()),
    );
  });

  app.delete("/:id", async (c: Context) => {
    const outcome = await viewModel.deactivate(c.req.param("id"));
    return handleResult<ProductSummary>(
      c,
      outcome,
      (summary) => toProductSummaryJson(summary.toSnapshot()),
    );
  });

  return app;
};

const handleResult = <T>(
  c: Context,
  outcome: ApiResult<T>,
  mapper: (value: T) => JsonOutput,
  successStatus = 200,
) => {
  const handled = result.from(outcome);
  if (handled.isError()) {
    return respondError(c, handled.ErrorValue());
  }
  return c.json(mapper(handled.SuccessValue()), { status: successStatus });
};

const respondError = (c: Context, error: AppError) => {
  return c.json(
    {
      code: error.code,
      message: error.message,
      details: error.details ?? null,
    },
    { status: error.status ?? 400 },
  );
};

const parseJson = async <T>(c: Context): Promise<Result<T, AppError>> => {
  try {
    const body = await c.req.json<T>();
    return result.Success<T, AppError>(body).unwrap();
  } catch (error) {
    return result.Error<T, AppError>(
      createAppError(
        "PRODUCT_SUMMARY_INVALID_JSON",
        error instanceof Error ? error.message : "JSON invalido",
      ),
    ).unwrap();
  }
};

const toProductSummaryJson = (
  snapshot: ProductSummarySnapshot,
): Record<string, unknown> => ({
  ...snapshot,
});
