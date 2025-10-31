import { useEffect, useMemo, useRef, useState } from "preact/hooks";

const formatBRL = (cents: number): string =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const formatDateTimeBR = (iso: string): string =>
  new Date(iso).toLocaleString("pt-BR");

const paymentStatusPt = (s?: string | null): string => {
  const map: Record<string, string> = {
    pending_payment: "Pagamento pendente",
    paid: "Pago",
    canceled: "Cancelado",
    failed: "Falhou",
    refunded: "Reembolsado",
  };
  if (!s) return "-";
  return map[s] ?? s.replaceAll("_", " ");
};

const fulfillmentStatusPt = (s?: string | null): string => {
  const map: Record<string, string> = {
    queued: "Na fila",
    processing: "Em processamento",
    waiting_customer: "Aguardando cliente",
    qa: "Qualidade",
    delivered: "Entregue",
    completed: "Concluído",
    canceled: "Cancelado",
  };
  if (!s) return "-";
  return map[s] ?? s.replaceAll("_", " ");
};

type Counter = { status: string; total: number };
type Item = {
  id: string;
  status: string;
  fulfillmentStatus?: string | null;
  customerId?: string | null;
  amountCents: number;
  notes?: string | null;
  dueAt?: string | null;
  progress?: number | null;
  createdAt: string;
  updatedAt: string;
};

interface Props {
  initialItems: Item[];
  initialCounters: Counter[];
  initialQ?: string;
  initialStatus?: string;
  initialFulfillmentStatus?: string;
  initialPage?: number;
  initialPageSize?: number;
  initialSelectedId?: string;
  initialDetail?: {
    order: Item & { dueAt?: string | null; progress?: number | null };
    items: Array<{
      id: string;
      title: string;
      quantity: number;
      unitPriceCents: number;
      totalPriceCents: number;
      active: boolean;
      createdAt: string;
      updatedAt: string;
    }>;
    logs?: Array<{
      id: string;
      level: string;
      source: string;
      message: string;
      createdAt: string;
      meta?: Record<string, unknown> | null;
    }>;
  } | null;
}

