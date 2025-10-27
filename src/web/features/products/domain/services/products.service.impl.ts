import type { IProductsRepository } from "../repository/products.repository.ts";
import type { IProductsService } from "./products.service.ts";
import type {
  Product,
  ProductFilters,
  ProductListItem,
  ProductSort,
  SortOrder,
} from "../entities/product.entity.ts";

export class ProductsService implements IProductsService {
  constructor(private readonly repo: IProductsRepository) {}

  private normalizeFilters(filters: ProductFilters): Required<ProductFilters> {
    const q = (filters.q ?? "").toString().trim();
    const page = Math.max(1, Number(filters.page ?? 1));
    const pageSize = Math.min(100, Math.max(5, Number(filters.pageSize ?? 10)));
    const sort = (filters.sort ?? "createdAt") as ProductSort;
    const order = (filters.order ?? "desc") as SortOrder;
    return { q, page, pageSize, sort, order };
  }

  async list(filters: ProductFilters): Promise<ProductListItem[]> {
    const f = this.normalizeFilters(filters);
    return await this.repo.list(f);
  }

  getById(id: string): Promise<Product | null> {
    return this.repo.getById(id);
  }

  async create(
    payload: {
      title: string;
      description?: string | null;
      priceCents: number;
      active?: boolean;
    },
  ): Promise<Product> {
    if (!payload.title?.trim()) {
      throw new Error("Nome do produto é obrigatório");
    }
    if (!Number.isFinite(payload.priceCents) || payload.priceCents <= 0) {
      throw new Error("Preço deve ser maior que zero");
    }
    const active = payload.active ?? true;
    return await this.repo.create({
      id: "", // ignorado no create
      title: payload.title.trim(),
      description: payload.description ?? null,
      priceCents: Math.round(payload.priceCents),
      active,
    } as Product);
  }

  async update(
    id: string,
    payload: Partial<
      {
        title: string;
        description?: string | null;
        priceCents: number;
        active: boolean;
      }
    >,
  ): Promise<Product> {
    if (payload.title != null && !payload.title.trim()) {
      throw new Error("Nome inválido");
    }
    if (payload.priceCents != null) {
      if (!Number.isFinite(payload.priceCents) || payload.priceCents <= 0) {
        throw new Error("Preço deve ser maior que zero");
      }
      payload.priceCents = Math.round(payload.priceCents);
    }
    return await this.repo.update(id, payload as Partial<Omit<Product, "id">>);
  }

  async toggleActive(id: string, active: boolean): Promise<void> {
    await this.repo.toggleActive(id, active);
  }
}
