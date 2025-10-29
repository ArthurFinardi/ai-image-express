import { createRemoteLogger } from "../../../../core/logger/log.remote.ts";
import type { LogEntry } from "../../../../core/logger/logger.types.ts";
import type { SupabaseClientProvider } from "../../../../core/infra/index.ts";
import type { FulfillmentStatus } from "../entities/order_request.ts";
import {
  OrderTimelineDatasource,
  OrderTimelineRepository,
} from "../../../order_timeline/data/index.ts";
import { type CreateOrderTimelineRequest } from "../../../order_timeline/domain/index.ts";

export class OrderFulfillmentService {
  private readonly timeline: OrderTimelineRepository;

  constructor(private readonly provider: SupabaseClientProvider) {
    this.timeline = new OrderTimelineRepository(
      new OrderTimelineDatasource(provider),
    );
  }

  async afterStatusChange(
    orderRequestId: string,
    fromStatus: FulfillmentStatus | null,
    toStatus: FulfillmentStatus | null,
  ) {
    try {
      const statuses = Array.from(
        new Set([fromStatus, toStatus].filter(Boolean)),
      ) as FulfillmentStatus[];
      if (statuses.length > 0) {
        await this.recomputeCountersFor(statuses);
      }
    } catch (_) {
      // ignore counters error to not block request
    }
    try {
      const logger = createRemoteLogger();
      const entry: LogEntry = {
        level: "info",
        message: "order.fulfillment_status_changed",
        metadata: {
          source: "orders",
          orderRequestId,
          fromStatus,
          toStatus,
        },
      };
      await logger.log(entry);
    } catch (_) {
      // ignore logging errors
    }

    // Registrar eventos de SLA e execução na timeline
    try {
      // Pausa/Retomada
      if (toStatus === "waiting_customer") {
        const evt: CreateOrderTimelineRequest = {
          orderId: orderRequestId,
          category: "sla",
          eventType: "sla.paused",
          message: "SLA pausado (aguardando cliente)",
          meta: { from: fromStatus, to: toStatus },
        };
        await this.timeline.create(evt);
      } else if (
        fromStatus === "waiting_customer" && toStatus
      ) {
        const evt: CreateOrderTimelineRequest = {
          orderId: orderRequestId,
          category: "sla",
          eventType: "sla.resumed",
          message: "SLA retomado",
          meta: { from: fromStatus, to: toStatus },
        };
        await this.timeline.create(evt);
      }

      // Definição de SLA quando entrada inicial na fila (ou primeira transição para um estado de execução)
      if (!fromStatus && toStatus) {
        const client = this.provider.getClient();
        const { data } = await client
          .from("order_requests")
          .select("due_at")
          .eq("id", orderRequestId)
          .maybeSingle();
        const dueAt = (data as { due_at?: string } | null)?.due_at ?? undefined;
        if (dueAt) {
          const evt: CreateOrderTimelineRequest = {
            orderId: orderRequestId,
            category: "sla",
            eventType: "sla.defined",
            message: "SLA definido",
            meta: { dueAt },
          };
          await this.timeline.create(evt);
        }
      }
    } catch (_) {
      // não bloquear por falhas de timeline
    }
  }

  private async recomputeCountersFor(statuses: FulfillmentStatus[]) {
    const client = this.provider.getClient();
    for (const status of statuses) {
      // Count orders in this fulfillment status
      const countRes = await client
        .from("order_requests")
        .select("id", { count: "exact", head: true })
        .eq("active", true)
        .eq("fulfillment_status", status);
      const total = countRes.count ?? 0;
      // Upsert into order_counters by status
      await client
        .from("order_counters")
        .upsert({
          status,
          total_orders: total,
          updated_at: new Date().toISOString(),
        }, { onConflict: "status" });
    }
  }
}
