import { createHttpClient } from "../../../../../core/infra/http/http.client.ts";
import { result } from "../../../../../core/helpers/index.ts";
import type { IProductsRepository } from "../../domain/repository/products.repository.ts";
import type {
  Product,
  ProductFilters,
  ProductListItem,
} from "../../domain/entities/product.entity.ts";

const readEnv = (k: string): string | undefined => {
  try {
    if (typeof Deno !== "undefined" && typeof Deno.env?.get === "function") {
      return Deno.env.get(k) ?? undefined;
    }
  } catch (_err) {
    // ignore when env access is not permitted (edge constraints)
  }
  return undefined;
};

const rawBase = readEnv("BASE_URL") ??
  `${readEnv("SUPABASE_URL")}/functions/v1`;
const baseUrl = (rawBase || "").replace(/\/+$/, "").replace(
  /\/system_log$/,
  "",
);
const rawToken = readEnv("AUTHORIZATION_TOKEN") ?? readEnv("SUPABASE_ANON_KEY");
const authHeader = rawToken
  ? (rawToken.startsWith("Bearer ") ? rawToken : `Bearer ${rawToken}`)
  : undefined;

const http = createHttpClient({
  "Content-Type": "application/json",
  ...(authHeader ? { Authorization: authHeader } : {}),
});

export class ProductsRepository implements IProductsRepository {
  private coerceListItem(item: unknown): ProductListItem {
    const o = item as Record<string, unknown>;
    const id = String(o.id ?? o.productId ?? o.uuid ?? "");
    const title = String(o.title ?? o.name ?? "");
    const priceCents = Number(o.priceCents ?? o.price_cents ?? 0);
    const active = Boolean(o.active ?? true);
    const createdAt = (o.createdAt as string | undefined) ??
      (o.created_at as string | undefined);
    const out: ProductListItem = { id, title, priceCents, active };
    if (createdAt) (out as { createdAt?: string }).createdAt = createdAt;
    return out;
  }

  private coerceProduct(item: unknown, fallbackId?: string): Product {
    const o = item as Record<string, unknown>;
    const id = String(o.id ?? fallbackId ?? "");
    const title = String(o.title ?? o.name ?? "");
    const description = (o.description as string | null | undefined) ?? null;
    const priceCents = Number(o.priceCents ?? o.price_cents ?? 0);
    const active = Boolean(o.active ?? true);
    const createdAt = (o.createdAt as string | undefined) ??
      (o.created_at as string | undefined);
    const updatedAt = (o.updatedAt as string | undefined) ??
      (o.updated_at as string | undefined);
    return { id, title, description, priceCents, active, createdAt, updatedAt };
  }

  async list(filters: ProductFilters): Promise<ProductListItem[]> {
    const q = filters.q?.trim();
    const url = q ? `${baseUrl}/products/search` : `${baseUrl}/products`;
    const query = q ? { q } : undefined;
    const res = await http.get<ProductListItem[]>({ url, query });
    const handled = result.from(res);
    if (handled.isError()) throw handled.ErrorValue();
    const data = handled.SuccessValue().data as unknown;
    const list = Array.isArray(data) ? data : [];
    return list.map((p) => this.coerceListItem(p));
  }

  async getById(id: string): Promise<Product | null> {
    const res = await http.get<Product>({ url: `${baseUrl}/products/${id}` });
    const handled = result.from(res);
    if (handled.isError()) throw handled.ErrorValue();
    const data = handled.SuccessValue().data as unknown;
    if (!data) return null;
    return this.coerceProduct(data, id);
  }

  async create(
    payload: Omit<Product, "id" | "createdAt" | "updatedAt">,
  ): Promise<Product> {
    const res = await http.post<Product>({
      url: `${baseUrl}/products`,
      body: {
        title: payload.title,
        description: payload.description ?? null,
        priceCents: payload.priceCents,
        active: payload.active,
      },
    });
    const handled = result.from(res);
    if (handled.isError()) throw handled.ErrorValue();
    const data = handled.SuccessValue().data as unknown;
    return this.coerceProduct(data);
  }

  async update(
    id: string,
    payload: Partial<Omit<Product, "id">>,
  ): Promise<Product> {
    const body: Record<string, unknown> = {};
    if (payload.title != null) body.title = payload.title;
    if (payload.description !== undefined) {
      body.description = payload.description;
    }
    if (payload.priceCents != null) body.priceCents = payload.priceCents;
    if (payload.active != null) body.active = payload.active;
    const res = await http.put<Product>({
      url: `${baseUrl}/products/${id}`,
      body,
    });
    const handled = result.from(res);
    if (handled.isError()) throw handled.ErrorValue();
    const data = handled.SuccessValue().data as unknown;
    return this.coerceProduct(data, id);
  }

  async toggleActive(id: string, active: boolean): Promise<void> {
    const res = await http.put({
      url: `${baseUrl}/products/${id}`,
      body: { active },
    });
    const handled = result.from(res);
    if (handled.isError()) throw handled.ErrorValue();
  }
}

export const createProductsRepository = (): IProductsRepository =>
  new ProductsRepository();
