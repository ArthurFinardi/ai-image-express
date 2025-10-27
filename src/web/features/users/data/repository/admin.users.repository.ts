import { resolveFunctionsAuth } from "../../../../../core/infra/api/config.ts";
import type { UserEntity } from "../../domain/entities/user.entity.ts";
import type { IAdminUsersRepository } from "../../domain/repository/admin.users.repository.ts";

export class AdminUsersRepository implements IAdminUsersRepository {
  private mapUser(d: Record<string, unknown>): UserEntity {
    return {
      id: String(d.id ?? ""),
      name: (d.name ?? null) as string | null,
      email: (d.email ?? null) as string | null,
      active: Boolean(d.active ?? true),
      createdAt: (d["createdAt"] ?? d["created_at"] ?? null) as string | null,
      roles: Array.isArray(d["roles"])
        ? (d["roles"] as unknown[]).map((x) => String(x))
        : [],
      cpf: (d["cpf"] ?? null) as string | null,
      birthDate: (d["birthDate"] ?? d["birth_date"] ?? null) as string | null,
      nationality: (d["nationality"] ?? null) as string | null,
      birthCity: (d["birthCity"] ?? d["birth_city"] ?? null) as string | null,
      addressCep: (d["addressCep"] ?? d["address_cep"] ?? null) as
        | string
        | null,
      addressStreet: (d["addressStreet"] ?? d["address_street"] ?? null) as
        | string
        | null,
      addressNumber: (d["addressNumber"] ?? d["address_number"] ?? null) as
        | string
        | null,
      addressComplement:
        (d["addressComplement"] ?? d["address_complement"] ?? null) as
          | string
          | null,
      addressDistrict:
        (d["addressDistrict"] ?? d["address_district"] ?? null) as
          | string
          | null,
      addressCity: (d["addressCity"] ?? d["address_city"] ?? null) as
        | string
        | null,
      addressState: (d["addressState"] ?? d["address_state"] ?? null) as
        | string
        | null,
    };
  }

  async list(params: { q?: string; limit?: number }): Promise<UserEntity[]> {
    const { baseUrl, authHeader } = resolveFunctionsAuth();
    if (!baseUrl || !authHeader) return [];
    const target = new URL(
      params.q ? `${baseUrl}/user/search` : `${baseUrl}/user`,
    );
    if (params.q) target.searchParams.set("name", params.q);
    if (params.limit != null) {
      target.searchParams.set("limit", String(params.limit));
    }
    const r = await fetch(target, {
      headers: { authorization: authHeader, accept: "application/json" },
    });
    const data = await r.json().catch(() => [] as unknown);
    const list = Array.isArray(data) ? data as unknown[] : [];
    return list.map((u) => this.mapUser(u as Record<string, unknown>)).filter((
      u,
    ) => u.id);
  }

  async getById(id: string): Promise<UserEntity | null> {
    const { baseUrl, authHeader } = resolveFunctionsAuth();
    if (!baseUrl || !authHeader) return null;
    const r = await fetch(`${baseUrl}/user/${encodeURIComponent(id)}`, {
      headers: { authorization: authHeader, accept: "application/json" },
    });
    const d = await r.json().catch(() => ({} as Record<string, unknown>));
    if (!r.ok) return null;
    return this.mapUser(d);
  }

  async update(
    id: string,
    payload: Partial<UserEntity> & { roles?: string[] },
  ): Promise<void> {
    const { baseUrl, authHeader } = resolveFunctionsAuth();
    if (!baseUrl || !authHeader) throw new Error("Configuração ausente");
    const body: Record<string, unknown> = {};
    if (payload.active !== undefined) body.active = payload.active;
    if (payload.roles) body.roles = payload.roles;
    if (payload.name !== undefined) body.name = payload.name;
    if (payload.cpf !== undefined) body.cpf = payload.cpf;
    if (payload.birthDate !== undefined) body.birthDate = payload.birthDate;
    if (payload.nationality !== undefined) {
      body.nationality = payload.nationality;
    }
    if (payload.birthCity !== undefined) body.birthCity = payload.birthCity;
    if (payload.addressCep !== undefined) body.addressCep = payload.addressCep;
    if (payload.addressStreet !== undefined) {
      body.addressStreet = payload.addressStreet;
    }
    if (payload.addressNumber !== undefined) {
      body.addressNumber = payload.addressNumber;
    }
    if (payload.addressComplement !== undefined) {
      body.addressComplement = payload.addressComplement;
    }
    if (payload.addressDistrict !== undefined) {
      body.addressDistrict = payload.addressDistrict;
    }
    if (payload.addressCity !== undefined) {
      body.addressCity = payload.addressCity;
    }
    if (payload.addressState !== undefined) {
      body.addressState = payload.addressState;
    }
    const r = await fetch(`${baseUrl}/user/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: {
        authorization: authHeader,
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error("Falha ao atualizar usuário");
  }
}

export const createAdminUsersRepository = () => new AdminUsersRepository();
