import { createRemoteLogger } from "../../../../core/logger/log.remote.ts";
import type { LogEntry } from "../../../../core/logger/logger.types.ts";
import type { SupabaseClientProvider } from "../../../../core/infra/index.ts";
import type { FulfillmentStatus } from "../entities/order_request.ts";

export class OrderFulfillmentService {
  constructor(private readonly provider: SupabaseClientProvider) {}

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
