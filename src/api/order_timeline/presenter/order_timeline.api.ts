import {
  type AppError,
  createAppError,
  createOpenApiDocs,
  type Result,
  result,
} from "../../../core/index.ts";
import { type Context, Hono } from "../../../deps.ts";
import type {
  OrderTimeline,
  TimelineCategory,
  TimelineLevel,
} from "../domain/entities/order_timeline.ts";
import type { IOrderTimelineViewModel } from "./order_timeline.viewmodel.ts";

type ApiResult<T> = Result<T, AppError>;
type JsonOutput = Record<string, unknown> | Array<Record<string, unknown>>;

export const createOrderTimelineApi = (
  viewModel: IOrderTimelineViewModel,
): Hono => {
  const app = new Hono();
  const docs = createOpenApiDocs({
    title: "Order Timeline API",
    specUrl: "./openapi.json",
  });

  app.get(
    "/openapi.json",
    (c: Context) =>
      c.json({
        openapi: "3.0.0",
        info: { title: "Order Timeline API", version: "1.0.0" },
      }),
  );
  app.get("/scalar", docs.scalar);
  app.get("/swagger", docs.swagger);

  app.get("/by_order", async (c: Context) => {
    const orderId = c.req.query("orderId") ?? "";
    const limitRaw = c.req.query("limit") ?? undefined;
    const from = c.req.query("from") ?? undefined;
    if (!orderId) {
      return c.json({ error: "orderId obrigatório" }, { status: 400 });
    }
    const limit = limitRaw != null ? Number(limitRaw) : undefined;
    const outcome = await viewModel.byOrder(orderId, { limit, from });
    return handleResult<OrderTimeline[]>(
      c,
      outcome,
      (list) => list.map(toJson),
    );
  });

  app.post("/", async (c: Context) => {
    const body = result.from(await parseJson(c));
    if (body.isError()) return respondError(c, body.ErrorValue());
    const outcome = await viewModel.create(body.SuccessValue());
    return handleResult<OrderTimeline>(c, outcome, toJson, 201);
  });

  return app;
};

const toJson = (e: OrderTimeline) => ({
  id: e.toSnapshot().id,
  orderId: e.toSnapshot().orderId,
  category: e.toSnapshot().category,
  eventType: e.toSnapshot().eventType,
  level: e.toSnapshot().level,
  message: e.toSnapshot().message,
  meta: e.toSnapshot().meta,
  actorId: e.toSnapshot().actorId,
  active: e.toSnapshot().active,
  createdAt: e.toSnapshot().createdAt,
});

const handleResult = <T>(
  c: Context,
  outcome: ApiResult<T>,
  mapper: (value: T) => JsonOutput,
  successStatus = 200,
) => {
  const handled = result.from(outcome);
  if (handled.isError()) return respondError(c, handled.ErrorValue());
  return c.json(mapper(handled.SuccessValue()), { status: successStatus });
};

const respondError = (c: Context, error: AppError) =>
  c.json({
    code: error.code,
    message: error.message,
    details: error.details ?? null,
  }, { status: error.status ?? 400 });

const parseJson = async (c: Context) => {
  try {
    const j = await c.req.json() as {
      orderId: string;
      category: TimelineCategory;
      eventType: string;
      message: string;
      level?: TimelineLevel;
      meta?: Record<string, unknown> | null;
      actorId?: string | null;
      createdAt?: string;
    };
    return result.Success(j).unwrap();
  } catch (error) {
    return result.Error(
      createAppError(
        "ORDER_TIMELINE_INVALID_JSON",
        error instanceof Error ? error.message : "JSON invalido",
      ),
    ).unwrap();
  }
};
