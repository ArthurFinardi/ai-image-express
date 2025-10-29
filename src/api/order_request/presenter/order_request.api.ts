import {
  type AppError,
  createAppError,
  createOpenApiDocs,
  type Result,
  result,
} from "../../../core/index.ts";
import { type Context, Hono } from "../../../deps.ts";
import type { OrderRequest, OrderRequestSnapshot } from "../domain/index.ts";
import type {
  CreateOrderRequest,
  IOrderRequestViewModel,
  UpdateOrderRequest,
} from "./order_request.viewmodel.ts";
import { orderRequestOpenApiDocument } from "./order_request.openapi.ts";

type ApiResult<T> = Result<T, AppError>;
type JsonOutput = Record<string, unknown> | Array<Record<string, unknown>>;

/**
 * Cria rotas HTTP para order requests.
 * Exemplo de uso:
 * ```ts
 * const app = createOrderRequestApi(viewModel);
 * ```
 */
import { OrderFulfillmentService } from "../domain/services/order_fulfillment.service.ts";
import { PaymentEventService } from "../domain/services/payment_event.service.ts";

export const createOrderRequestApi = (
  viewModel: IOrderRequestViewModel,
  fulfillment?: OrderFulfillmentService,
  payments?: PaymentEventService,
): Hono => {
  const app = new Hono();
  const docs = createOpenApiDocs({
    title: "Order Requests API",
    specUrl: "./openapi.json",
  });

  app.get("/openapi.json", (c: Context) => c.json(orderRequestOpenApiDocument));
  app.get("/scalar", docs.scalar);
  app.get("/swagger", docs.swagger);

  app.get("/", async (c: Context) => {
    const q = c.req.query("q") ?? undefined;
    const status = c.req.query("status") ?? undefined;
    const fulfillmentStatus = c.req.query("fulfillmentStatus") ?? undefined;
    const customerId = c.req.query("customerId") ?? undefined;
    const from = c.req.query("from") ?? undefined;
    const to = c.req.query("to") ?? undefined;
    const limitRaw = c.req.query("limit");
    const offsetRaw = c.req.query("offset");
    const limit = limitRaw != null ? Number(limitRaw) : undefined;
    const offset = offsetRaw != null ? Number(offsetRaw) : undefined;

    const outcome = await viewModel.listFiltered({
      q,
      status,
      fulfillmentStatus,
      customerId,
      from,
      to,
      limit,
      offset,
    });
    return handleResult<OrderRequest[]>(
      c,
      outcome,
      (list) => list.map((order) => toOrderRequestJson(order.toSnapshot())),
    );
  });

  app.get("/search", async (c: Context) => {
    const term = c.req.query("name") ?? c.req.query("q") ?? "";
    const outcome = await viewModel.findByName(term);
    return handleResult<OrderRequest[]>(
      c,
      outcome,
      (list) => list.map((order) => toOrderRequestJson(order.toSnapshot())),
    );
  });

  app.get("/:id", async (c: Context) => {
    const outcome = await viewModel.get(c.req.param("id"));
    return handleResult<OrderRequest>(
      c,
      outcome,
      (order) => toOrderRequestJson(order.toSnapshot()),
    );
  });

  app.post("/", async (c: Context) => {
    const payload = result.from(
      await parseJson<CreateOrderRequest>(c),
    );
    if (payload.isError()) {
      return respondError(c, payload.ErrorValue());
    }
    const outcome = await viewModel.create(payload.SuccessValue());
    return handleResult<OrderRequest>(
      c,
      outcome,
      (order) => toOrderRequestJson(order.toSnapshot()),
      201,
    );
  });

  app.put("/:id", async (c: Context) => {
    const id = c.req.param("id");
    // get current snapshot for transition checks and logging context
    const current = result.from(await viewModel.get(id));
    const body = result.from(
      await parseJson<Partial<UpdateOrderRequest>>(c),
    );
    if (body.isError()) {
      return respondError(c, body.ErrorValue());
    }
    const payload = { ...body.SuccessValue(), id } as UpdateOrderRequest;
    const outcome = await viewModel.update(payload);
    const handled = result.from(outcome);
    if (handled.isError()) {
      return respondError(c, handled.ErrorValue());
    }
    const order = handled.SuccessValue();
    try {
      const oldStatus = current.isError()
        ? null
        : (current.SuccessValue().fulfillmentStatus ?? null);
      const newStatus = order.fulfillmentStatus ?? null;
      if (fulfillment && oldStatus !== newStatus) {
        await fulfillment.afterStatusChange(id, oldStatus, newStatus);
      }
    } catch (_) {
      // ignore side-effect errors
    }
    return c.json(toOrderRequestJson(order.toSnapshot()));
  });

  app.delete("/:id", async (c: Context) => {
    const outcome = await viewModel.deactivate(c.req.param("id"));
    return handleResult<OrderRequest>(
      c,
      outcome,
      (order) => toOrderRequestJson(order.toSnapshot()),
    );
  });

  // Bridge de eventos de pagamentos → pedidos
  app.post("/events/payments/order_status", async (c: Context) => {
    try {
      // verificação simples de segredo compartilhado
      const secret = Deno.env.get("PAYMENT_EVENTS_SECRET") ?? "";
      const provided = c.req.header("x-payments-signature") ?? "";
      // Admin fallback via Authorization
      const authHeader = c.req.header("authorization") ?? "";
      const expectedAuth = Deno.env.get("SUPABASE_API_AUTHORIZATION") ??
        (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
          ? `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`
          : "");
      const authorized = (secret && provided === secret) ||
        (!!expectedAuth && authHeader === expectedAuth);
      try {
        console.log("[edge][payments] auth", {
          hasSecret: Boolean(secret),
          provided: Boolean(provided),
          hasAuthHeader: Boolean(authHeader),
          hasExpectedAuth: Boolean(expectedAuth),
          authorized,
        });
      } catch (_e) {
        /* ignore log error */
      }
      if (!authorized) {
        return new Response("Unauthorized", { status: 401 });
      }
      const body = await c.req.json().catch(
        () => ({} as Record<string, unknown>),
      );
      const orderRequestId = String(body["orderRequestId"] ?? "").trim();
      const chargeId = String(body["chargeId"] ?? "").trim();
      const newStatus = String(body["newStatus"] ?? "").trim();
      const invoiceUrl = body["invoiceUrl"] == null
        ? null
        : String(body["invoiceUrl"]);
      const occurredAt = body["occurredAt"] == null
        ? null
        : String(body["occurredAt"]);
      if (!orderRequestId || !chargeId || !newStatus) {
        return c.json({
          error: "Campos obrigatórios: orderRequestId, chargeId, newStatus",
        }, { status: 400 });
      }
      if (!payments) {
        return c.json({ error: "Serviço de pagamentos não disponível" }, {
          status: 503,
        });
      }
      const allowed = new Set(["paid", "canceled", "failed", "refunded"]);
      if (!allowed.has(newStatus)) {
        return c.json({ error: "newStatus inválido" }, { status: 400 });
      }
      const ns = newStatus as "paid" | "canceled" | "failed" | "refunded";
      try {
        console.log("[edge][payments] apply", { orderRequestId, chargeId, ns });
      } catch (_e) {
        /* ignore log error */
      }
      const res = await payments.handleStatusEvent({
        orderRequestId,
        chargeId,
        newStatus: ns,
        invoiceUrl,
        occurredAt,
      });
      try {
        console.log("[edge][payments] outcome", res);
      } catch (_e) {
        /* ignore log error */
      }
      if ("error" in res) return c.json(res, { status: 400 });
      return c.json(res, { status: 200 });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erro inesperado";
      return c.json({ error: msg }, { status: 400 });
    }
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
        "ORDER_REQUEST_INVALID_JSON",
        error instanceof Error ? error.message : "JSON invalido",
      ),
    ).unwrap();
  }
};

const toOrderRequestJson = (
  snapshot: OrderRequestSnapshot,
): Record<string, unknown> => ({
  ...snapshot,
  items: snapshot.items.map((item) => ({ ...item })),
});
