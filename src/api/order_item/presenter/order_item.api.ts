import {
  type AppError,
  createAppError,
  createOpenApiDocs,
  type Result,
  result,
} from "../../../core/index.ts";
import { type Context, Hono } from "../../../deps.ts";
import type { OrderItem, OrderItemSnapshot } from "../domain/index.ts";
import type {
  CreateOrderItemRequest,
  IOrderItemViewModel,
  UpdateOrderItemRequest,
} from "./order_item.viewmodel.ts";
import { orderItemOpenApiDocument } from "./order_item.openapi.ts";

type ApiResult<T> = Result<T, AppError>;
type JsonOutput = Record<string, unknown> | Array<Record<string, unknown>>;

/**
 * Cria rotas HTTP para itens de pedido.
 * Exemplo de uso:
 * ```ts
 * const app = createOrderItemApi(viewModel);
 * ```
 */
export const createOrderItemApi = (
  viewModel: IOrderItemViewModel,
): Hono => {
  const app = new Hono();
  const docs = createOpenApiDocs({
    title: "Order Items API",
    specUrl: "./openapi.json",
  });

  app.get("/openapi.json", (c: Context) => c.json(orderItemOpenApiDocument));
  app.get("/scalar", docs.scalar);
  app.get("/swagger", docs.swagger);

  app.get("/", async (c: Context) => {
    const outcome = await viewModel.list();
    return handleResult<OrderItem[]>(
      c,
      outcome,
      (list) => list.map((item) => toOrderItemJson(item.toSnapshot())),
    );
  });

  app.get("/by_order", async (c: Context) => {
    const orderId = c.req.query("orderId") ?? "";
    if (!orderId) {
      return respondError(
        c,
        createAppError(
          "ORDER_ITEM_INVALID_ORDER",
          "Parâmetro orderId é obrigatório",
        ),
      );
    }
    const outcome = await viewModel.listByOrder(orderId);
    return handleResult<OrderItem[]>(
      c,
      outcome,
      (list) => list.map((item) => toOrderItemJson(item.toSnapshot())),
    );
  });

  app.get("/search", async (c: Context) => {
    const term = c.req.query("name") ?? c.req.query("q") ?? "";
    const outcome = await viewModel.findByName(term);
    return handleResult<OrderItem[]>(
      c,
      outcome,
      (list) => list.map((item) => toOrderItemJson(item.toSnapshot())),
    );
  });

  app.get("/:id", async (c: Context) => {
    const outcome = await viewModel.get(c.req.param("id"));
    return handleResult<OrderItem>(
      c,
      outcome,
      (item) => toOrderItemJson(item.toSnapshot()),
    );
  });

  app.post("/", async (c: Context) => {
    const payload = result.from(
      await parseJson<CreateOrderItemRequest>(c),
    );
    if (payload.isError()) {
      return respondError(c, payload.ErrorValue());
    }
    const outcome = await viewModel.create(payload.SuccessValue());
    return handleResult<OrderItem>(
      c,
      outcome,
      (item) => toOrderItemJson(item.toSnapshot()),
      201,
    );
  });

  app.put("/:id", async (c: Context) => {
    const body = result.from(
      await parseJson<Partial<UpdateOrderItemRequest>>(c),
    );
    if (body.isError()) {
      return respondError(c, body.ErrorValue());
    }
    const outcome = await viewModel.update({
      ...body.SuccessValue(),
      id: c.req.param("id"),
    });
    return handleResult<OrderItem>(
      c,
      outcome,
      (item) => toOrderItemJson(item.toSnapshot()),
    );
  });

  app.delete("/:id", async (c: Context) => {
    const outcome = await viewModel.deactivate(c.req.param("id"));
    return handleResult<OrderItem>(
      c,
      outcome,
      (item) => toOrderItemJson(item.toSnapshot()),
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
        "ORDER_ITEM_INVALID_JSON",
        error instanceof Error ? error.message : "JSON invalido",
      ),
    ).unwrap();
  }
};

const toOrderItemJson = (
  snapshot: OrderItemSnapshot,
): Record<string, unknown> => ({
  ...snapshot,
});
