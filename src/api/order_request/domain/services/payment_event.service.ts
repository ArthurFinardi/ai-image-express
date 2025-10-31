import type { SupabaseClientProvider } from "../../../../core/infra/index.ts";
import { createRemoteLogger } from "../../../../core/logger/log.remote.ts";
import type { LogEntry } from "../../../../core/logger/logger.types.ts";
import { result } from "../../../../core/index.ts";
import type { IOrderRequestRepository } from "../repositories/index.ts";
import type {
  FulfillmentStatus,
  OrderRequest,
  OrderRequestStatus,
  UpdateOrderRequest,
} from "../entities/index.ts";
import { OrderFulfillmentService } from "./order_fulfillment.service.ts";
import {
  OrderTimelineDatasource,
  OrderTimelineRepository,
} from "../../../order_timeline/data/index.ts";
import { type CreateOrderTimelineRequest } from "../../../order_timeline/domain/index.ts";

type PaymentStatus = "paid" | "canceled" | "failed" | "refunded";

export interface PaymentStatusEventPayload {
  orderRequestId: string;
  chargeId: string;
  newStatus: PaymentStatus;
  invoiceUrl?: string | null;
  occurredAt?: string | null;
}

export class PaymentEventService {
  constructor(
    private readonly provider: SupabaseClientProvider,
    private readonly orders: IOrderRequestRepository,
    private readonly fulfillment: OrderFulfillmentService,
  ) {
    this.timeline = new OrderTimelineRepository(
      new OrderTimelineDatasource(provider),
    );
  }

  private readonly timeline: OrderTimelineRepository;

  private toOrderStatus(s: PaymentStatus): OrderRequestStatus {
    return s as OrderRequestStatus;
  }

