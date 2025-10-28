import { useEffect, useMemo, useRef, useState } from "preact/hooks";

type UserItem = {
  id: string;
  name?: string | null;
  email?: string | null;
  active?: boolean;
  createdAt?: string | null;
  roles?: string[];
  cpf?: string | null;
  birthDate?: string | null;
  nationality?: string | null;
  birthCity?: string | null;
  addressCep?: string | null;
  addressStreet?: string | null;
  addressNumber?: string | null;
  addressComplement?: string | null;
  addressDistrict?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
};

export default function UsersPanel() {
  const [items, setItems] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<UserItem | null>(null);
  const pollRef = useRef<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [rolesOpen, setRolesOpen] = useState(false);
  const allRoles = [
    "chat",
    "system",
    "service",
    "user",
    "product",
    "configs",
    "orders",
  ] as const;
  const [editRoles, setEditRoles] = useState<string[]>([]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formCpf, setFormCpf] = useState<string | "" | null>("");
  const [formBirthDate, setFormBirthDate] = useState<string | "" | null>("");
  const [formNationality, setFormNationality] = useState<string | "" | null>(
    "",
  );
  const [formBirthCity, setFormBirthCity] = useState<string | "" | null>("");
  const [addressOpen, setAddressOpen] = useState(false);
  const [addrCep, setAddrCep] = useState("");
  const [addrStreet, setAddrStreet] = useState("");
  const [addrNumber, setAddrNumber] = useState("");
  const [addrComplement, setAddrComplement] = useState("");
  const [addrDistrict, setAddrDistrict] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrState, setAddrState] = useState("");
  const [_addrLoading, setAddrLoading] = useState(false);
  // Filtros
  const [showActive, setShowActive] = useState(true);
  const [showInactive, setShowInactive] = useState(true);
  const [filterRole, setFilterRole] = useState<string>(""); // vazio = todas
  const lastCepRef = useRef<string>("");
  const BRAZIL_UFS = [
    "AC",
    "AL",
    "AP",
    "AM",
    "BA",
    "CE",
    "DF",
    "ES",
    "GO",
    "MA",
    "MT",
    "MS",
    "MG",
    "PA",
    "PB",
    "PR",
    "PE",
    "PI",
    "RJ",
    "RN",
    "RS",
    "RO",
    "RR",
    "SC",
    "SP",
    "SE",
    "TO",
  ] as const;
  // Helpers: máscaras e sanitização
  const formatCep = (v: string): string => {
    const s = (v || "").replace(/\D/g, "").slice(0, 8);
    return s.length > 5 ? `${s.slice(0, 5)}-${s.slice(5)}` : s;
  };
  const sanitizeCep = (v: string): string =>
    (v || "").replace(/\D/g, "").slice(0, 8);
  const sanitizeUf = (v: string): string =>
    (v || "").replace(/[^a-z]/gi, "").toUpperCase().slice(0, 2);
  const sanitizeCpf = (v: string): string =>
    (v || "").replace(/\D/g, "").slice(0, 11);
  const formatCpf = (v: string): string => {
    const s = sanitizeCpf(v);
    if (s.length <= 3) return s;
    if (s.length <= 6) return `${s.slice(0, 3)}.${s.slice(3)}`;
    if (s.length <= 9) return `${s.slice(0, 3)}.${s.slice(3, 6)}.${s.slice(6)}`;
    return `${s.slice(0, 3)}.${s.slice(3, 6)}.${s.slice(6, 9)}-${s.slice(9)}`;
  };
  const fetchCep = async (raw: string) => {
    const { fetchAddressByCep } = await import(
      "../../../core/infra/integrations/viacep/viacep.client.ts"
    );
    const clean = sanitizeCep(raw);
    if (clean.length !== 8) return;
    if (lastCepRef.current === clean) return;
    lastCepRef.current = clean;
    setAddrLoading(true);
    try {
      const res = await fetchAddressByCep(clean);
      if (res) {
        setAddrCep(res.cep);
        setAddrStreet(res.street);
        setAddrDistrict(res.district);
        setAddrCity(res.city);
        setAddrState(res.state);
      }
    } finally {
      setAddrLoading(false);
    }
  };

  const fetchList = async (opts?: { silent?: boolean }) => {
    const silent = opts?.silent ?? false;
    if (!silent) setLoading(true);
    setRefreshing(true);
    try {
      const p = new URLSearchParams();
      p.set("limit", "100");
      const res = await fetch(`/api/admin/users?${p.toString()}`, {
        credentials: "include",
      });
      const data = await res.json().catch(() => []);
      if (Array.isArray(data)) {
        const mapped: UserItem[] = data.map((u: Record<string, unknown>) => ({
          id: String(u.id ?? ""),
          name: (u.name ?? null) as string | null,
          email: (u.email ?? null) as string | null,
          active: Boolean(u.active ?? true),
          createdAt: (u.createdAt ?? u["created_at"] ?? null) as string | null,
          roles: Array.isArray(u["roles"])
            ? (u["roles"] as unknown[]).map((x) => String(x))
            : [],
          cpf: (u["cpf"] ?? null) as string | null,
        })).filter((x) => x.id);
        setItems(mapped);
      }
    } finally {
      setRefreshing(false);
      if (!silent) setLoading(false);
    }
  };

  const fetchDetails = async (id: string) => {
    try {
      const r = await fetch(`/api/admin/user?id=${encodeURIComponent(id)}`, {
        credentials: "include",
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok) setSelected({ id, ...d });
    } catch {
      /* noop */
    }
  };

  const toggleActive = async () => {
    if (!selectedId || selected == null) return;
    try {
      const res = await fetch(
        `/api/admin/user?id=${encodeURIComponent(selectedId)}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ active: !selected.active }),
        },
      );
      if (!res.ok) {
        setToast("Falha ao atualizar usuário");
        setTimeout(() => setToast(null), 3000);
        return;
      }
      // Atualiza cache local
      setItems((arr) =>
        arr.map((x) =>
          x.id === selectedId ? { ...x, active: !selected.active } : x
        )
      );
      setSelected((u) => (u ? { ...u, active: !u.active } : u));
      setToast(!selected.active ? "Usuário ativado" : "Usuário desativado");
      setTimeout(() => setToast(null), 3000);
    } catch {
      setToast("Falha ao atualizar usuário");
      setTimeout(() => setToast(null), 3000);
    }
  };

  const openRoles = () => {
    if (!selected) return;
    setEditRoles([...(selected.roles ?? [])]);
    setRolesOpen(true);
  };

  const openProfile = () => {
    if (!selected) return;
    setFormName(selected.name ?? "");
    setFormCpf(sanitizeCpf(selected.cpf ?? ""));
    setFormBirthDate(selected.birthDate ?? "");
    setFormNationality(selected.nationality ?? "");
    setFormBirthCity(selected.birthCity ?? "");
    setProfileOpen(true);
  };

  const openAddress = () => {
    if (!selected) return;
    setAddrCep(sanitizeCep(selected.addressCep ?? ""));
    setAddrStreet(selected.addressStreet ?? "");
    setAddrNumber(selected.addressNumber ?? "");
    setAddrComplement(selected.addressComplement ?? "");
    setAddrDistrict(selected.addressDistrict ?? "");
    setAddrCity(selected.addressCity ?? "");
    setAddrState(sanitizeUf(selected.addressState ?? ""));
    setAddressOpen(true);
  };

  const toggleRole = (r: string) => {
    setEditRoles((arr) =>
      arr.includes(r) ? arr.filter((x) => x !== r) : [...arr, r]
    );
  };

  const saveRoles = async () => {
    if (!selectedId) return;
    try {
      const res = await fetch(
        `/api/admin/user?id=${encodeURIComponent(selectedId)}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ roles: editRoles }),
        },
      );
      if (!res.ok) {
        setToast("Falha ao salvar roles");
        setTimeout(() => setToast(null), 3000);
        return;
      }
      setSelected((u) => (u ? { ...u, roles: [...editRoles] } : u));
      setToast("Roles atualizadas");
      setTimeout(() => setToast(null), 3000);
      setRolesOpen(false);
    } catch {
      setToast("Falha ao salvar roles");
      setTimeout(() => setToast(null), 3000);
    }
  };

  useEffect(() => {
    void fetchList({ silent: true });
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(
      () => void fetchList({ silent: true }),
      10000,
    ) as unknown as number;
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  useEffect(() => {
    if (selectedId) void fetchDetails(selectedId);
  }, [selectedId]);

  const counts = useMemo(() => {
    const total = items.length;
    const active = items.filter((x) => x.active).length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [items]);

  const filteredItems = useMemo(() => {
    const term = q.trim().toLowerCase();
    const digits = term.replace(/\D/g, "");
    return items.filter((u) => {
      // status filter
      if (!showActive && u.active) return false;
      if (!showInactive && !u.active) return false;
      // role filter
      if (filterRole && !(u.roles ?? []).includes(filterRole)) return false;
      // text filter
      if (!term) return true;
      const name = (u.name ?? "").toLowerCase();
      const email = (u.email ?? "").toLowerCase();
      const cpfDigits = (u.cpf ?? "").replace(/\D/g, "");
      if (name.includes(term)) return true;
      if (email.includes(term)) return true;
      if (digits && cpfDigits.includes(digits)) return true;
      return false;
    });
  }, [items, q, showActive, showInactive, filterRole]);

  return (
    <div class="grid h-full w-full grid-cols-12 gap-4">
      {toast && (
        <div
          class="fixed z-50 left-1/2 -translate-x-1/2 rounded-xl px-3 py-2 text-xs sm:text-sm font-medium shadow"
          style={{
            top: "calc(var(--chat-navbar-height, 64px) + 8px)",
            backgroundImage:
              "linear-gradient(90deg, #BEDBFF 0%, #7BF1A8 50%, #FFF085 100%)",
            color: "#1D293D",
            boxShadow: "0 10px 20px -10px rgba(0,0,0,0.2)",
          }}
        >
          {toast}
        </div>
      )}
      {/* Coluna 1: Estatísticas + Filtros + Ferramentas */}
      <aside class="col-span-3 flex h-full flex-col border-r border-base-200">
        {/* Estatísticas */}
        <div class="flex items-center justify-between p-3">
          <div class="text-sm font-semibold text-base-content/70">
            Estatísticas
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2 px-3 pb-3 text-xs">
          <div class="rounded-lg border border-base-200 p-2">
            <div class="text-base-content/60">Total</div>
            <div class="text-base-content font-semibold">{counts.total}</div>
          </div>
          <div class="rounded-lg border border-base-200 p-2">
            <div class="text-base-content/60">Ativos</div>
            <div class="text-base-content font-semibold">{counts.active}</div>
          </div>
          <div class="col-span-2 rounded-lg border border-base-200 p-2">
            <div class="text-base-content/60">Inativos</div>
            <div class="text-base-content font-semibold">{counts.inactive}</div>
          </div>
        </div>
        {/* Filtros */}
        <div class="px-3 pb-2 mt-4 md:mt-6">
          <div class="mb-2 text-sm font-semibold text-base-content/70">
            Filtros
          </div>
          <input
            type="text"
            class="w-full rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm"
            placeholder="Buscar por nome, email ou CPF"
            value={q}
            onInput={(e) => setQ((e.currentTarget as HTMLInputElement).value)}
          />
        </div>
        <div class="px-3 pb-2 flex items-center gap-2 text-xs text-base-content/70">
          <label class="flex items-center gap-1">
            <input
              type="checkbox"
              checked={showActive}
              onChange={(e) =>
                setShowActive((e.currentTarget as HTMLInputElement).checked)}
            />
            Ativos
          </label>
          <label class="flex items-center gap-1">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) =>
                setShowInactive((e.currentTarget as HTMLInputElement).checked)}
            />
            Inativos
          </label>
          <span>Role:</span>
          <select
            class="rounded-md border border-base-300 bg-base-100 px-2 py-1"
            value={filterRole}
            onChange={(e) =>
              setFilterRole((e.currentTarget as HTMLSelectElement).value)}
          >
            <option value="">Todas</option>
            {allRoles.map((r) => <option value={r} key={r}>{r}</option>)}
          </select>
        </div>
        {/* Ferramentas */}
        <div class="px-3 pb-3 mt-4 md:mt-6">
          <div class="mb-2 text-sm font-semibold text-base-content/70">
            Ferramentas
          </div>
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
              onClick={() => void fetchList({ silent: true })}
            >
              Recarregar
            </button>
            <button
              type="button"
              class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
              onClick={() => void toggleActive()}
              disabled={!selectedId}
              title={selected?.active ? "Desativar usuário" : "Ativar usuário"}
            >
              {selected?.active ? "Desativar" : "Ativar"}
            </button>
            <button
              type="button"
              class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
              onClick={() => openRoles()}
              disabled={!selectedId}
              title="Editar roles"
            >
              Editar roles
            </button>
            <button
              type="button"
              class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
              onClick={() => openProfile()}
              disabled={!selectedId}
              title="Editar cadastro"
            >
              Editar cadastro
            </button>
            <button
              type="button"
              class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
              onClick={() => openAddress()}
              disabled={!selectedId}
              title="Editar endereço"
            >
              Editar endereço
            </button>
          </div>
        </div>
      </aside>

      {/* Coluna 2: Lista de usuários */}
      <aside class="col-span-4 flex h-full min-h-0 flex-col border-r border-base-200">
        <div class="sticky top-0 z-10 flex items-center justify-between border-b border-base-200 bg-base-100 p-3">
          <div class="text-sm font-semibold text-base-content/70">Usuários</div>
          <button
            type="button"
            class="h-9 w-9 rounded-lg text-base-content/70 hover:bg-base-200"
            title="Recarregar"
            onClick={() => void fetchList({ silent: true })}
          >
            <span
              class={`fa-solid fa-rotate-right ${refreshing ? "fa-spin" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
        <div class="min-h-0 flex-1 overflow-auto p-3">
          {loading && (
            <div class="flex min-h-[160px] items-center justify-center">
              <span
                class="fa-solid fa-spinner fa-spin text-2xl text-base-content/60"
                aria-hidden="true"
              />
            </div>
          )}
          <ul class="space-y-2">
            {filteredItems.map((it) => (
              <li>
                <button
                  type="button"
                  class={`w-full rounded-lg border px-3 py-2 text-left hover:bg-base-200 ${
                    selectedId === it.id
                      ? "border-base-300 bg-base-200/60"
                      : "border-base-200 bg-base-100"
                  }`}
                  onClick={() => setSelectedId(it.id)}
                >
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2 min-w-0">
                      <span
                        class={`inline-block h-2.5 w-2.5 rounded-full ${
                          it.active ? "bg-green-500" : "bg-base-300"
                        }`}
                        aria-hidden="true"
                      />
                      <div class="min-w-0">
                        <div
                          class="line-clamp-1 text-[15px] font-medium"
                          style={{
                            color: "#3B3B3B",
                            fontFamily: "'Roboto', sans-serif",
                          }}
                        >
                          {it.name ?? "Sem nome"}
                        </div>
                        <div class="mt-0.5 text-xs text-base-content/60 line-clamp-1">
                          {it.email ?? "—"}
                        </div>
                      </div>
                    </div>
                    <div class="ml-2 text-xs text-base-content/60 whitespace-nowrap">
                      {it.createdAt
                        ? new Date(it.createdAt).toLocaleDateString()
                        : ""}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Coluna 3: Detalhes */}
      <section class="col-span-5 flex min-w-0 min-h-0 flex-col">
        {!selected && (
          <div class="m-auto text-base-content/60">Selecione um usuário</div>
        )}
        {selected && (
          <div class="flex-1 min-h-0 px-4 py-3">
            <div class="mx-auto max-w-3xl h-full flex flex-col">
              <div class="sticky top-0 z-10 bg-base-100 border-b border-base-200 pb-2">
                <div class="flex items-center justify-between">
                  <div class="text-lg font-semibold">
                    {selected.name ?? "Usuário"}
                  </div>
                  <div class="text-xs text-base-content/60">
                    {selected.createdAt
                      ? new Date(selected.createdAt).toLocaleString()
                      : ""}
                  </div>
                </div>
              </div>
              <div class="flex-1 overflow-auto">
                <div class="grid grid-cols-2 gap-3 text-sm py-3">
                  <div class="rounded-lg border border-base-200 p-3">
                    <div class="text-base-content/60">E-mail</div>
                    <div class="text-base-content">{selected.email ?? "—"}</div>
                  </div>
                  <div class="rounded-lg border border-base-200 p-3">
                    <div class="text-base-content/60">Status</div>
                    <div class="text-base-content">
                      {selected.active ? "Ativo" : "Inativo"}
                    </div>
                  </div>
                  <div class="rounded-lg border border-base-200 p-3 col-span-2">
                    <div class="text-base-content/60">Roles</div>
                    <div class="text-base-content">
                      {(selected.roles ?? []).join(", ") || "—"}
                    </div>
                  </div>
                  <div class="rounded-lg border border-base-200 p-3 col-span-2">
                    <div class="mb-2 text-sm font-semibold text-base-content/70">
                      Dados Cadastrais
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                      <div>
                        <div class="text-base-content/60">CPF</div>
                        <div class="text-base-content">
                          {selected.cpf ? formatCpf(selected.cpf) : "—"}
                        </div>
                      </div>
                      <div>
                        <div class="text-base-content/60">
                          Data de nascimento
                        </div>
                        <div class="text-base-content">
                          {selected.birthDate
                            ? new Date(selected.birthDate).toLocaleDateString()
                            : "—"}
                        </div>
                      </div>
                      <div>
                        <div class="text-base-content/60">Nacionalidade</div>
                        <div class="text-base-content">
                          {selected.nationality ?? "—"}
                        </div>
                      </div>
                      <div>
                        <div class="text-base-content/60">Cidade natal</div>
                        <div class="text-base-content">
                          {selected.birthCity ?? "—"}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="rounded-lg border border-base-200 p-3 col-span-2">
                    <div class="mb-2 text-sm font-semibold text-base-content/70">
                      Endereço
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                      <div>
                        <div class="text-base-content/60">CEP</div>
                        <div class="text-base-content">
                          {selected.addressCep
                            ? formatCep(selected.addressCep)
                            : "—"}
                        </div>
                      </div>
                      <div>
                        <div class="text-base-content/60">UF</div>
                        <div class="text-base-content">
                          {selected.addressState ?? "—"}
                        </div>
                      </div>
                      <div class="col-span-2">
                        <div class="text-base-content/60">Logradouro</div>
                        <div class="text-base-content">
                          {selected.addressStreet ?? "—"}
                        </div>
                      </div>
                      <div>
                        <div class="text-base-content/60">Número</div>
                        <div class="text-base-content">
                          {selected.addressNumber ?? "—"}
                        </div>
                      </div>
                      <div>
                        <div class="text-base-content/60">Complemento</div>
                        <div class="text-base-content">
                          {selected.addressComplement ?? "—"}
                        </div>
                      </div>
                      <div>
                        <div class="text-base-content/60">Bairro</div>
                        <div class="text-base-content">
                          {selected.addressDistrict ?? "—"}
                        </div>
                      </div>
                      <div>
                        <div class="text-base-content/60">Cidade</div>
                        <div class="text-base-content">
                          {selected.addressCity ?? "—"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Modal de edição de roles (estilo semelhante à busca de chats) */}
      {rolesOpen && (
        <div
          class="fixed inset-0 z-50 flex items-start justify-center bg-black/40"
          onClick={() => setRolesOpen(false)}
        >
          <div
            class="mt-24 w-full max-w-xl rounded-xl border border-base-200 bg-base-100 p-4 text-base-content shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="flex items-center justify-between pb-2">
              <div class="text-sm font-semibold">Editar roles</div>
              <button
                type="button"
                class="h-8 w-8 rounded-lg text-base-content/70 hover:bg-base-200 hover:text-base-content"
                aria-label="Fechar"
                onClick={() => setRolesOpen(false)}
              >
                <span class="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <div class="space-y-2 py-2">
              {allRoles.map((r) => (
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    class="checkbox checkbox-sm"
                    checked={editRoles.includes(r)}
                    onChange={() => toggleRole(r)}
                  />
                  <span class="capitalize">{r}</span>
                </label>
              ))}
            </div>
            <div class="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                class="btn btn-primary"
                onClick={() => void saveRoles()}
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {addressOpen && (
        <div
          class="fixed inset-0 z-50 flex items-start justify-center bg-black/40"
          onClick={() => setAddressOpen(false)}
        >
          <div
            class="mt-24 w-full max-w-xl rounded-xl border border-base-200 bg-base-100 p-4 text-base-content shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="flex items-center justify-between pb-2">
              <div class="text-sm font-semibold">Editar endereço</div>
              <button
                type="button"
                class="h-8 w-8 rounded-lg text-base-content/70 hover:bg-base-200 hover:text-base-content"
                aria-label="Fechar"
                onClick={() => setAddressOpen(false)}
              >
                <span class="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <div class="space-y-3 py-2">
              {/* Linha 1: CEP + UF */}
              <div class="grid grid-cols-3 gap-2">
                <label class="form-control col-span-1">
                  <span class="label-text text-base-content/80">CEP</span>
                  <input
                    class="input input-bordered w-full"
                    type="text"
                    value={formatCep(addrCep)}
                    onInput={(e) => {
                      const v = sanitizeCep(
                        (e.currentTarget as HTMLInputElement).value,
                      );
                      setAddrCep(v);
                      if (v.length === 8) void fetchCep(v);
                      if (v.length < 8) lastCepRef.current = "";
                    }}
                    placeholder="00000000"
                  />
                </label>
                <label class="form-control col-span-2">
                  <span class="label-text text-base-content/80">UF</span>
                  <input
                    class="input input-bordered w-full"
                    type="text"
                    value={addrState}
                    list="ufs-list"
                    onInput={(e) =>
                      setAddrState(
                        sanitizeUf((e.currentTarget as HTMLInputElement).value),
                      )}
                    placeholder="UF"
                  />
                  <datalist id="ufs-list">
                    {BRAZIL_UFS.map((u) => <option value={u} key={u} />)}
                  </datalist>
                </label>
              </div>
              {/* Linha 2: Cidade + Bairro */}
              <div class="grid grid-cols-2 gap-2">
                <label class="form-control w-full">
                  <span class="label-text text-base-content/80">Cidade</span>
                  <input
                    class="input input-bordered w-full"
                    type="text"
                    value={addrCity}
                    onInput={(e) =>
                      setAddrCity((e.currentTarget as HTMLInputElement).value)}
                  />
                </label>
                <label class="form-control w-full">
                  <span class="label-text text-base-content/80">Bairro</span>
                  <input
                    class="input input-bordered w-full"
                    type="text"
                    value={addrDistrict}
                    onInput={(e) =>
                      setAddrDistrict(
                        (e.currentTarget as HTMLInputElement).value,
                      )}
                  />
                </label>
              </div>
              {/* Linha 3: Logradouro */}
              <label class="form-control w-full">
                <span class="label-text text-base-content/80">Logradouro</span>
                <input
                  class="input input-bordered w-full"
                  type="text"
                  value={addrStreet}
                  onInput={(e) =>
                    setAddrStreet((e.currentTarget as HTMLInputElement).value)}
                />
              </label>
              {/* Linha 4: Complemento + Número */}
              <div class="grid grid-cols-2 gap-2">
                <label class="form-control w-full">
                  <span class="label-text text-base-content/80">
                    Complemento
                  </span>
                  <input
                    class="input input-bordered w-full"
                    type="text"
                    value={addrComplement}
                    onInput={(e) =>
                      setAddrComplement(
                        (e.currentTarget as HTMLInputElement).value,
                      )}
                  />
                </label>
                <label class="form-control w-full">
                  <span class="label-text text-base-content/80">Número</span>
                  <input
                    class="input input-bordered w-full"
                    type="text"
                    value={addrNumber}
                    onInput={(e) =>
                      setAddrNumber(
                        (e.currentTarget as HTMLInputElement).value,
                      )}
                  />
                </label>
              </div>
            </div>
            <div class="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                class="btn btn-primary"
                onClick={async () => {
                  if (!selectedId) return;
                  try {
                    const res = await fetch(
                      `/api/admin/user?id=${encodeURIComponent(selectedId)}`,
                      {
                        method: "PATCH",
                        headers: { "content-type": "application/json" },
                        credentials: "include",
                        body: JSON.stringify({
                          addressCep: addrCep || null,
                          addressStreet: addrStreet || null,
                          addressNumber: addrNumber || null,
                          addressComplement: addrComplement || null,
                          addressDistrict: addrDistrict || null,
                          addressCity: addrCity || null,
                          addressState: addrState || null,
                        }),
                      },
                    );
                    if (!res.ok) throw new Error("Falha ao salvar endereço");
                    setSelected((u) =>
                      u
                        ? ({
                          ...u,
                          addressCep: sanitizeCep(addrCep) || null,
                          addressStreet: addrStreet || null,
                          addressNumber: addrNumber || null,
                          addressComplement: addrComplement || null,
                          addressDistrict: addrDistrict || null,
                          addressCity: addrCity || null,
                          addressState: sanitizeUf(addrState) || null,
                        })
                        : u
                    );
                    setToast("Endereço atualizado");
                    setTimeout(() => setToast(null), 3000);
                    setAddressOpen(false);
                  } catch {
                    setToast("Falha ao salvar endereço");
                    setTimeout(() => setToast(null), 3000);
                  }
                }}
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {profileOpen && (
        <div
          class="fixed inset-0 z-50 flex items-start justify-center bg-black/40"
          onClick={() => setProfileOpen(false)}
        >
          <div
            class="mt-24 w-full max-w-xl rounded-xl border border-base-200 bg-base-100 p-4 text-base-content shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="flex items-center justify-between pb-2">
              <div class="text-sm font-semibold">Editar cadastro</div>
              <button
                type="button"
                class="h-8 w-8 rounded-lg text-base-content/70 hover:bg-base-200 hover:text-base-content"
                aria-label="Fechar"
                onClick={() => setProfileOpen(false)}
              >
                <span class="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <div class="space-y-3 py-2">
              <label class="form-control w-full">
                <span class="label-text text-base-content/80">Nome</span>
                <input
                  class="input input-bordered w-full"
                  type="text"
                  value={formName}
                  onInput={(e) =>
                    setFormName((e.currentTarget as HTMLInputElement).value)}
                />
              </label>
              <label class="form-control w-full">
                <span class="label-text text-base-content/80">CPF</span>
                <input
                  class="input input-bordered w-full"
                  type="text"
                  inputMode="numeric"
                  value={formatCpf(formCpf ?? "")}
                  onInput={(e) =>
                    setFormCpf(
                      sanitizeCpf((e.currentTarget as HTMLInputElement).value),
                    )}
                  placeholder="000.000.000-00"
                />
              </label>
              <label class="form-control w-full">
                <span class="label-text text-base-content/80">
                  Data de nascimento
                </span>
                <input
                  class="input input-bordered w-full"
                  type="date"
                  value={formBirthDate ?? ""}
                  onInput={(e) =>
                    setFormBirthDate(
                      (e.currentTarget as HTMLInputElement).value,
                    )}
                />
              </label>
              <label class="form-control w-full">
                <span class="label-text text-base-content/80">
                  Nacionalidade
                </span>
                <input
                  class="input input-bordered w-full"
                  type="text"
                  value={formNationality ?? ""}
                  onInput={(e) =>
                    setFormNationality(
                      (e.currentTarget as HTMLInputElement).value,
                    )}
                />
              </label>
              <label class="form-control w-full">
                <span class="label-text text-base-content/80">
                  Cidade natal
                </span>
                <input
                  class="input input-bordered w-full"
                  type="text"
                  value={formBirthCity ?? ""}
                  onInput={(e) =>
                    setFormBirthCity(
                      (e.currentTarget as HTMLInputElement).value,
                    )}
                />
              </label>
            </div>
            <div class="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                class="btn btn-primary"
                onClick={async () => {
                  if (!selectedId) return;
                  try {
                    const res = await fetch(
                      `/api/admin/user?id=${encodeURIComponent(selectedId)}`,
                      {
                        method: "PATCH",
                        headers: { "content-type": "application/json" },
                        credentials: "include",
                        body: JSON.stringify({
                          name: formName,
                          cpf: formCpf ?? null,
                          birthDate: formBirthDate ?? null,
                          nationality: formNationality ?? null,
                          birthCity: formBirthCity ?? null,
                        }),
                      },
                    );
                    if (!res.ok) throw new Error("Falha ao salvar cadastro");
                    setSelected((u) =>
                      u
                        ? ({
                          ...u,
                          name: formName,
                          cpf: formCpf ?? null,
                          birthDate: formBirthDate ?? null,
                          nationality: formNationality ?? null,
                          birthCity: formBirthCity ?? null,
                        })
                        : u
                    );
                    setItems((arr) =>
                      arr.map((x) =>
                        x.id === selectedId ? { ...x, name: formName } : x
                      )
                    );
                    setToast("Cadastro atualizado");
                    setTimeout(() => setToast(null), 3000);
                    setProfileOpen(false);
                  } catch {
                    setToast("Falha ao salvar cadastro");
                    setTimeout(() => setToast(null), 3000);
                  }
                }}
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