export default function OrdersPanel(
  {
    initialItems,
    initialCounters,
    initialQ = "",
    initialStatus = "",
    initialFulfillmentStatus = "",
    initialPage = 1,
    initialPageSize = 10,
    initialSelectedId,
    initialDetail = null,
  }: Props,
) {
  // Filtros e lista
  const [q, setQ] = useState(initialQ);
  const [status, setStatus] = useState(initialStatus);
  const [fstatus, setFstatus] = useState(initialFulfillmentStatus);
  const [viewMode, setViewMode] = useState<"table" | "list">("list");
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [items, setItems] = useState<Item[]>(initialItems);
  const [listRefreshing, setListRefreshing] = useState(false);
  const [_counters] = useState<Counter[]>(initialCounters);
  const [selectedId, setSelectedId] = useState<string | undefined>(
    initialSelectedId,
  );
  type OrderDetail = Props["initialDetail"];
  const [detail, setDetail] = useState<OrderDetail>(initialDetail);
  const [detailLoading, setDetailLoading] = useState(false);
  const [userCache, setUserCache] = useState<
    Record<string, { name: string | null; email: string | null }>
  >({});

  const stats = useMemo(() => {
    const total = items.length;
    const paid = items.reduce((n, it) => n + (it.status === "paid" ? 1 : 0), 0);
    const pending = items.reduce(
      (n, it) => n + (it.status === "pending_payment" ? 1 : 0),
      0,
    );
    return { total, paid, pending };
  }, [items]);

  // totalShown removed; using items.length directly in UI

  const applyFilters = (
    next?: Partial<
      {
        q: string;
        status: string;
        fstatus: string;
        page: number;
        pageSize: number;
      }
    >,
  ) => {
    // Calcular novos filtros
    const url = new URL(globalThis.location.href);
    url.searchParams.set("section", "orders");
    const nq = next?.q ?? q;
    const ns = next?.status ?? status;
    const nf = next?.fstatus ?? fstatus;
    const np = next?.page ?? page;
    const nps = next?.pageSize ?? pageSize;
    if (nq && nq.trim()) url.searchParams.set("q", nq.trim());
    else url.searchParams.delete("q");
    if (ns && ns.trim()) url.searchParams.set("status", ns.trim());
    else url.searchParams.delete("status");
    if (nf && nf.trim()) url.searchParams.set("fulfillmentStatus", nf.trim());
    else url.searchParams.delete("fulfillmentStatus");
    url.searchParams.set("page", String(np));
    url.searchParams.set("pageSize", String(nps));
    // Atualizar URL sem recarregar a página
    try {
      globalThis.history.replaceState({}, "", url);
    } catch (_) {
      /* noop */
    }
    // Sincronizar estados locais e recarregar lista
    setQ(nq);
    setStatus(ns);
    setFstatus(nf);
    setPage(np);
    setPageSize(nps);
    void reloadOrdersList({
      q: nq,
      status: ns,
      fstatus: nf,
      page: np,
      pageSize: nps,
    });
  };
  // Reload apenas a lista (sem navegar)
  const reloadOrdersList = async (
    override?: Partial<
      {
        q: string;
        status: string;
        fstatus: string;
        page: number;
        pageSize: number;
      }
    >,
  ) => {
    try {
      setListRefreshing(true);
      const qp = new URLSearchParams();
      const oq = override?.q ?? q;
      const os = override?.status ?? status;
      const of = override?.fstatus ?? fstatus;
      const op = override?.page ?? page;
      const ops = override?.pageSize ?? pageSize;
      if (oq) qp.set("q", oq);
      if (os) qp.set("status", os);
      if (of) qp.set("fulfillmentStatus", of);
      qp.set("page", String(op));
      qp.set("pageSize", String(ops));
      const res = await fetch(`/api/admin/orders?${qp.toString()}`, {
        headers: { Accept: "application/json" },
        credentials: "include",
      });
      const data = await res.json().catch(
        () => ({} as Record<string, unknown>),
      );
      const list = Array.isArray((data as Record<string, unknown>).items)
        ? (data as { items: Item[] }).items
        : [];
      if (list.length || res.ok) {
        // Mesclar evitando regressão de execução quando o backend ainda não refletiu a última mudança
        setItems((prev) => {
          const orderSeq = [
            "queued",
            "processing",
            "waiting_customer",
            "qa",
            "delivered",
            "completed",
          ];
          const idx = (s?: string | null) => (s ? orderSeq.indexOf(s) : -1);
          const merged = list.map((it) => {
            const old = prev.find((p) => p.id === it.id);
            const incoming = (it.fulfillmentStatus ?? null) as string | null;
            const previous = (old?.fulfillmentStatus ?? null) as string | null;
            const fulfillmentStatus = idx(previous) > idx(incoming)
              ? previous
              : incoming;
            return { ...it, fulfillmentStatus } as Item;
          });
          return merged;
        });
      }
    } catch {
      /* noop */
    } finally {
      setListRefreshing(false);
    }
  };

  const refreshList = () => {
    void reloadOrdersList();
  };

  const [payLoading, setPayLoading] = useState<string | null>(null);
  const [_payError, setPayError] = useState<string>("");
  // Toast para feedback (exibido no topo, some após alguns segundos)
  const [toastMsg, setToastMsg] = useState<string>("");
  const toastTimer = useRef<number | null>(null);
  const showToast = (msg: string) => {
    try {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    } catch (_) {
      /* noop */
    }
    setToastMsg(String(msg || ""));
    const id = setTimeout(() => setToastMsg(""), 3200) as number;
    toastTimer.current = id;
  };

  // Re-render no instante exato do vencimento do SLA (dueAt),
  // para refletir o destaque visual de atraso sem depender de SSE
  const setDueAtTick = useState(0)[1];
  useEffect(() => {
    const dueAt = detail?.order?.dueAt ?? null;
    const done = detail?.order?.fulfillmentStatus === "completed";
    if (!dueAt || done) return;
    const dueMs = new Date(dueAt).getTime();
    const delta = dueMs - Date.now();
    if (delta <= 0) return;
    const id = setTimeout(
      () => setDueAtTick((n) => n + 1),
      Math.max(0, delta + 10),
    ) as unknown as number;
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail?.order?.dueAt, detail?.order?.fulfillmentStatus]);

  const updatePayment = async (
    status: "paid" | "canceled" | "failed" | "refunded",
  ) => {
    if (!selectedId) return;
    try {
      setPayError("");
      setPayLoading(status);
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(selectedId)}/payment`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            Accept: "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ status }),
        },
      );
      if (res.ok) {
        await reloadOrdersList();
        await selectOrder(selectedId);
      } else {
        const data = await res.json().catch(
          () => ({} as Record<string, unknown>),
        );
        const msg = String(
          (data as Record<string, unknown>)["error"] ??
            "Falha ao atualizar pagamento",
        );
        setPayError(msg);
        showToast(msg);
      }
    } catch {
      const msg = "Falha de rede ao atualizar pagamento";
      setPayError(msg);
      showToast(msg);
    } finally {
      setPayLoading(null);
    }
  };

  // Execução (fulfillment) tool
  const [fulfillLoading, setFulfillLoading] = useState<string | null>(null);
  const [_fulfillError, setFulfillError] = useState<string>("");

  // Ordem das etapas (exclui "canceled" por ser terminal fora do fluxo linear)
  const fulfillOrder = [
    "queued",
    "processing",
    "waiting_customer",
    "qa",
    "delivered",
    "completed",
  ] as const;
  type FulfillLinear = typeof fulfillOrder[number];

  // Mapa de transições permitidas pelo domínio (espelha regras do backend)
  const domainTransitions: Record<
    string,
    Array<FulfillLinear | "canceled">
  > = {
    null: ["queued", "processing", "canceled"],
    queued: ["processing", "canceled"],
    processing: ["queued", "waiting_customer", "canceled"],
    waiting_customer: ["queued", "processing", "qa", "canceled"],
    qa: ["queued", "processing", "waiting_customer", "delivered", "canceled"],
    delivered: ["queued", "processing", "waiting_customer", "qa", "completed"],
    completed: [],
    canceled: [],
  } as const;

  const getCurrentFulfillment = () => {
    const did = detail?.order?.id ?? undefined;
    if (selectedId && did && selectedId === did) {
      return detail?.order?.fulfillmentStatus ?? null;
    }
    const it = selectedId ? items.find((x) => x.id === selectedId) : undefined;
    return (it?.fulfillmentStatus ?? null) as string | null;
  };

  const currentFulfillment = getCurrentFulfillment();

  const indexOfFulfill = (s: string | null | undefined): number => {
    if (!s) return -1;
    return fulfillOrder.indexOf(s as FulfillLinear);
  };

  const isFulfillmentEnabled = (
    target:
      | "queued"
      | "processing"
      | "waiting_customer"
      | "qa"
      | "delivered"
      | "completed"
      | "canceled",
  ): boolean => {
    if (!selectedId) return false;
    if (fulfillLoading !== null) return false;

    const cur = currentFulfillment ?? null;
    // Estados terminais não permitem transições
    if (cur === "completed" || cur === "canceled") return false;

    const allowed = (domainTransitions[String(cur)] ?? []).includes(
      target as never,
    );
    if (!allowed) return false;

    // Cancelar é permitido conforme domínio, independente de ser "próximo passo"
    if (target === "canceled") return true;

    // Regras de UI: avançar apenas um passo; retroceder para etapas anteriores permitidas pelo domínio
    const ci = indexOfFulfill(cur);
    const ti = indexOfFulfill(target);

    if (ti < 0) return false; // segurança
    if (ci === ti) return false; // não faz nada

    // Retroceder: qualquer índice menor (desde que domínio permita)
    if (ti < ci) return true;

    // Avançar: somente próximo passo imediato
    return ti === ci + 1;
  };

  const updateFulfillment = async (
    status:
      | "queued"
      | "processing"
      | "waiting_customer"
      | "qa"
      | "delivered"
      | "completed"
      | "canceled",
  ) => {
    const sendDebugLog = async (
      phase: string,
      data: Record<string, unknown>,
    ) => {
      try {
        await fetch("/api/admin/orders/fulfillment-log", {
          method: "POST",
          headers: { "content-type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ phase, ...data }),
        });
      } catch {
        /* noop */
      }
    };
    try {
      // Debug: log initial click intent and computed state
      // Note: this runs only when the button is clickable (not disabled)
      console.log("[orders] fulfillment: click", {
        target: status,
        selectedId,
        current: getCurrentFulfillment?.() ?? null,
        enabled: isFulfillmentEnabled?.(status) ?? null,
      });
      // Mirror log to server terminal
      await sendDebugLog("click", {
        target: status,
        selectedId: selectedId ?? null,
        current: getCurrentFulfillment?.() ?? null,
        enabled: isFulfillmentEnabled?.(status) ?? null,
      });
    } catch (_) {
      /* noop */
    }
    if (!selectedId) return;
    try {
      setFulfillError("");
      setFulfillLoading(status);
      const progressFor = (
        s:
          | "queued"
          | "processing"
          | "waiting_customer"
          | "qa"
          | "delivered"
          | "completed"
          | "canceled",
      ) => ({
        queued: 0,
        processing: 20,
        waiting_customer: 40,
        qa: 60,
        delivered: 80,
        completed: 100,
        canceled: 0,
      }[s] ?? 0);
      // Debug: outgoing request
      try {
        console.log("[orders] fulfillment: request", {
          url: `/api/admin/orders/${
            encodeURIComponent(selectedId)
          }/fulfillment`,
          method: "PUT",
          body: { status },
        });
      } catch (_) {
        /* noop */
      }
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(selectedId)}/fulfillment`,
        {
          method: "PUT",
          headers: {
            "content-type": "application/json",
            Accept: "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ status }),
        },
      );
      try {
        console.log("[orders] fulfillment: response", {
          httpStatus: res.status,
          ok: res.ok,
        });
        // Mirror response summary to server terminal
        await sendDebugLog("response", {
          target: status,
          selectedId,
          httpStatus: res.status,
          ok: res.ok,
        });
      } catch (_) {
        /* noop */
      }
      if (res.ok) {
        // Atualização otimista local
        const p = progressFor(status);
        setItems((arr) =>
          arr.map((x) =>
            x.id === selectedId ? { ...x, fulfillmentStatus: status } : x
          )
        );
        setDetail((det) => {
          if (!det || det.order.id !== selectedId) return det;
          return {
            ...det,
            order: { ...det.order, fulfillmentStatus: status, progress: p },
          };
        });
        try {
          console.log("[orders] fulfillment: success (optimistic applied)", {
            newStatus: status,
            progress: p,
          });
          await sendDebugLog("success", {
            target: status,
            selectedId,
            progress: p,
          });
        } catch (_) {
          /* noop */
        }
        // E recarrega do servidor para manter consistência
        await reloadOrdersList();
        await selectOrder(selectedId);
      } else {
        const data = await res.json().catch(
          () => ({} as Record<string, unknown>),
        );
        const msg = String(
          (data as Record<string, unknown>)["error"] ??
            "Falha ao atualizar execução",
        );
        try {
          console.warn("[orders] fulfillment: error response", { msg, data });
          await sendDebugLog("error", { target: status, selectedId, msg });
        } catch (_) {
          /* noop */
        }
        setFulfillError(msg);
        showToast(msg);
      }
    } catch {
      const msg = "Falha de rede ao atualizar execução";
      setFulfillError(msg);
      showToast(msg);
    } finally {
      try {
        console.log("[orders] fulfillment: done");
      } catch (_) { /* noop */ }
      try {
        await sendDebugLog("done", { target: status, selectedId });
      } catch (_) { /* noop */ }
      setFulfillLoading(null);
    }
  };

  // Ferramentas → Exportar CSV
  const exportCsv = () => {
    const rows = [
      [
        "id",
        "status",
        "fulfillmentStatus",
        "amountCents",
        "createdAt",
        "updatedAt",
        "notes",
      ],
      ...items.map((it) => [
        it.id,
        it.status,
        it.fulfillmentStatus ?? "",
        String(it.amountCents),
        it.createdAt,
        it.updatedAt,
        it.notes ?? "",
      ]),
    ];
    const csv = rows.map((r) =>
      r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(",")
    ).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders-${Date.now()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const selectOrder = async (id: string) => {
    if (!id) return;
    setSelectedId(id);
    setDetail(null);
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
        headers: { Accept: "application/json" },
        credentials: "include",
      });
      const data = await res.json().catch(
        () => ({} as Record<string, unknown>),
      );
      if (res.ok && (data as Record<string, unknown>)["order"]) {
        const incoming = (data as {
          order: Item & { dueAt?: string | null; progress?: number | null };
        }).order;
        // Evitar regressão: preservar a etapa mais adiantada e maior progresso
        const order = (() => {
          const prev = detail?.order && detail.order.id === id
            ? detail.order
            : null;
          const orderSeq = [
            "queued",
            "processing",
            "waiting_customer",
            "qa",
            "delivered",
            "completed",
          ];
          const idx = (s?: string | null) => (s ? orderSeq.indexOf(s) : -1);
          const inFS = incoming.fulfillmentStatus ?? null;
          const prevFS = prev?.fulfillmentStatus ?? null;
          const finalFS = idx(prevFS) > idx(inFS) ? prevFS : inFS;

          const inProg = Number(incoming.progress ?? 0);
          const prevProg = Number(prev?.progress ?? 0);
          const finalProg = Math.max(
            Math.max(0, Math.min(100, inProg)),
            Math.max(0, Math.min(100, prevProg)),
          );
          return {
            ...incoming,
            fulfillmentStatus: finalFS,
            progress: finalProg,
          };
        })();
        const detItems = (data as {
          items?: Array<
            {
              id: string;
              title: string;
              quantity: number;
              unitPriceCents: number;
              totalPriceCents: number;
              active: boolean;
              createdAt: string;
              updatedAt: string;
            }
          >;
        }).items ?? [];
        const logs = (data as {
          logs?: Array<
            {
              id: string;
              level: string;
              source: string;
              message: string;
              createdAt: string;
            }
          >;
        }).logs ?? [];
        setDetail({ order, items: detItems, logs });
      }
    } catch {
      /* noop */
    } finally {
      setDetailLoading(false);
    }
  };

  // Ferramentas → Adicionar novo pedido (modal)
  const [addOpen, setAddOpen] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [userQuery, setUserQuery] = useState("");
  const [userResults, setUserResults] = useState<
    Array<{ id: string; name: string | null; email: string | null }>
  >([]);
  const [selectedUser, setSelectedUser] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [addError, setAddError] = useState<string>("");

  // Editar pedido
  const [editOpen, setEditOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editNotes, setEditNotes] = useState<string>("");
  type EditBase = { id: string; quantity: number; unitPriceCents: number };
  const editInitRef = useRef<EditBase[]>([]);
  const [editItems, setEditItems] = useState<
    Array<
      { id: string; title: string; quantity: number; unitPriceCents: number }
    >
  >([]);
  const [editNewProducts, setEditNewProducts] = useState<
    Array<
      { productId: string; title: string; priceCents: number; quantity: number }
    >
  >([]);
  const initEditFromDetail = () => {
    if (!detail) return;
    setEditNotes(detail.order.notes ?? "");
    const items = (detail.items ?? []).map((it) => ({
      id: String(it.id),
      title: String(it.title ?? ""),
      quantity: Number(it.quantity ?? 1),
      unitPriceCents: Number(it.unitPriceCents ?? 0),
    }));
    editInitRef.current = items.map((i) => ({
      id: i.id,
      quantity: i.quantity,
      unitPriceCents: i.unitPriceCents,
    }));
    setEditItems(items);
    setEditNewProducts([]);
  };
  useEffect(() => {
    if (editOpen && detail && selectedId && detail.order.id === selectedId) {
      initEditFromDetail();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editOpen, detail?.order?.id]);

  const addNewProductToEdit = (
    p: { id: string; title: string; priceCents: number },
  ) => {
    setEditNewProducts((arr) => {
      const idx = arr.findIndex((x) => x.productId === p.id);
      if (idx >= 0) {
        const next = [...arr];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...arr, {
        productId: p.id,
        title: p.title,
        priceCents: p.priceCents,
        quantity: 1,
      }];
    });
  };
  const updateEditItemQty = (id: string, qty: number) => {
    setEditItems((arr) =>
      arr.map((x) =>
        x.id === id ? { ...x, quantity: Math.max(0, Math.floor(qty)) } : x
      )
    );
  };
  const removeEditItem = (id: string) => {
    setEditItems((arr) => arr.filter((x) => x.id !== id));
  };
  const updateEditNewQty = (pid: string, qty: number) => {
    setEditNewProducts((arr) =>
      arr.map((x) =>
        x.productId === pid
          ? { ...x, quantity: Math.max(1, Math.floor(qty)) }
          : x
      )
    );
  };
  const removeEditNew = (pid: string) => {
    setEditNewProducts((arr) => arr.filter((x) => x.productId !== pid));
  };

  const saveEdit = async () => {
    if (!selectedId) return;
    try {
      setEditSaving(true);
      // compute diffs
      const initMap = new Map<string, EditBase>(
        editInitRef.current.map((i: EditBase) => [i.id, i] as const),
      );
      const currentIds = new Set(editItems.map((i) => i.id));
      const itemsRemove: string[] = [];
      const itemsUpdate: Array<
        { id: string; quantity?: number; unitPriceCents?: number }
      > = [];
      for (const init of editInitRef.current) {
        if (!currentIds.has(init.id)) itemsRemove.push(init.id);
      }
      for (const it of editItems) {
        const base = initMap.get(it.id);
        if (!base) continue;
        // Se quantidade 0, tratar como remoção
        if (it.quantity === 0) {
          if (!itemsRemove.includes(it.id)) itemsRemove.push(it.id);
          continue;
        }
        if (
          base.quantity !== it.quantity ||
          base.unitPriceCents !== it.unitPriceCents
        ) {
          itemsUpdate.push({
            id: it.id,
            quantity: it.quantity,
            unitPriceCents: it.unitPriceCents,
          });
        }
      }
      const itemsAdd = editNewProducts.map((p) => ({
        productId: p.productId,
        title: p.title,
        quantity: p.quantity,
        unitPriceCents: p.priceCents,
      }));
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(selectedId)}`,
        {
          method: "PATCH",
          headers: {
            "content-type": "application/json",
            Accept: "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            notes: editNotes,
            itemsAdd,
            itemsUpdate,
            itemsRemove,
          }),
        },
      );
      if (res.ok) {
        setEditOpen(false);
        await selectOrder(selectedId);
        await reloadOrdersList();
      }
    } catch {
      /* noop */
    } finally {
      setEditSaving(false);
    }
  };

  // Linha do tempo — mapeamento semântico
  type LogEntry = {
    id: string;
    level: string;
    source: string;
    message: string;
    createdAt: string;
    meta?: Record<string, unknown> | null;
  };
  type TimelineEvent = {
    label: string;
    detail?: string;
    icon: string; // fa-solid classes
    tone: string; // color classes
  };

  const mapLogToEvent = (log: LogEntry): TimelineEvent => {
    const level = (log.level || "info").toLowerCase();
    const meta = (log.meta ?? {}) as Record<string, unknown>;

    const from =
      (meta["from"] ?? meta["statusFrom"] ?? meta["fulfillmentFrom"]) as
        | string
        | undefined;
    const to = (meta["to"] ?? meta["statusTo"] ?? meta["fulfillmentTo"]) as
      | string
      | undefined;
    const paymentFrom = meta["paymentFrom"] as string | undefined;
    const paymentTo = meta["paymentTo"] as string | undefined;
    const fulfillFrom = meta["fulfillmentFrom"] as string | undefined;
    const fulfillTo = meta["fulfillmentTo"] as string | undefined;
    const dueAt = meta["dueAt"] as string | undefined;
    const dueAtFrom = meta["dueAtFrom"] as string | undefined;
    const dueAtTo = meta["dueAtTo"] as string | undefined;
    const action = meta["action"] as string | undefined;

    let label = log.message?.trim() || "Evento";
    let detail: string | undefined = undefined;

    // Pagamento alterado
    if (paymentFrom || paymentTo || meta["paymentStatus"]) {
      const pf = paymentFrom ?? from ?? "";
      const pt = paymentTo ?? to ??
        (meta["paymentStatus"] as string | undefined) ?? "";
      label = "Pagamento";
      detail = `${pf || "—"} → ${pt || "—"}`;
    }

    // Execução alterada
    if (fulfillFrom || fulfillTo || meta["fulfillmentStatus"]) {
      const ff = fulfillFrom ?? from ?? "";
      const ft = fulfillTo ?? to ??
        (meta["fulfillmentStatus"] as string | undefined) ?? "";
      label = "Execução";
      detail = `${ff || "—"} → ${ft || "—"}`;
    }

    // SLA definido/ajustado
    if (dueAt || dueAtFrom || dueAtTo) {
      const fromStr = dueAtFrom
        ? formatDateTimeBR(String(dueAtFrom))
        : undefined;
      const toStr = dueAtTo
        ? formatDateTimeBR(String(dueAtTo))
        : (dueAt ? formatDateTimeBR(String(dueAt)) : undefined);
      label = fromStr ? "SLA ajustado" : "SLA definido";
      detail = fromStr ? `${fromStr} → ${toStr}` : `${toStr ?? "—"}`;
    }

    // Ações específicas
    if (action === "paused") {
      label = "Execução pausada";
    }
    if (action === "resumed") {
      label = "Execução retomada";
    }

    // Icones/cores por nível
    let icon = "fa-circle-info";
    let tone = "text-base-content/60";
    if (level === "error") {
      icon = "fa-circle-xmark";
      tone = "text-error";
    } else if (level === "warn" || level === "warning") {
      icon = "fa-triangle-exclamation";
      tone = "text-warning";
    } else {
      const msg = `${label} ${detail ?? ""}`.toLowerCase();
      if (
        msg.includes("pago") || msg.includes("completed") ||
        msg.includes("entregue")
      ) {
        icon = "fa-circle-check";
        tone = "text-success";
      }
    }

    return { label, detail, icon, tone } as const;
  };

  // Produtos para compor o pedido
  const [productQuery, setProductQuery] = useState("");
  const [productResults, setProductResults] = useState<
    Array<{ id: string; title: string; priceCents: number }>
  >([]);
  const [selectedProducts, setSelectedProducts] = useState<
    Array<{ id: string; title: string; priceCents: number; quantity: number }>
  >([]);
  const selectedTotalCents = useMemo(
    () =>
      selectedProducts.reduce((acc, p) => acc + p.priceCents * p.quantity, 0),
    [selectedProducts],
  );

  const searchUsers = async () => {
    try {
      setAddError("");
      const qp = new URLSearchParams();
      if (userQuery.trim()) qp.set("q", userQuery.trim());
      qp.set("limit", "20");
      const res = await fetch(`/api/admin/users?${qp.toString()}`, {
        headers: { Accept: "application/json" },
      });
      const list = await res.json().catch(() => [] as unknown);
      if (Array.isArray(list)) {
        const mapped = list.map((u) => ({
          id: String(u?.id ?? ""),
          name: (u?.name ?? null) as string | null,
          email: (u?.email ?? null) as string | null,
        })).filter((u) => u.id);
        setUserResults(mapped);
        if (mapped.length && !selectedUser) setSelectedUser(mapped[0].id);
      }
    } catch {
      setUserResults([]);
    }
  };

  const searchProducts = async () => {
    try {
      const qp = new URLSearchParams();
      if (productQuery.trim()) qp.set("q", productQuery.trim());
      const res = await fetch(`/api/admin/orders/products?${qp.toString()}`, {
        headers: { Accept: "application/json" },
      });
      const data = await res.json().catch(() => ({}));
      const items = Array.isArray(data?.items)
        ? (data.items as Array<
          { id: string; title: string; priceCents: number }
        >)
        : [];
      setProductResults(items);
    } catch {
      setProductResults([]);
    }
  };

  const addProduct = (p: { id: string; title: string; priceCents: number }) => {
    setSelectedProducts((arr) => {
      const idx = arr.findIndex((x) => x.id === p.id);
      if (idx >= 0) {
        const next = [...arr];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...arr, {
        id: p.id,
        title: p.title,
        priceCents: p.priceCents,
        quantity: 1,
      }];
    });
  };

  const updateQuantity = (id: string, qty: number) => {
    setSelectedProducts((arr) =>
      arr.map((x) =>
        x.id === id ? { ...x, quantity: Math.max(1, Math.floor(qty)) } : x
      )
    );
  };

  const removeProduct = (id: string) => {
    setSelectedProducts((arr) => arr.filter((x) => x.id !== id));
  };

  const createOrder = async () => {
    try {
      setAddError("");
      if (!selectedUser) {
        setAddError("Selecione um usuário");
        return;
      }
      if (selectedProducts.length === 0) {
        setAddError("Adicione pelo menos 1 produto");
        return;
      }
      setAddLoading(true);
      const items = selectedProducts.map((p) => ({
        productId: p.id,
        title: p.title,
        quantity: p.quantity,
        unitPriceCents: p.priceCents,
      }));
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          customerId: selectedUser,
          items,
          notes: notes.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAddError(String(data?.error ?? "Falha ao criar pedido"));
        return;
      }
      setAddOpen(false);
      // Recarregar mantendo filtros
      applyFilters();
    } catch {
      setAddError("Falha inesperada");
    } finally {
      setAddLoading(false);
    }
  };

  // Realtime updates via SSE: refresh list on order.updated
  useEffect(() => {
    try {
      const es = new EventSource("/api/admin/orders/stream");
      es.onmessage = (ev) => {
        try {
          const payload = JSON.parse(ev.data) as {
            type?: string;
            data?: Record<string, unknown>;
          };
          const t = String(payload?.type ?? "");
          if (!t.startsWith("order.")) return;

          // order.updated → recarrega lista; se for do selecionado, recarrega detalhe
          if (t === "order.updated") {
            void reloadOrdersList();
            const id = String(payload?.data?.id ?? "");
            if (selectedId && id && id === selectedId) {
              void selectOrder(selectedId);
            }
            return;
          }

          // order.timeline → apenas se corresponder ao selecionado
          if (t === "order.timeline") {
            const orderId = String(payload?.data?.orderId ?? "");
            if (selectedId && orderId && orderId === selectedId) {
              void selectOrder(selectedId);
            }
          }
        } catch { /* noop */ }
      };
      return () => es.close();
    } catch {
      // noop
    }
  }, [selectedId]);

  // Se a lista inicial vier sem customerId, buscar versão enriquecida
  useEffect(() => {
    (async () => {
      try {
        if ((items?.length ?? 0) === 0) return; // já há fallback para vazio
        if (!items.some((it) => !it.customerId)) return;
        setListRefreshing(true);
        const qp = new URLSearchParams();
        if (q) qp.set("q", q);
        if (status) qp.set("status", status);
        if (fstatus) qp.set("fulfillmentStatus", fstatus);
        qp.set("page", String(page));
        qp.set("pageSize", String(pageSize));
        const res = await fetch(`/api/admin/orders?${qp.toString()}`, {
          headers: { Accept: "application/json" },
          credentials: "include",
        });
        const data = await res.json().catch(
          () => ({} as Record<string, unknown>),
        );
        const list = Array.isArray((data as Record<string, unknown>).items)
          ? (data as { items: Item[] }).items
          : [];
        if (list.length) setItems(list);
      } catch {
        /* noop */
      } finally {
        setListRefreshing(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Buscar nome/email dos clientes visíveis e preencher cache
  useEffect(() => {
    const need = Array.from(
      new Set(
        items
          .map((it) => it.customerId ?? null)
          .filter((id): id is string =>
            Boolean(id) && !((id as string) in userCache)
          ),
      ),
    );
    if (need.length === 0) return;
    (async () => {
      try {
        const chunk = need.slice(0, 20);
        const results = await Promise.all(
          chunk.map(async (id) => {
            try {
              const r = await fetch(
                `/api/admin/user?id=${encodeURIComponent(id)}`,
                {
                  headers: { Accept: "application/json" },
                  credentials: "include",
                },
              );
              const d = await r.json().catch(
                () => ({} as Record<string, unknown>),
              );
              const nv = (d as Record<string, unknown>)["name"];
              const ev = (d as Record<string, unknown>)["email"];
              const name = typeof nv === "string" ? nv : null;
              const email = typeof ev === "string" ? ev : null;
              return [id, { name, email }] as const;
            } catch {
              return [id, { name: null, email: null }] as const;
            }
          }),
        );
        setUserCache((prev) => {
          const next = { ...prev };
          for (const [id, info] of results) next[id] = info;
          return next;
        });
      } catch { /* noop */ }
    })();
  }, [items, userCache, q, status, fstatus, page, pageSize]);

  // Fallback: carregar lista quando inicial vier vazia
  useEffect(() => {
    if ((items?.length ?? 0) > 0) return;
    (async () => {
      try {
        setListRefreshing(true);
        const qp = new URLSearchParams();
        if (q) qp.set("q", q);
        if (status) qp.set("status", status);
        if (fstatus) qp.set("fulfillmentStatus", fstatus);
        qp.set("page", String(page));
        qp.set("pageSize", String(pageSize));
        const res = await fetch(`/api/admin/orders?${qp.toString()}`, {
          headers: { Accept: "application/json" },
          credentials: "include",
        });
        const data = await res.json().catch(
          () => ({} as Record<string, unknown>),
        );
        const list = Array.isArray((data as Record<string, unknown>).items)
          ? (data as { items: Item[] }).items
          : [];
        if (list.length) setItems(list);
      } catch {
        // noop
      } finally {
        setListRefreshing(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div class="relative">
      <div class="flex h-full w-full">
        <aside class="hidden md:flex md:w-64 shrink-0 h-full flex-col border-r border-base-200">
          <div class="px-3 pb-3">
            <div class="text-sm font-semibold text-base-content/70">
              Estatísticas
            </div>
            <div class="mt-2 grid grid-cols-2 gap-2 text-xs">
              <div class="rounded-lg border border-base-200 p-2">
                <div class="text-base-content/60">Total</div>
                <div class="text-base-content font-semibold">{stats.total}</div>
              </div>
              <div class="rounded-lg border border-base-200 p-2">
                <div class="text-base-content/60">Pagos</div>
                <div class="text-base-content font-semibold">{stats.paid}</div>
              </div>
              <div class="col-span-2 rounded-lg border border-base-200 p-2">
                <div class="text-base-content/60">Pendentes</div>
                <div class="text-base-content font-semibold">
                  {stats.pending}
                </div>
              </div>
            </div>
          </div>
          <div class="px-3 pb-2 mt-4 md:mt-6">
            <div class="text-sm font-semibold text-base-content/70">
              Filtros
            </div>
            <div class="mt-2 flex flex-col gap-2 text-sm">
              <input
                type="text"
                class="w-full rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm"
                placeholder="Buscar por ID ou notas"
                value={q}
                onInput={(e) =>
                  setQ((e.currentTarget as HTMLInputElement).value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") applyFilters({ q });
                }}
              />
              <select
                class="rounded-md border border-base-300 bg-base-100 px-2 py-2"
                value={status}
                onChange={(e) =>
                  setStatus((e.currentTarget as HTMLSelectElement).value)}
              >
                <option value="">Status (pagamento)</option>
                <option value="pending_payment">Pagamento pendente</option>
                <option value="paid">Pago</option>
                <option value="canceled">Cancelado</option>
                <option value="failed">Falhou</option>
                <option value="refunded">Reembolsado</option>
              </select>
              <select
                class="rounded-md border border-base-300 bg-base-100 px-2 py-2"
                value={fstatus}
                onChange={(e) =>
                  setFstatus((e.currentTarget as HTMLSelectElement).value)}
              >
                <option value="">Execução</option>
                <option value="queued">Na fila</option>
                <option value="processing">Em processamento</option>
                <option value="waiting_customer">Aguardando cliente</option>
                <option value="qa">Qualidade</option>
                <option value="delivered">Entregue</option>
                <option value="completed">Concluído</option>
                <option value="canceled">Cancelado</option>
              </select>
              <div class="flex gap-2">
                <button
                  type="button"
                  class="rounded-md border border-base-300 px-2 py-1 text-sm hover:bg-base-200"
                  onClick={() => applyFilters({ q, status, fstatus, page: 1 })}
                >
                  Aplicar
                </button>
                <button
                  type="button"
                  class="rounded-md border border-base-300 px-2 py-1 text-sm hover:bg-base-200"
                  onClick={() => {
                    setQ("");
                    setStatus("");
                    setFstatus("");
                    applyFilters({ q: "", status: "", fstatus: "", page: 1 });
                  }}
                >
                  Limpar
                </button>
              </div>
            </div>
          </div>
          {/* Ferramentas */}
          <div class="px-3 pb-3 mt-4 md:mt-6">
            <div class="text-sm font-semibold text-base-content/70">
              Ferramentas
            </div>
            <div class="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
                onClick={exportCsv}
              >
                Exportar CSV
              </button>
              <button
                type="button"
                class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
                onClick={() => setAddOpen(true)}
              >
                Adicionar
              </button>
              <button
                type="button"
                class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
                disabled={!selectedId}
                onClick={() => {
                  if (!selectedId) return;
                  if (!detail || detail.order.id !== selectedId) {
                    void selectOrder(selectedId);
                  }
                  setEditOpen(true);
                }}
              >
                Editar
              </button>
              {/* Botão Tabela (acima de Pagamento) */}
              <button
                type="button"
                class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
                onClick={() =>
                  setViewMode((m) => (m === "table" ? "list" : "table"))}
                title="Alternar entre Tabela/Lista"
              >
                {viewMode === "table" ? "Lista" : "Tabela"}
              </button>

              {/* Pagamento e Execução em linhas próprias */}
            </div>
            <div class="mt-3 flex flex-col gap-3 text-xs">
              {/* Pagamento (label acima, botões abaixo) */}
              <div class="inline-flex flex-col items-start gap-1">
                <span class="text-base-content/60 leading-none">Pagamento</span>
                <div class="flex flex-wrap items-center gap-1 pt-1">
                  <button
                    type="button"
                    class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
                    disabled={!selectedId || payLoading !== null}
                    onClick={() => void updatePayment("paid")}
                    title="Marcar como Pago"
                  >
                    {payLoading === "paid"
                      ? (
                        <span
                          class="fa-solid fa-spinner fa-spin"
                          aria-hidden="true"
                        />
                      )
                      : (
                        <span
                          class="fa-solid fa-circle-check"
                          aria-hidden="true"
                        />
                      )}
                  </button>
                  <button
                    type="button"
                    class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
                    disabled={!selectedId || payLoading !== null}
                    onClick={() => void updatePayment("canceled")}
                    title="Cancelar pagamento"
                  >
                    {payLoading === "canceled"
                      ? (
                        <span
                          class="fa-solid fa-spinner fa-spin"
                          aria-hidden="true"
                        />
                      )
                      : <span class="fa-solid fa-ban" aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
                    disabled={!selectedId || payLoading !== null}
                    onClick={() => void updatePayment("failed")}
                    title="Marcar como Falhou"
                  >
                    {payLoading === "failed"
                      ? (
                        <span
                          class="fa-solid fa-spinner fa-spin"
                          aria-hidden="true"
                        />
                      )
                      : <span class="fa-solid fa-xmark" aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
                    disabled={!selectedId || payLoading !== null}
                    onClick={() => void updatePayment("refunded")}
                    title="Marcar como Reembolsado"
                  >
                    {payLoading === "refunded"
                      ? (
                        <span
                          class="fa-solid fa-spinner fa-spin"
                          aria-hidden="true"
                        />
                      )
                      : (
                        <span
                          class="fa-solid fa-rotate-left"
                          aria-hidden="true"
                        />
                      )}
                  </button>
                </div>
              </div>

              {/* Execução (label acima, botões abaixo) */}
              <div class="inline-flex flex-col items-start gap-1">
                <span class="text-base-content/60 leading-none">Execução</span>
                <div class="flex flex-wrap items-center gap-1 pt-1">
                  {/* queued */}
                  <button
                    type="button"
                    class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
                    disabled={!isFulfillmentEnabled("queued")}
                    onClick={() => void updateFulfillment("queued")}
                    title="Mover para fila"
                  >
                    {fulfillLoading === "queued"
                      ? (
                        <span
                          class="fa-solid fa-spinner fa-spin"
                          aria-hidden="true"
                        />
                      )
                      : (
                        <span
                          class="fa-solid fa-list-check"
                          aria-hidden="true"
                        />
                      )}
                  </button>
                  {/* processing */}
                  <button
                    type="button"
                    class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
                    disabled={!isFulfillmentEnabled("processing")}
                    onClick={() => void updateFulfillment("processing")}
                    title="Iniciar processamento"
                  >
                    {fulfillLoading === "processing"
                      ? (
                        <span
                          class="fa-solid fa-spinner fa-spin"
                          aria-hidden="true"
                        />
                      )
                      : <span class="fa-solid fa-gear" aria-hidden="true" />}
                  </button>
                  {/* waiting_customer */}
                  <button
                    type="button"
                    class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
                    disabled={!isFulfillmentEnabled("waiting_customer")}
                    onClick={() => void updateFulfillment("waiting_customer")}
                    title="Aguardar cliente"
                  >
                    {fulfillLoading === "waiting_customer"
                      ? (
                        <span
                          class="fa-solid fa-spinner fa-spin"
                          aria-hidden="true"
                        />
                      )
                      : (
                        <span
                          class="fa-solid fa-user-clock"
                          aria-hidden="true"
                        />
                      )}
                  </button>
                  {/* qa */}
                  <button
                    type="button"
                    class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
                    disabled={!isFulfillmentEnabled("qa")}
                    onClick={() => void updateFulfillment("qa")}
                    title="Qualidade"
                  >
                    {fulfillLoading === "qa"
                      ? (
                        <span
                          class="fa-solid fa-spinner fa-spin"
                          aria-hidden="true"
                        />
                      )
                      : (
                        <span
                          class="fa-solid fa-magnifying-glass"
                          aria-hidden="true"
                        />
                      )}
                  </button>
                  {/* delivered */}
                  <button
                    type="button"
                    class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
                    disabled={!isFulfillmentEnabled("delivered")}
                    onClick={() => void updateFulfillment("delivered")}
                    title="Marcar como entregue"
                  >
                    {fulfillLoading === "delivered"
                      ? (
                        <span
                          class="fa-solid fa-spinner fa-spin"
                          aria-hidden="true"
                        />
                      )
                      : <span class="fa-solid fa-truck" aria-hidden="true" />}
                  </button>
                  {/* completed */}
                  <button
                    type="button"
                    class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
                    disabled={!isFulfillmentEnabled("completed")}
                    onClick={() => void updateFulfillment("completed")}
                    title="Concluir execução"
                  >
                    {fulfillLoading === "completed"
                      ? (
                        <span
                          class="fa-solid fa-spinner fa-spin"
                          aria-hidden="true"
                        />
                      )
                      : (
                        <span
                          class="fa-solid fa-flag-checkered"
                          aria-hidden="true"
                        />
                      )}
                  </button>
                  {/* canceled */}
                  <button
                    type="button"
                    class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 disabled:opacity-50"
                    disabled={!isFulfillmentEnabled("canceled")}
                    onClick={() => void updateFulfillment("canceled")}
                    title="Cancelar execução"
                  >
                    {fulfillLoading === "canceled"
                      ? (
                        <span
                          class="fa-solid fa-spinner fa-spin"
                          aria-hidden="true"
                        />
                      )
                      : <span class="fa-solid fa-ban" aria-hidden="true" />}
                  </button>
                </div>
              </div>
            </div>
            {/* erros via toast; botão Tabela movido para cima de Pagamento */}
          </div>
        </aside>

        <main class="flex-1 min-w-0 p-4 h-full min-h-0">
          <div class="grid grid-cols-12 gap-4 h-full min-h-0 w-full">
            <aside class="col-span-12 md:col-span-5 min-w-0 md:min-w-[520px] min-h-0 h-full flex flex-col border-r border-base-200">
              {viewMode === "table" && (
                <div class="flex h-full min-h-0 flex-col">
                  <div class="flex items-center justify-between border-b border-base-200 bg-base-100 p-2">
                    <div class="text-sm font-semibold text-base-content/70">
                      Pedidos
                    </div>
                    <div class="flex items-center gap-2">
                      <select
                        class="rounded-md border border-base-300 bg-base-100 px-2 py-2 text-sm"
                        value={String(pageSize)}
                        onChange={(e) => {
                          const v = Number(
                            (e.currentTarget as HTMLSelectElement).value,
                          );
                          setPageSize(v);
                          applyFilters({ pageSize: v, page: 1 });
                        }}
                      >
                        {[10, 20, 50, 100].map((n) => (
                          <option value={n}>{n}/página</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        class="h-8 w-8 rounded-lg text-base-content/70 hover:bg-base-200"
                        title="Recarregar"
                        onClick={() => refreshList()}
                      >
                        <span
                          class={`fa-solid fa-rotate-right ${
                            listRefreshing ? "fa-spin" : ""
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                  <div class="flex-1 min-h-0 overflow-auto px-0 pt-0 pb-3">
                    <div class="overflow-auto">
                      <table class="table w-full text-sm">
                        <thead class="text-left sticky top-0 z-10 bg-base-200 border-b border-base-200">
                          <tr>
                            <th class="px-4 py-2">Cliente</th>
                            <th class="px-4 py-2">Status</th>
                            <th class="px-4 py-2 w-full">Criado</th>
                            <th class="px-4 py-2 text-right">Valor</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.length === 0 && (
                            <tr>
                              <td
                                colSpan={4}
                                class="px-3 py-4 text-center text-base-content/60"
                              >
                                Nenhum pedido encontrado
                              </td>
                            </tr>
                          )}
                          {items.map((it) => (
                            <tr
                              class={`border-t border-base-200 cursor-pointer`}
                              onClick={() => void selectOrder(it.id)}
                            >
                              <td class="px-4 py-2">
                                {(() => {
                                  const cid = it.customerId ?? "";
                                  const u = cid ? userCache[cid] : undefined;
                                  const name = u?.name ?? null;
                                  const email = u?.email ?? null;
                                  return name ?? email ??
                                    (cid ? `Cliente ${cid}` : "Cliente —");
                                })()}
                              </td>
                              <td class="px-4 py-2 whitespace-nowrap">
                                <div>
                                  {paymentStatusPt(it.status)}
                                  {it.fulfillmentStatus
                                    ? ` · ${
                                      fulfillmentStatusPt(it.fulfillmentStatus)
                                    }`
                                    : ""}
                                </div>
                                {(() => {
                                  const dueAt = it.dueAt ?? null;
                                  const done =
                                    it.fulfillmentStatus === "completed";
                                  if (!dueAt || done) return null;
                                  const overdue =
                                    new Date(dueAt).getTime() < Date.now();
                                  const cls = `badge ${
                                    overdue ? "badge-error" : "badge-success"
                                  }`;
                                  const label = overdue
                                    ? "Atrasado"
                                    : "Dentro do prazo";
                                  return (
                                    <div class="mt-1">
                                      <span class={cls}>{label}</span>
                                    </div>
                                  );
                                })()}
                              </td>
                              <td class="px-4 py-2 whitespace-nowrap w-full">
                                {formatDateTimeBR(it.createdAt)}
                              </td>
                              <td class="px-4 py-2 text-right whitespace-nowrap">
                                {formatBRL(it.amountCents)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div class="flex items-center justify-end border-t border-base-200 bg-base-100 p-3 text-xs">
                    <div class="text-base-content/70">
                      Pedidos encontrados {items.length}
                    </div>
                  </div>
                </div>
              )}

              {viewMode === "list" && (
                <div class="flex h-full min-h-0 flex-col">
                  <div class="sticky top-0 z-10 flex items-center justify-between border-b border-base-200 bg-base-100 p-2">
                    <div class="text-sm font-semibold text-base-content/70">
                      Pedidos
                    </div>
                    <button
                      type="button"
                      class="h-8 w-8 rounded-lg text-base-content/70 hover:bg-base-200"
                      title="Recarregar"
                      onClick={() => refreshList()}
                    >
                      <span
                        class={`fa-solid fa-rotate-right ${
                          listRefreshing ? "fa-spin" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                  <div class="flex-1 min-h-0 overflow-auto p-3">
                    {items.length === 0 && (
                      <div class="px-2 py-2 text-sm">Nenhum pedido</div>
                    )}
                    <ul class="space-y-2">
                      {items.map((it) => (
                        <li>
                          <button
                            type="button"
                            class={`w-full rounded-lg border px-3 py-2 text-left hover:bg-base-200 ${
                              selectedId === it.id
                                ? "border-base-300 bg-base-200/60"
                                : "border-base-200 bg-base-100"
                            }`}
                            onClick={() => void selectOrder(it.id)}
                          >
                            <div class="flex items-start justify-between gap-3">
                              <div class="min-w-0">
                                {(() => {
                                  const cid = it.customerId ?? "";
                                  const u = cid ? userCache[cid] : undefined;
                                  const name = u?.name ?? null;
                                  const email = u?.email ?? null;
                                  const primary = name ?? email ??
                                    (cid ? `Cliente ${cid}` : "Cliente —");
                                  return (
                                    <>
                                      <div class="line-clamp-1 text-[15px] font-medium">
                                        {primary}
                                      </div>
                                      {name && email && (
                                        <div class="line-clamp-1 text-xs text-base-content/70">
                                          {email}
                                        </div>
                                      )}
                                    </>
                                  );
                                })()}
                                <div class="mt-0.5 font-mono text-[11px] text-base-content/50">
                                  ID: {it.id}
                                </div>
                                {(() => {
                                  // Badge SLA embaixo dos outros textos
                                  const dueAt = it.dueAt ?? null;
                                  const done =
                                    it.fulfillmentStatus === "completed";
                                  if (!dueAt || done) return null;
                                  const overdue =
                                    new Date(dueAt).getTime() < Date.now();
                                  const cls = `badge ${
                                    overdue ? "badge-error" : "badge-success"
                                  }`;
                                  const label = overdue
                                    ? "Atrasado"
                                    : "Dentro do prazo";
                                  return (
                                    <div class="mt-1">
                                      <span class={cls}>{label}</span>
                                    </div>
                                  );
                                })()}
                              </div>
                              <div class="ml-2 text-right">
                                <div class="whitespace-nowrap text-xs text-base-content/60">
                                  {formatDateTimeBR(it.createdAt)}
                                </div>
                                <div class="mt-1 whitespace-nowrap text-xs text-base-content/60">
                                  {paymentStatusPt(it.status)}
                                  {it.fulfillmentStatus
                                    ? ` · ${
                                      fulfillmentStatusPt(it.fulfillmentStatus)
                                    }`
                                    : ""}
                                </div>
                                <div class="mt-2 whitespace-nowrap text-xs font-medium text-base-content">
                                  {formatBRL(it.amountCents)}
                                </div>
                              </div>
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div class="flex items-center justify-end border-t border-base-200 bg-base-100 p-3 text-xs">
                    <div class="text-base-content/70">
                      Pedidos encontrados {items.length}
                    </div>
                  </div>
                </div>
              )}
            </aside>
            <section class="col-span-12 md:col-span-7 flex min-w-0 min-h-0 flex-col">
              {!detail && (
                <div class="flex-1 min-h-0 px-4 py-3">
                  <div class="mx-auto max-w-3xl h-full flex">
                    {detailLoading
                      ? (
                        <div class="m-auto">
                          <span
                            class="fa-solid fa-spinner fa-spin text-xl text-base-content/60"
                            aria-hidden="true"
                          />
                        </div>
                      )
                      : (
                        <div class="m-auto text-base-content/60">
                          Selecione um pedido
                        </div>
                      )}
                  </div>
                </div>
              )}
              {detail && (
                <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
                  <section class="rounded-xl border border-base-200 bg-base-100 p-4 lg:col-span-1">
                    <div class="text-sm font-semibold text-base-content/70 mb-2">
                      Detalhes do Pedido
                    </div>
                    <div class="text-xs text-base-content/70">ID</div>
                    <div class="font-mono text-xs">{detail.order.id}</div>
                    <div class="mt-2 text-xs text-base-content/70">
                      Pagamento
                    </div>
                    <div>{paymentStatusPt(detail.order.status)}</div>
                    <div class="mt-2 text-xs text-base-content/70">
                      Execução
                    </div>
                    <div>
                      {fulfillmentStatusPt(detail.order.fulfillmentStatus)}
                    </div>
                    <div class="mt-2 text-xs text-base-content/70">
                      SLA (entrega)
                    </div>
                    <div
                      class={`${
                        detail.order.dueAt &&
                          new Date(detail.order.dueAt).getTime() < Date.now() &&
                          detail.order.fulfillmentStatus !== "completed"
                          ? "text-red-600"
                          : ""
                      }`}
                    >
                      {detail.order.dueAt
                        ? formatDateTimeBR(detail.order.dueAt)
                        : "-"}
                    </div>
                    <div class="mt-1">
                      {(() => {
                        const dueAt = detail.order.dueAt ?? null;
                        const done =
                          detail.order.fulfillmentStatus === "completed";
                        if (!dueAt || done) return null;
                        const overdue = new Date(dueAt).getTime() < Date.now();
                        const cls = overdue
                          ? "badge badge-error"
                          : "badge badge-success";
                        const label = overdue ? "Atrasado" : "Dentro do prazo";
                        return <span class={cls}>{label}</span>;
                      })()}
                    </div>
                    <div class="mt-2 text-xs text-base-content/70">
                      Progresso
                    </div>
                    <div class="w-full h-2 bg-base-200 rounded">
                      <div
                        class="h-2 rounded"
                        style={{
                          width: `${
                            Math.max(
                              0,
                              Math.min(100, detail.order.progress ?? 0),
                            )
                          }%`,
                          backgroundColor: "#FFDA1F",
                        }}
                      />
                    </div>
                    <div class="mt-2 text-xs text-base-content/70">Valor</div>
                    <div>{formatBRL(detail.order.amountCents)}</div>
                    <div class="mt-2 text-xs text-base-content/70">Criado</div>
                    <div>{formatDateTimeBR(detail.order.createdAt)}</div>
                    <div class="mt-2 text-xs text-base-content/70">
                      Atualizado
                    </div>
                    <div>{formatDateTimeBR(detail.order.updatedAt)}</div>
                    {detail.order.notes && (
                      <>
                        <div class="mt-2 text-xs text-base-content/70">
                          Notas
                        </div>
                        <div class="whitespace-pre-wrap text-sm">
                          {detail.order.notes}
                        </div>
                      </>
                    )}
                  </section>
                  <section class="rounded-xl border border-base-200 bg-base-100 p-0 lg:col-span-2 flex min-h-0 flex-col">
                    <div class="px-4 pt-4 pb-2 text-sm font-semibold text-base-content/70">
                      Itens do Pedido
                    </div>
                    <div class="flex-1 min-h-0 overflow-auto">
                      <table class="w-full text-sm">
                        <thead class="bg-base-200 text-left">
                          <tr>
                            <th class="px-3 py-2">Nome</th>
                            <th class="px-3 py-2">Qtd</th>
                            <th class="px-3 py-2">Unitário</th>
                            <th class="px-3 py-2">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detail.items.length === 0 && (
                            <tr>
                              <td
                                colSpan={4}
                                class="px-3 py-4 text-center text-base-content/60"
                              >
                                Nenhum item
                              </td>
                            </tr>
                          )}
                          {detail.items.map((it) => (
                            <tr>
                              <td class="px-3 py-2">{it.title}</td>
                              <td class="px-3 py-2">{it.quantity}</td>
                              <td class="px-3 py-2">
                                {formatBRL(it.unitPriceCents)}
                              </td>
                              <td class="px-3 py-2">
                                {formatBRL(it.totalPriceCents)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                  <section class="rounded-xl border border-base-200 bg-base-100 p-4 lg:col-span-3">
                    <div class="text-sm font-semibold text-base-content/70 mb-2">
                      Linha do Tempo
                    </div>
                    <ul class="space-y-2 text-sm">
                      {(!detail.logs || detail.logs.length === 0) && (
                        <li class="text-base-content/60">Sem eventos</li>
                      )}
                      {detail.logs &&
                        [...detail.logs]
                          .sort((a, b) =>
                            new Date(b.createdAt).getTime() -
                            new Date(a.createdAt).getTime()
                          )
                          .map((log) => {
                            const ev = mapLogToEvent(
                              log as unknown as LogEntry,
                            );
                            return (
                              <li class="rounded-lg border border-base-200 p-2">
                                <div class="flex items-center justify-between gap-3">
                                  <div class="flex items-center gap-2 min-w-0">
                                    <span
                                      class={`fa-solid ${ev.icon} ${ev.tone}`}
                                      aria-hidden="true"
                                    />
                                    <div class="font-medium truncate">
                                      {ev.label}
                                    </div>
                                  </div>
                                  <div class="font-mono text-[11px] text-base-content/60 whitespace-nowrap">
                                    {formatDateTimeBR(log.createdAt)}
                                  </div>
                                </div>
                                {ev.detail && (
                                  <div class="mt-1 text-xs text-base-content/70 break-words">
                                    {ev.detail}
                                  </div>
                                )}
                              </li>
                            );
                          })}
                    </ul>
                  </section>
                </div>
              )}
            </section>
          </div>

          {/* paginação removida por solicitação */}
        </main>
      </div>
      {toastMsg && (
        <div class="fixed left-1/2 top-2 z-50 -translate-x-1/2 transform">
          <div class="rounded-lg border border-base-300 bg-base-200 px-4 py-2 text-sm text-base-content shadow-lg">
            {toastMsg}
          </div>
        </div>
      )}
      {addOpen && (
        <dialog
          open
          class="modal modal-bottom sm:modal-middle"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddOpen(false);
          }}
        >
          <div class="modal-box rounded-2xl bg-base-100">
            <div class="flex items-center justify-between">
              <h3 class="text-lg font-semibold">Novo Pedido</h3>
              <button
                type="button"
                class="h-9 w-9 rounded-lg text-base-content/70 hover:bg-base-200"
                onClick={() => setAddOpen(false)}
                aria-label="Fechar"
              >
                <span class="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <div class="mt-4 space-y-3">
              <div>
                <div class="text-xs text-base-content/70 mb-1">
                  Selecionar usuário
                </div>
                <div class="flex gap-2">
                  <input
                    type="text"
                    class="flex-1 rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm"
                    placeholder="Buscar por nome ou email"
                    value={userQuery}
                    onInput={(e) =>
                      setUserQuery((e.currentTarget as HTMLInputElement).value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void searchUsers();
                      }
                    }}
                  />
                  <button
                    type="button"
                    class="rounded-md border border-base-300 px-3 py-2 text-sm hover:bg-base-200"
                    onClick={() => void searchUsers()}
                  >
                    Buscar
                  </button>
                </div>
                {userResults.length > 0 && (
                  <select
                    class="mt-2 w-full rounded-lg border border-base-300 bg-base-100 px-2 py-2 text-sm"
                    value={selectedUser}
                    onChange={(e) =>
                      setSelectedUser(
                        (e.currentTarget as HTMLSelectElement).value,
                      )}
                  >
                    {userResults.map((u) => (
                      <option value={u.id} key={u.id}>
                        {(u.name ?? u.email ?? u.id) +
                          (u.email ? ` (${u.email})` : "")}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div>
                <div class="text-xs text-base-content/70 mb-1">
                  Selecionar produtos
                </div>
                <div class="flex gap-2">
                  <input
                    type="text"
                    class="flex-1 rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm"
                    placeholder="Buscar por nome do produto"
                    value={productQuery}
                    onInput={(e) =>
                      setProductQuery(
                        (e.currentTarget as HTMLInputElement).value,
                      )}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void searchProducts();
                      }
                    }}
                  />
                  <button
                    type="button"
                    class="rounded-md border border-base-300 px-3 py-2 text-sm hover:bg-base-200"
                    onClick={() => void searchProducts()}
                  >
                    Buscar
                  </button>
                </div>
                {productResults.length > 0 && (
                  <ul class="mt-2 max-h-40 overflow-auto divide-y divide-base-200 rounded-lg border border-base-200">
                    {productResults.map((p) => (
                      <li class="flex items-center justify-between px-3 py-2 text-sm">
                        <div class="min-w-0">
                          <div class="truncate font-medium">{p.title}</div>
                          <div class="text-xs text-base-content/60">
                            {formatBRL(p.priceCents)}
                          </div>
                        </div>
                        <button
                          type="button"
                          class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
                          onClick={() => addProduct(p)}
                        >
                          Adicionar
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {selectedProducts.length > 0 && (
                <div>
                  <div class="text-xs text-base-content/70 mb-1">
                    Produtos selecionados
                  </div>
                  <div class="overflow-auto rounded-xl border border-base-200">
                    <table class="min-w-full text-sm">
                      <thead class="bg-base-200 text-left">
                        <tr>
                          <th class="px-3 py-2">Produto</th>
                          <th class="px-3 py-2">Unitário</th>
                          <th class="px-3 py-2">Qtd</th>
                          <th class="px-3 py-2">Subtotal</th>
                          <th class="px-3 py-2" />
                        </tr>
                      </thead>
                      <tbody>
                        {selectedProducts.map((sp) => (
                          <tr class="border-t border-base-200">
                            <td class="px-3 py-2">{sp.title}</td>
                            <td class="px-3 py-2">
                              {formatBRL(sp.priceCents)}
                            </td>
                            <td class="px-3 py-2">
                              <input
                                type="number"
                                min={1}
                                class="w-20 rounded-lg border border-base-300 bg-base-100 px-2 py-1 text-sm"
                                value={sp.quantity}
                                onInput={(e) =>
                                  updateQuantity(
                                    sp.id,
                                    Number(
                                      (e.currentTarget as HTMLInputElement)
                                        .value || 1,
                                    ),
                                  )}
                              />
                            </td>
                            <td class="px-3 py-2">
                              {formatBRL(sp.priceCents * sp.quantity)}
                            </td>
                            <td class="px-3 py-2 text-right">
                              <button
                                type="button"
                                class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
                                onClick={() => removeProduct(sp.id)}
                              >
                                Remover
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div class="mt-2 text-right text-sm">
                    <span class="text-base-content/70 mr-2">Total:</span>
                    <span class="font-semibold">
                      {formatBRL(selectedTotalCents)}
                    </span>
                  </div>
                </div>
              )}
              <div>
                <div class="text-xs text-base-content/70 mb-1">Observações</div>
                <textarea
                  class="w-full rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm"
                  rows={3}
                  value={notes}
                  onInput={(e) =>
                    setNotes((e.currentTarget as HTMLTextAreaElement).value)}
                />
              </div>
              {addError && <div class="text-xs text-error">{addError}</div>}
            </div>
            <div class="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                class="btn btn-primary"
                disabled={addLoading}
                onClick={() => void createOrder()}
              >
                {addLoading ? "Criando..." : "Criar Pedido"}
              </button>
            </div>
          </div>
          <form method="dialog" class="modal-backdrop">
            <button type="submit" aria-label="Fechar modal" />
          </form>
        </dialog>
      )}

      {/* Modal: Editar pedido */}
      {editOpen && (
        <div
          class="fixed inset-0 z-50 flex items-start justify-center bg-black/40"
          onClick={() => setEditOpen(false)}
        >
          <div
            class="mt-20 w-full max-w-3xl rounded-xl border border-base-200 bg-base-100 p-4 text-base-content shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="flex items-center justify-between pb-2">
              <div class="text-sm font-semibold">Editar pedido</div>
              <button
                type="button"
                class="h-8 w-8 rounded-lg text-base-content/70 hover:bg-base-200 hover:text-base-content"
                aria-label="Fechar"
                onClick={() => setEditOpen(false)}
              >
                <span class="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            {!detail && (
              <div class="flex min-h-[200px] items-center justify-center">
                <span
                  class="fa-solid fa-spinner fa-spin text-xl text-base-content/60"
                  aria-hidden="true"
                />
              </div>
            )}
            {detail && (
              <>
                <div class="py-2">
                  <div class="text-sm font-semibold text-base-content/70 mb-1">
                    Adicionar produtos
                  </div>
                  <div class="flex gap-2">
                    <input
                      type="text"
                      class="flex-1 rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm"
                      placeholder="Buscar por nome do produto"
                      value={productQuery}
                      onInput={(e) =>
                        setProductQuery(
                          (e.currentTarget as HTMLInputElement).value,
                        )}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void searchProducts();
                        }
                      }}
                    />
                    <button
                      type="button"
                      class="rounded-md border border-base-300 px-3 py-2 text-sm hover:bg-base-200"
                      onClick={() => void searchProducts()}
                    >
                      Buscar
                    </button>
                  </div>
                  {productResults.length > 0 && (
                    <ul class="mt-2 max-h-40 overflow-auto divide-y divide-base-200 rounded-lg border border-base-200">
                      {productResults.map((p) => (
                        <li class="flex items-center justify-between px-3 py-2 text-sm">
                          <div class="min-w-0">
                            <div class="truncate font-medium">{p.title}</div>
                            <div class="text-xs text-base-content/60">
                              {formatBRL(p.priceCents)}
                            </div>
                          </div>
                          <button
                            type="button"
                            class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
                            onClick={() => addNewProductToEdit(p)}
                          >
                            Adicionar
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {editNewProducts.length > 0 && (
                    <div class="mt-3">
                      <div class="text-xs text-base-content/70 mb-1">
                        Produtos a adicionar
                      </div>
                      <div class="overflow-auto rounded-xl border border-base-200">
                        <table class="min-w-full text-sm">
                          <thead class="bg-base-200 text-left">
                            <tr>
                              <th class="px-3 py-2">Produto</th>
                              <th class="px-3 py-2">Unitário</th>
                              <th class="px-3 py-2">Qtd</th>
                              <th class="px-3 py-2">Subtotal</th>
                              <th class="px-3 py-2" />
                            </tr>
                          </thead>
                          <tbody>
                            {editNewProducts.map((sp) => (
                              <tr class="border-t border-base-200">
                                <td class="px-3 py-2">{sp.title}</td>
                                <td class="px-3 py-2">
                                  {formatBRL(sp.priceCents)}
                                </td>
                                <td class="px-3 py-2">
                                  <input
                                    type="number"
                                    min={1}
                                    class="w-20 rounded-lg border border-base-300 bg-base-100 px-2 py-1 text-sm"
                                    value={sp.quantity}
                                    onInput={(e) =>
                                      updateEditNewQty(
                                        sp.productId,
                                        Number(
                                          (e.currentTarget as HTMLInputElement)
                                            .value || 1,
                                        ),
                                      )}
                                  />
                                </td>
                                <td class="px-3 py-2">
                                  {formatBRL(sp.priceCents * sp.quantity)}
                                </td>
                                <td class="px-3 py-2 text-right">
                                  <button
                                    type="button"
                                    class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
                                    onClick={() => removeEditNew(sp.productId)}
                                  >
                                    Remover
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
                <div class="grid grid-cols-1 gap-4 py-2">
                  <section>
                    <div class="text-sm font-semibold text-base-content/70 mb-2">
                      Itens atuais
                    </div>
                    <div class="overflow-auto">
                      <table class="min-w-full text-sm">
                        <thead class="bg-base-200 text-left">
                          <tr>
                            <th class="px-3 py-2">Nome</th>
                            <th class="px-3 py-2">Qtd</th>
                            <th class="px-3 py-2">Unitário</th>
                            <th class="px-3 py-2">Subtotal</th>
                            <th class="px-3 py-2" />
                          </tr>
                        </thead>
                        <tbody>
                          {editItems.map((it) => (
                            <tr class="border-t border-base-200">
                              <td class="px-3 py-2">{it.title}</td>
                              <td class="px-3 py-2">
                                <input
                                  type="number"
                                  min={0}
                                  class="w-20 rounded-lg border border-base-300 bg-base-100 px-2 py-1 text-sm"
                                  value={it.quantity}
                                  onInput={(e) =>
                                    updateEditItemQty(
                                      it.id,
                                      Number(
                                        (e.currentTarget as HTMLInputElement)
                                          .value || 0,
                                      ),
                                    )}
                                />
                              </td>
                              <td class="px-3 py-2">
                                {formatBRL(it.unitPriceCents)}
                              </td>
                              <td class="px-3 py-2">
                                {formatBRL(it.unitPriceCents * it.quantity)}
                              </td>
                              <td class="px-3 py-2 text-right">
                                <button
                                  type="button"
                                  class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
                                  onClick={() => removeEditItem(it.id)}
                                >
                                  Remover
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
                {/* Observações abaixo da lista de produtos */}
                <div class="mt-3">
                  <div class="text-sm font-semibold text-base-content/70 mb-1">
                    Observações
                  </div>
                  <textarea
                    class="w-full rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm"
                    rows={6}
                    value={editNotes}
                    onInput={(e) =>
                      setEditNotes(
                        (e.currentTarget as HTMLTextAreaElement).value,
                      )}
                  />
                </div>
              </>
            )}
            <div class="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                class="btn"
                onClick={() => setEditOpen(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                class="btn btn-primary"
                disabled={editSaving}
                onClick={() => void saveEdit()}
              >
                {editSaving ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
