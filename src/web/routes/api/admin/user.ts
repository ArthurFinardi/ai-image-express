import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../../core/infra/auth/session.server.ts";
import { AdminUsersService } from "../../../features/users/domain/services/admin.users.service.impl.ts";
import { createAdminUsersRepository } from "../../../features/users/data/repository/admin.users.repository.ts";

export const handler: Handlers = {
  async GET(req) {
    const me = await getUserFromRequest(req);
    if (!me) return new Response("Unauthorized", { status: 401 });
    const url = new URL(req.url);
    const id = url.searchParams.get("id") ?? "";
    if (!id) {
      return new Response(JSON.stringify({ error: "id obrigatório" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
    const svc = new AdminUsersService(createAdminUsersRepository());
    const u = await svc.getById(id);
    if (!u) {
      return new Response(JSON.stringify({ error: "Usuário não encontrado" }), {
        status: 404,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response(
      JSON.stringify({
        id: u.id,
        name: u.name ?? null,
        email: u.email ?? null,
        active: u.active ?? true,
        createdAt: u.createdAt ?? null,
        roles: Array.isArray(u.roles) ? u.roles : [],
        cpf: u.cpf ?? null,
        birthDate: u.birthDate ?? null,
        nationality: u.nationality ?? null,
        birthCity: u.birthCity ?? null,
        addressCep: u.addressCep ?? null,
        addressStreet: u.addressStreet ?? null,
        addressNumber: u.addressNumber ?? null,
        addressComplement: u.addressComplement ?? null,
        addressDistrict: u.addressDistrict ?? null,
        addressCity: u.addressCity ?? null,
        addressState: u.addressState ?? null,
      }),
      { headers: { "content-type": "application/json" } },
    );
  },
  async PATCH(req) {
    const me = await getUserFromRequest(req);
    const rolesSet = new Set(
      ((((me as unknown) as { roles?: string[] } | null)?.roles) ??
        []) as string[],
    );
    if (!me) return new Response("Unauthorized", { status: 401 });
    if (!rolesSet.has("user")) {
      return new Response("Forbidden", { status: 403 });
    }

    const url = new URL(req.url);
    const id = url.searchParams.get("id") ?? "";
    if (!id) {
      return new Response(JSON.stringify({ error: "id obrigatório" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    const hasActive = Object.prototype.hasOwnProperty.call(body, "active");
    const active = hasActive
      ? Boolean((body as Record<string, unknown>).active)
      : undefined;
    const nextRoles = Array.isArray((body as Record<string, unknown>).roles)
      ? ((body as Record<string, unknown>).roles as unknown[]).map((r) =>
        String(r)
      )
      : undefined;
    const name = (body as Record<string, unknown>).name as string | undefined;
    const cpf = (body as Record<string, unknown>).cpf as
      | string
      | undefined
      | null;
    const birthDate = (body as Record<string, unknown>).birthDate as
      | string
      | undefined
      | null;
    const nationality = (body as Record<string, unknown>).nationality as
      | string
      | undefined
      | null;
    const birthCity = (body as Record<string, unknown>).birthCity as
      | string
      | undefined
      | null;
    const addressCep = (body as Record<string, unknown>).addressCep as
      | string
      | undefined
      | null;
    const addressStreet = (body as Record<string, unknown>).addressStreet as
      | string
      | undefined
      | null;
    const addressNumber = (body as Record<string, unknown>).addressNumber as
      | string
      | undefined
      | null;
    const addressComplement = (body as Record<string, unknown>)
      .addressComplement as string | undefined | null;
    const addressDistrict = (body as Record<string, unknown>).addressDistrict as
      | string
      | undefined
      | null;
    const addressCity = (body as Record<string, unknown>).addressCity as
      | string
      | undefined
      | null;
    const addressState = (body as Record<string, unknown>).addressState as
      | string
      | undefined
      | null;

    if (
      active == null && nextRoles == null && !name && !cpf && !birthDate &&
      !nationality && !birthCity &&
      !addressCep && !addressStreet && !addressNumber && !addressComplement &&
      !addressDistrict && !addressCity && !addressState
    ) {
      return new Response(JSON.stringify({ error: "payload inválido" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }

    const svc = new AdminUsersService(createAdminUsersRepository());
    try {
      await svc.update(id, {
        ...(hasActive ? { active } : {}),
        ...(nextRoles ? { roles: nextRoles } : {}),
        ...(name ? { name } : {}),
        ...(cpf !== undefined ? { cpf } : {}),
        ...(birthDate !== undefined ? { birthDate } : {}),
        ...(nationality !== undefined ? { nationality } : {}),
        ...(birthCity !== undefined ? { birthCity } : {}),
        ...(addressCep !== undefined ? { addressCep } : {}),
        ...(addressStreet !== undefined ? { addressStreet } : {}),
        ...(addressNumber !== undefined ? { addressNumber } : {}),
        ...(addressComplement !== undefined ? { addressComplement } : {}),
        ...(addressDistrict !== undefined ? { addressDistrict } : {}),
        ...(addressCity !== undefined ? { addressCity } : {}),
        ...(addressState !== undefined ? { addressState } : {}),
      });
    } catch {
      return new Response(JSON.stringify({ error: "Falha ao atualizar" }), {
        status: 502,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ ok: true }), {
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiAdminUser() {
  return null;
}
