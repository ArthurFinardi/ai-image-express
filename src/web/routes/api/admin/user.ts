import type { Handlers } from "$fresh/server.ts";
import { getUserFromRequest } from "../../../features/auth/data/infra/session.server.ts";

export const handler: Handlers = {
  async GET(req) {
    // Permite GET para usuários autenticados (admin chat e gestão usuários)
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
    const baseUrl = Deno.env.get("SUPABASE_API_BASE_URL");
    const envAuth = Deno.env.get("SUPABASE_API_AUTHORIZATION") ?? undefined;
    const reqAuth = req.headers.get("authorization") ?? undefined;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
    const chosenAuth = envAuth || reqAuth ||
      (anonKey ? `Bearer ${anonKey}` : undefined);
    if (!baseUrl || !chosenAuth) {
      return new Response(JSON.stringify({ error: "Configuração ausente" }), {
        status: 500,
        headers: { "content-type": "application/json" },
      });
    }
    const r = await fetch(`${baseUrl}/user/${encodeURIComponent(id)}`, {
      headers: { authorization: chosenAuth, accept: "application/json" },
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      return new Response(JSON.stringify({ error: "Usuário não encontrado" }), {
        status: r.status,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response(
      JSON.stringify({
        id: d.id,
        name: d.name ?? null,
        email: d.email ?? null,
        active: d.active ?? true,
        createdAt: d.createdAt ?? d["created_at"] ?? null,
        roles: Array.isArray(d["roles"])
          ? (d["roles"] as unknown[]).map((x) => String(x))
          : [],
        cpf: (d as Record<string, unknown>)["cpf"] ?? null,
        birthDate: (d as Record<string, unknown>)["birthDate"] ??
          (d as Record<string, unknown>)["birth_date"] ?? null,
        nationality: (d as Record<string, unknown>)["nationality"] ?? null,
        birthCity: (d as Record<string, unknown>)["birthCity"] ??
          (d as Record<string, unknown>)["birth_city"] ?? null,
        addressCep: (d as Record<string, unknown>)["addressCep"] ??
          (d as Record<string, unknown>)["address_cep"] ?? null,
        addressStreet: (d as Record<string, unknown>)["addressStreet"] ??
          (d as Record<string, unknown>)["address_street"] ?? null,
        addressNumber: (d as Record<string, unknown>)["addressNumber"] ??
          (d as Record<string, unknown>)["address_number"] ?? null,
        addressComplement:
          (d as Record<string, unknown>)["addressComplement"] ??
            (d as Record<string, unknown>)["address_complement"] ?? null,
        addressDistrict: (d as Record<string, unknown>)["addressDistrict"] ??
          (d as Record<string, unknown>)["address_district"] ?? null,
        addressCity: (d as Record<string, unknown>)["addressCity"] ??
          (d as Record<string, unknown>)["address_city"] ?? null,
        addressState: (d as Record<string, unknown>)["addressState"] ??
          (d as Record<string, unknown>)["address_state"] ?? null,
      }),
      {
        headers: { "content-type": "application/json" },
      },
    );
  },
  async PATCH(req) {
    // Apenas role 'user' pode alterar status
    const me = await getUserFromRequest(req);
    const rolesSet = new Set(
      (((me as unknown) as { roles?: string[] } | null)?.roles ??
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
      !nationality && !birthCity && !addressCep && !addressStreet &&
      !addressNumber &&
      !addressComplement && !addressDistrict && !addressCity && !addressState
    ) {
      return new Response(JSON.stringify({ error: "payload inválido" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
    const baseUrl = Deno.env.get("SUPABASE_API_BASE_URL");
    const envAuth = Deno.env.get("SUPABASE_API_AUTHORIZATION") ?? undefined;
    const reqAuth = req.headers.get("authorization") ?? undefined;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? undefined;
    const chosenAuth = envAuth || reqAuth ||
      (anonKey ? `Bearer ${anonKey}` : undefined);
    if (!baseUrl || !chosenAuth) {
      return new Response(JSON.stringify({ error: "Configuração ausente" }), {
        status: 500,
        headers: { "content-type": "application/json" },
      });
    }
    const r = await fetch(`${baseUrl}/user/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: {
        authorization: chosenAuth,
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify({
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
      }),
    });
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      return new Response(
        JSON.stringify({ error: d?.error ?? "Falha ao atualizar" }),
        {
          status: 502,
          headers: { "content-type": "application/json" },
        },
      );
    }
    return new Response(JSON.stringify({ ok: true }), {
      headers: { "content-type": "application/json" },
    });
  },
};

export default function ApiAdminUser() {
  return null;
}