  async handleStatusEvent(
    payload: PaymentStatusEventPayload,
  ): Promise<{ ok: true } | { error: string }> {
    try {
      const logger = createRemoteLogger();
      const recvEntry: LogEntry = {
        level: "info",
        message: "payments.event.received",
        metadata: { source: "orders", ...payload },
      };
      await logger.log(recvEntry);

      // Carrega estado atual
      const current = result.from(
        await this.orders.findById(payload.orderRequestId),
      );
      if (current.isError()) {
        return {
          error: current.ErrorValue().message ?? "Pedido não encontrado",
        };
      }
      const entity: OrderRequest = current.SuccessValue();
      // já no status? então apenas garantir itens e counters
      const currentStatus: string = entity.status ?? "";

      const becamePaid = payload.newStatus === "paid";

      // Decidir campos a atualizar para manter consistência
      const needStatusChange = currentStatus !== payload.newStatus;
      const needFulfillQueued = becamePaid &&
        ((entity.fulfillmentStatus ?? null) !== "queued");
      const needProgressSet = becamePaid && ((entity as unknown as {
            progress?: number | null;
          }).progress ?? null) !== 0;

      if (needStatusChange || needFulfillQueued || needProgressSet) {
        const update: UpdateOrderRequest = {
          id: payload.orderRequestId,
          asaasInvoiceUrl: payload.invoiceUrl ?? null,
        };
        if (needStatusChange) {
          update.status = this.toOrderStatus(payload.newStatus);
        }
        if (needFulfillQueued) {
          update.fulfillmentStatus = "queued" as FulfillmentStatus;
        }
        if (needProgressSet) {
          update.progress = 0;
        }
        const outcome = result.from(await this.orders.update(update));
        if (outcome.isError()) {
          return {
            error: outcome.ErrorValue().message ?? "Falha ao atualizar pedido",
          };
        }
      }

      // Consolidar itens quando pago (idempotente)
      if (becamePaid) {
        await this.consolidateItemsIfMissing(payload.orderRequestId, entity);
      }

      // Atualiza counters de pagamento mínimos (status antigos/novos)
      await this.recomputePaymentCounters([currentStatus, payload.newStatus]);

      // Atualiza counters de fulfillment quando aplicável (somente se mudou)
      if (becamePaid && needFulfillQueued) {
        await this.fulfillment.afterStatusChange(
          payload.orderRequestId,
          entity.fulfillmentStatus ?? null,
          "queued",
        );
      }

      const appliedEntry: LogEntry = {
        level: "info",
        message: "payments.event.applied",
        metadata: {
          source: "orders",
          orderRequestId: payload.orderRequestId,
          newStatus: payload.newStatus,
        },
      };
      await logger.log(appliedEntry);

      // Timeline: pagamento aplicado
      try {
        const payEvent: CreateOrderTimelineRequest = {
          orderId: payload.orderRequestId,
          category: "payment",
          eventType: `payment.${payload.newStatus}`,
          message: payload.newStatus === "paid"
            ? "Pagamento confirmado"
            : payload.newStatus === "canceled"
            ? "Pagamento cancelado"
            : payload.newStatus === "failed"
            ? "Pagamento falhou"
            : "Pagamento estornado",
          meta: {
            paymentFrom: currentStatus || null,
            paymentTo: payload.newStatus,
          },
        };
        await this.timeline.create(payEvent);
      } catch { /* noop */ }

      // Timeline: fulfillment entrou na fila quando pago (somente se mudou)
      if (becamePaid && needFulfillQueued) {
        try {
          const fulfillEvent: CreateOrderTimelineRequest = {
            orderId: payload.orderRequestId,
            category: "fulfillment",
            eventType: "fulfillment.queued",
            message: "Execução na fila",
            meta: { from: entity.fulfillmentStatus ?? null, to: "queued" },
          };
          await this.timeline.create(fulfillEvent);
          // Caso haja due_at já definido, registrar SLA definido
          const client = this.provider.getClient();
          const { data } = await client
            .from("order_requests")
            .select("due_at")
            .eq("id", payload.orderRequestId)
            .maybeSingle();
          const dueAt = (data as { due_at?: string } | null)?.due_at ??
            undefined;
          if (dueAt) {
            const slaEvt: CreateOrderTimelineRequest = {
              orderId: payload.orderRequestId,
              category: "sla",
              eventType: "sla.defined",
              message: "SLA definido",
              meta: { dueAt },
            };
            await this.timeline.create(slaEvt);
          }
        } catch { /* noop */ }
      }

      return { ok: true };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Erro inesperado" };
    }
  }

  private async consolidateItemsIfMissing(
    orderId: string,
    entity: OrderRequest,
  ) {
    const client = this.provider.getClient();
    try {
      const existing = await client
        .from("order_items")
        .select("id", { count: "exact", head: true })
        .eq("order_id", orderId);
      const count = existing.count ?? 0;
      if (count > 0) return; // já consolidado
    } catch {
      // continua tentando inserir
    }
    const items = Array.isArray(entity.items) ? entity.items : [];
    if (items.length === 0) return;
    const now = new Date().toISOString();
    const rows = items.map((it) => ({
      id: crypto.randomUUID(),
      order_id: orderId,
      product_id: it.productId,
      title: it.title ?? "",
      quantity: it.quantity ?? 0,
      unit_price_cents: it.unitPriceCents ?? 0,
      total_price_cents: it.totalPriceCents ?? 0,
      active: true,
      created_at: now,
      updated_at: now,
    }));
    await client.from("order_items").insert(rows);
  }

  private async recomputePaymentCounters(statuses: string[]) {
    const client = this.provider.getClient();
    for (const s of Array.from(new Set(statuses.filter(Boolean)))) {
      const countRes = await client
        .from("order_requests")
        .select("id", { count: "exact", head: true })
        .eq("active", true)
        .eq("status", s);
      const total = countRes.count ?? 0;
      await client.from("order_counters").upsert({
        status: s,
        total_orders: total,
        updated_at: new Date().toISOString(),
      }, { onConflict: "status" });
    }
  }
}
