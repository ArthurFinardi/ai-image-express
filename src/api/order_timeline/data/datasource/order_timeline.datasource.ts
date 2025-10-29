import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import type { SupabaseClientProvider } from "../../../../core/index.ts";
import {
  OrderTimelineModel,
  type OrderTimelineRecord,
} from "../model/order_timeline.model.ts";

export interface IOrderTimelineDatasource {
  byOrder(
    orderId: string,
    opts?: { limit?: number; from?: string },
  ): Promise<Result<OrderTimelineModel[], AppError>>;
  insert(
    model: OrderTimelineModel,
  ): Promise<Result<OrderTimelineModel, AppError>>;
}

const TABLE = "order_timeline";

export class OrderTimelineDatasource implements IOrderTimelineDatasource {
  constructor(private readonly clientProvider: SupabaseClientProvider) {}

  private get client() {
    return this.clientProvider.getClient();
  }

  async byOrder(
    orderId: string,
    opts?: { limit?: number; from?: string },
  ): Promise<Result<OrderTimelineModel[], AppError>> {
    let query = this.client
      .from(TABLE)
      .select("*")
      .eq("order_id", orderId)
      .eq("active", true)
      .order("created_at", { ascending: false });

    if (opts?.from) {
      query = query.gte("created_at", opts.from);
    }
    if (opts?.limit) {
      query = query.limit(Math.max(1, Math.min(500, opts.limit)));
    }

    const { data, error } = await query;
    if (error) {
      return result.Error<OrderTimelineModel[], AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }
    const rows = (data ?? []) as OrderTimelineRecord[];
    const models: OrderTimelineModel[] = [];
    for (const r of rows) {
      const m = result.from(OrderTimelineModel.fromRecord(r));
      if (m.isError()) {
        return result.Error<OrderTimelineModel[], AppError>(m.ErrorValue())
          .unwrap();
      }
      models.push(m.SuccessValue());
    }
    return result.Success<OrderTimelineModel[], AppError>(models).unwrap();
  }

  async insert(
    model: OrderTimelineModel,
  ): Promise<Result<OrderTimelineModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client.from(TABLE).insert(record)
      .select("*").maybeSingle();
    if (error) {
      return result.Error<OrderTimelineModel, AppError>(
        mapPostgrestError(error),
      ).unwrap();
    }
    return OrderTimelineModel.fromRecord(data as OrderTimelineRecord);
  }
}

const mapPostgrestError = (e: unknown): AppError => {
  const message = typeof (e as { message?: string })?.message === "string"
    ? (e as { message: string }).message
    : "Erro de persistencia";
  return createAppError("ORDER_TIMELINE_STORE_ERROR", message, { cause: e });
};
