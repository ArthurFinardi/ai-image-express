import { useEffect, useRef, useState } from "preact/hooks";
import { useAuth } from "../../features/auth/presenter/hooks/useAuth.client.ts";

export default function ChatSidebar() {
  const { status, user } = useAuth();
  const [opening, setOpening] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [_profileAnchorEl, setProfileAnchorEl] = useState<HTMLElement | null>(
    null,
  );
  const [banner, setBanner] = useState<string | null>(null);
  const [menuOpenFor, setMenuOpenFor] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<
    Array<{
      id: string;
      updatedAt: string;
      lastMessageAt: string | null;
      title?: string;
      subtitle?: string;
      pinned?: boolean;
    }>
  >([]);
  const [loading, setLoading] = useState(false);
  const [archivedOpen, setArchivedOpen] = useState(false);
  const [chatsOpen, setChatsOpen] = useState(true);
  const [archivedItems, setArchivedItems] = useState<
    Array<{ id: string; title: string }>
  >([]);
  const [archivedLoading, setArchivedLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Não retornar antes dos hooks para evitar regra de hooks condicional

  const newConversation = () => {
    try {
      // expira cookie da conversa atual
      document.cookie = `chat_cid=; Max-Age=0; Path=/; SameSite=Lax`;
    } catch (_e) {
      /* noop */
    }
    // notifica islands para limpar UI
    try {
      globalThis.dispatchEvent(new CustomEvent("chat:reset"));
    } catch (_e) {
      /* noop */
    }
    setOpening(true);
    // pequena pausa visual
    setTimeout(() => setOpening(false), 300);
  };

  useEffect(() => {
    try {
      const stored = globalThis.localStorage.getItem("dash.sidebar.collapsed");
      if (stored != null) setCollapsed(stored === "1");
    } catch (_) { /* noop */ }
  }, []);

  // Fecha dropdown/menus ao clicar fora
  useEffect(() => {
    const onDocClick = () => {
      setProfileOpen(false);
      setMenuOpenFor(null);
    };
    globalThis.addEventListener("click", onDocClick);
    return () => globalThis.removeEventListener("click", onDocClick);
  }, []);

  // Fecha dropdown de perfil ao clicar fora
  useEffect(() => {
    const onDocClick = () => setProfileOpen(false);
    globalThis.addEventListener("click", onDocClick);
    return () => globalThis.removeEventListener("click", onDocClick);
  }, []);

  useEffect(() => {
    try {
      globalThis.localStorage.setItem(
        "dash.sidebar.collapsed",
        collapsed ? "1" : "0",
      );
    } catch (_) { /* noop */ }
  }, [collapsed]);

  type Meta = {
    title?: string;
    pinned?: boolean;
    archived?: boolean;
    deleted?: boolean;
    startedAt?: string | null;
  };
  const META_PREFIX = "chat.meta:";
  const readMeta = (id: string): Meta => {
    try {
      const raw = localStorage.getItem(META_PREFIX + id);
      return raw ? JSON.parse(raw) as Meta : {};
    } catch {
      return {};
    }
  };
  const writeMeta = (id: string, meta: Meta) => {
    try {
      const cur = readMeta(id);
      localStorage.setItem(
        META_PREFIX + id,
        JSON.stringify({ ...cur, ...meta }),
      );
    } catch { /* noop */ }
  };
  const normalize = (
    base: Array<
      {
        id: string;
        updatedAt: string;
        lastMessageAt: string | null;
        title?: string;
        subtitle?: string;
        pinned?: boolean;
        archived?: boolean;
      }
    >,
  ) => {
    const mapped = base.map((c) => {
      const m = readMeta(c.id);
      const title = (m.title && m.title.trim())
        ? m.title
        : (c.title ?? "Conversa");
      const archived = (c.archived !== undefined)
        ? Boolean(c.archived)
        : Boolean(m.archived);
      const deleted = Boolean(m.deleted);
      const pinned = (c.pinned !== undefined)
        ? Boolean(c.pinned)
        : Boolean(m.pinned);
      const startedAt = m.startedAt ?? c.updatedAt ?? c.lastMessageAt ?? null;
      return { ...c, title, archived, deleted, pinned, startedAt } as
        & typeof c
        & {
          archived: boolean;
          deleted: boolean;
          pinned: boolean;
          startedAt: string | null;
        };
    }).filter((x) => !x.archived && !x.deleted);
    const pinnedCount = mapped.reduce((n, x) => n + (x.pinned ? 1 : 0), 0);
    mapped.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      const at = new Date(a.lastMessageAt ?? a.updatedAt).getTime();
      const bt = new Date(b.lastMessageAt ?? b.updatedAt).getTime();
      return bt - at;
    });
    return { items: mapped, pinnedCount };
  };

  // legacy local archived listing removed in favor of backend

  const loadConversations = async () => {
    setLoading(true);
    try {
      const url = `/api/chat/conversations?limit=20`;
      // log request (client-side)
      try {
        console.log("[Sidebar] fetching conversations", { url });
      } catch (_e) { /* noop */ }
      const res = await fetch(url, {
        credentials: "include",
      });
      const data = await res.json().catch(() => []);
      try {
        console.log("[Sidebar] conversations response", {
          status: res.status,
          ok: res.ok,
          length: Array.isArray(data) ? data.length : null,
          preview: Array.isArray(data) && data.length > 0
            ? { id: String(data[0]?.id ?? "") }
            : null,
        });
      } catch (_e) { /* noop */ }
      if (Array.isArray(data)) {
        const convs = data.map((d) => ({
          id: String(d.id ?? d.conversationId ?? ""),
          updatedAt: String(
            d.updatedAt ?? d.createdAt ?? new Date().toISOString(),
          ),
          lastMessageAt: d.lastMessageAt ?? null,
          pinned: Boolean(d.pinned ?? false),
          archived: Boolean(d.archived ?? false),
        })).filter((x) => x.id);

        const titlePairs = await Promise.all(convs.map(async (c) => {
          try {
            const r = await fetch(
              `/api/chat/history?id=${encodeURIComponent(c.id)}&limit=1`,
              { credentials: "include" },
            );
            const arr = await r.json().catch(() => []);
            if (Array.isArray(arr) && arr.length > 0) {
              const first = arr[0] as Record<string, unknown>;
              return {
                id: c.id,
                title: String(first.content ?? "Conversa"),
              } as const;
            }
          } catch (_e) { /* noop */ }
          return { id: c.id, title: "Conversa" } as const;
        }));
        const titleMap = new Map(titlePairs.map((t) => [t.id, t.title]));
        const formatDateTime = (s: string | null) => {
          if (!s) return "";
          const d = new Date(s);
          return Number.isNaN(d.getTime()) ? s : d.toLocaleString();
        };
        const base = convs.map((c) => ({
          ...c,
          title: titleMap.get(c.id) ?? "Conversa",
          subtitle: formatDateTime(c.lastMessageAt ?? c.updatedAt),
        }));
        const { items: next } = normalize(base);
        setItems(next as typeof items);
      }
    } catch (_) {
      // noop
    } finally {
      setLoading(false);
    }
  };

  const loadArchivedConversations = async () => {
    setArchivedLoading(true);
    try {
      const url = `/api/chat/conversations?limit=50&archived=true`;
      const res = await fetch(url, { credentials: "include" });
      const data = await res.json().catch(() => []);
      if (Array.isArray(data)) {
        const convs = data.map((d) => ({
          id: String(d.id ?? d.conversationId ?? ""),
        }))
          .filter((x) => x.id);
        const titlePairs = await Promise.all(convs.map(async (c) => {
          try {
            const r = await fetch(
              `/api/chat/history?id=${encodeURIComponent(c.id)}&limit=1`,
              { credentials: "include" },
            );
            const arr = await r.json().catch(() => []);
            if (Array.isArray(arr) && arr.length > 0) {
              const first = arr[0] as Record<string, unknown>;
              return {
                id: c.id,
                title: String(first.content ?? "Conversa"),
              } as const;
            }
          } catch { /* noop */ }
          return { id: c.id, title: "Conversa" } as const;
        }));
        setArchivedItems(titlePairs.map((t) => ({ id: t.id, title: t.title })));
      }
    } catch {
      /* noop */
    } finally {
      setArchivedLoading(false);
    }
  };

  useEffect(() => {
    void loadConversations();
    void loadArchivedConversations();
  }, []);
  useEffect(() => {
    if (status === "authenticated") void loadConversations();
  }, [status]);
  useEffect(() => {
    const onNew = (e: Event) => {
      const ev = e as CustomEvent<{
        id?: string;
        conversationId?: string;
        title?: string;
        timestamp?: string;
      }>;
      const id = ev.detail?.id ?? ev.detail?.conversationId;
      if (!id) return;
      const ts = ev.detail?.timestamp ?? new Date().toISOString();
      const title = ev.detail?.title ?? "Conversa";
      setItems((prev) => {
        // remove duplicata, depois adiciona no topo
        const next = prev.filter((x) => x.id !== id);
        const subtitle = (() => {
          try {
            const d = new Date(ts);
            return Number.isNaN(d.getTime()) ? ts : d.toLocaleString();
          } catch {
            return ts;
          }
        })();
        writeMeta(id, { startedAt: ts });
        const base = [
          { id, updatedAt: ts, lastMessageAt: ts, title, subtitle },
          ...next,
        ];
        return normalize(base).items as typeof items;
      });
    };
    globalThis.addEventListener(
      "chat:new-conversation",
      onNew as EventListener,
    );
    return () => {
      globalThis.removeEventListener(
        "chat:new-conversation",
        onNew as EventListener,
      );
    };
  }, []);

  const openConversation = (id: string) => {
    try {
      document.cookie = `chat_cid=${
        encodeURIComponent(id)
      }; Path=/; SameSite=Lax`;
    } catch (_e) { /* noop */ }
    try {
      globalThis.dispatchEvent(
        new CustomEvent("chat:load", { detail: { conversationId: id } }),
      );
      globalThis.dispatchEvent(new CustomEvent("chat:started"));
    } catch (_e) { /* noop */ }
  };

  const deleteConversation = (id: string) => {
    const ok = globalThis.confirm?.("Excluir esta conversa?") ?? false;
    if (!ok) return;
    writeMeta(id, { deleted: true });
    try {
      document.cookie = "chat_cid=; Path=/; SameSite=Lax; Max-Age=0";
    } catch { /* */ }
    try {
      globalThis.dispatchEvent(new CustomEvent("chat:reset"));
    } catch { /* */ }
    setItems((arr) => arr.filter((x) => x.id !== id));
  };

  const archiveConversation = async (id: string) => {
    try {
      const res = await fetch(
        `/api/chat/conversations?id=${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ archived: true }),
        },
      );
      if (!res.ok) throw new Error("Falha ao arquivar");
      setItems((arr) => arr.filter((x) => x.id !== id));
      setBanner("Esta conversa foi arquivada, você pode ver em Arquivados");
      setTimeout(() => setBanner(null), 4000);
      void loadArchivedConversations();
    } catch { /* noop */ }
  };

  const pinConversation = async (id: string) => {
    const cur = normalize(items).items as typeof items;
    const pinnedCount = cur.reduce((n, x) => n + (x.pinned ? 1 : 0), 0);
    const it = cur.find((x) => x.id === id);
    const isPinned = Boolean(it?.pinned ?? readMeta(id).pinned);
    if (!isPinned && pinnedCount >= 5) return;
    // otimista
    setItems((arr) =>
      normalize(
        arr.map((x) => x.id === id ? { ...x, pinned: !isPinned } : x),
      ).items as typeof items
    );
    try {
      const res = await fetch(
        `/api/chat/conversations?id=${encodeURIComponent(id)}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ pinned: !isPinned }),
        },
      );
      if (!res.ok) throw new Error("Falha ao atualizar pin");
      const data = await res.json().catch(
        () => ({} as Record<string, unknown>),
      );
      const pinnedField = (data as Record<string, unknown>)["pinned"];
      const serverPinned = typeof pinnedField === "boolean"
        ? pinnedField
        : !isPinned;
      setItems((arr) =>
        normalize(
          arr.map((x) => x.id === id ? { ...x, pinned: serverPinned } : x),
        ).items as typeof items
      );
    } catch {
      // reverte em caso de erro
      setItems((arr) =>
        normalize(
          arr.map((x) => x.id === id ? { ...x, pinned: isPinned } : x),
        ).items as typeof items
      );
    }
  };

  const renameConversation = (id: string) => {
    setEditingId(id);
    setMenuOpenFor(null);
    setTimeout(() => {
      try {
        editInputRef.current?.focus();
        editInputRef.current?.select();
      } catch { /* */ }
    }, 0);
  };

  if (status !== "authenticated") return null;
  const widthClass = collapsed ? "w-16" : "w-64";
  return (
    <aside
      class={`relative h-screen flex-shrink-0 ${widthClass} border-r border-base-200 bg-base-100 transition-[width] duration-200`}
      style={{ width: collapsed ? undefined : "calc(16rem + 60px)" }}
      aria-label="Menu lateral de chats"
    >
      <div class="flex h-full flex-col overflow-hidden">
        {/* Header da sidebar: somente ícone da logo, fixado à esquerda */}
        <div
          class={`flex h-16 items-center ${
            collapsed ? "justify-center" : "justify-between"
          } px-3 cursor-pointer`}
          role="button"
          aria-label="Alternar menu lateral"
          onClick={() => setCollapsed((v) => !v)}
        >
          <span class="flex items-center">
            <img
              src="/images/icon.png"
              alt="Logo"
              width={24}
              height={24}
              class=""
            />
          </span>
          {!collapsed && (
            <button
              type="button"
              class="flex h-9 w-9 items-center justify-center rounded-lg text-base-content/70 hover:bg-base-200"
              aria-label="Recolher menu"
              onClick={(e) => {
                e.stopPropagation();
                setCollapsed((v) => !v);
              }}
            >
              <span class="fa-solid fa-bars" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Ações */}
        <div
          class={`px-3 pb-10 mt-5 ${
            collapsed ? "flex flex-col items-center gap-4" : ""
          }`}
        >
          <button
            type="button"
            class={`flex items-center gap-2 text-lg font-semibold text-base-content/80 hover:text-base-content ${
              collapsed ? "justify-center" : ""
            }`}
            onClick={newConversation}
            disabled={opening}
            title="Nova Conversa"
          >
            <span
              class="fa-regular fa-pen-to-square text-lg"
              aria-hidden="true"
            />
            {!collapsed && <span>Nova Conversa</span>}
          </button>
          <div class={`${collapsed ? "" : "mt-4"}`}>
            <button
              type="button"
              class={`flex items-center gap-2 text-lg font-semibold text-base-content/80 hover:text-base-content ${
                collapsed ? "justify-center" : ""
              }`}
              onClick={() => {
                setSearchOpen(true);
                setTimeout(() => {
                  try {
                    searchInputRef.current?.focus();
                  } catch { /* noop */ }
                }, 0);
                if (!loading && items.length === 0) void loadConversations();
              }}
              title="Buscar em chats"
            >
              <span
                class="fa-solid fa-magnifying-glass text-lg"
                aria-hidden="true"
              />
              {!collapsed && <span>Buscar em chats</span>}
            </button>
          </div>
        </div>

        {/* Lista de conversas (itens alinhados por grid com coluna fixa p/ ícone) */}
        {!collapsed && status === "authenticated" && (
          <div class="flex-1 overflow-auto px-3 pb-24 text-sm text-base-content/60">
            <div class="mb-2 px-3">
              <button
                type="button"
                class="flex w-full items-center justify-between text-sm font-semibold text-base-content/80 hover:text-base-content"
                onClick={() => {
                  if (!loading && items.length > 0) setChatsOpen((v) => !v);
                }}
                aria-label="Chats"
                title="Chats"
              >
                <span>Chats</span>
                <span
                  class={`fa-solid fa-chevron-${chatsOpen ? "down" : "right"}`}
                  aria-hidden="true"
                />
              </button>
            </div>
            {loading && <div>Carregando conversas...</div>}
            {!loading && items.length === 0 && (
              <div>Nenhuma conversa encontrada.</div>
            )}
            {!loading && items.length > 0 && chatsOpen && (
              <div class="px-3">
                <ul class="space-y-2">
                  {items.map((it) => (
                    <li class="group">
                      <div class="flex items-center gap-2">
                        <button
                          type="button"
                          class="flex-1 rounded-lg px-3 py-2 text-left hover:bg-base-200/60 flex items-center gap-2"
                          onClick={() => openConversation(it.id)}
                          title="Abrir conversa"
                        >
                          <span
                            class="inline-flex w-4 justify-center text-base-content/60"
                            title={it.pinned ? "Fixado" : undefined}
                          >
                            {it.pinned && (
                              <span
                                class="fa-solid fa-thumbtack"
                                aria-hidden="true"
                              />
                            )}
                          </span>
                          {editingId === it.id
                            ? (
                              <input
                                ref={editInputRef}
                                class="w-full rounded-md border border-base-300 bg-base-100 px-2 py-1 text-[16px] font-medium"
                                style={{
                                  color: "#3B3B3B",
                                  fontFamily: "'Roboto', sans-serif",
                                }}
                                value={readMeta(it.id).title ?? it.title ??
                                  "Conversa"}
                                onInput={(e) => {
                                  const v =
                                    (e.currentTarget as HTMLInputElement).value;
                                  writeMeta(it.id, { title: v });
                                  setItems((arr) =>
                                    arr.map((x) =>
                                      x.id === it.id ? { ...x, title: v } : x
                                    )
                                  );
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === "Escape") {
                                    setEditingId(null);
                                  }
                                }}
                                onBlur={() => setEditingId(null)}
                              />
                            )
                            : (
                              <div
                                class="line-clamp-1 text-[16px] font-medium"
                                style={{
                                  color: "#3B3B3B",
                                  fontFamily: "'Roboto', sans-serif",
                                }}
                              >
                                {it.title ?? "Conversa"}
                              </div>
                            )}
                        </button>
                        <div class="relative flex items-center justify-center">
                          <button
                            type="button"
                            class="h-9 w-9 shrink-0 rounded-lg text-base-content/70 opacity-0 transition hover:bg-base-200 hover:text-base-content group-hover:opacity-100"
                            title="Mais opções"
                            aria-label="Mais opções"
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuOpenFor(
                                menuOpenFor === it.id ? null : it.id,
                              );
                            }}
                          >
                            <span
                              class="fa-solid fa-ellipsis"
                              aria-hidden="true"
                            />
                          </button>
                          {menuOpenFor === it.id && (
                            <div
                              class="absolute right-0 top-10 z-40 w-56 rounded-xl border border-base-200 bg-base-100 p-2 text-sm shadow-xl"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div class="px-2 pb-2 text-xs text-base-content/70">
                                Iniciado em: {it.subtitle ?? ""}
                              </div>
                              <button
                                type="button"
                                class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-base-200"
                                onClick={() => renameConversation(it.id)}
                              >
                                <span
                                  class="fa-solid fa-i-cursor"
                                  aria-hidden="true"
                                />
                                <span>Renomear</span>
                              </button>
                              {(!it.pinned) ||
                                  (normalize(items).pinnedCount < 5)
                                ? (
                                  <button
                                    type="button"
                                    class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-base-200"
                                    onClick={() => pinConversation(it.id)}
                                  >
                                    <span
                                      class="fa-solid fa-thumbtack"
                                      aria-hidden="true"
                                    />
                                    <span>
                                      {it.pinned ? "Desafixar" : "Fixar"}
                                    </span>
                                  </button>
                                )
                                : null}
                              <button
                                type="button"
                                class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-base-200"
                                onClick={() => archiveConversation(it.id)}
                              >
                                <span
                                  class="fa-solid fa-box-archive"
                                  aria-hidden="true"
                                />
                                <span>Arquivar</span>
                              </button>
                              <button
                                type="button"
                                class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-error hover:bg-error/10"
                                onClick={() => deleteConversation(it.id)}
                              >
                                <span
                                  class="fa-solid fa-trash"
                                  aria-hidden="true"
                                />
                                <span>Excluir</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {(archivedItems.length > 0 || archivedLoading) && (
              <div class="mt-3 px-3">
                <button
                  type="button"
                  class="flex w-full items-center justify-between text-sm font-semibold text-base-content/80 hover:text-base-content"
                  onClick={() => setArchivedOpen((v) => !v)}
                >
                  <span class="flex items-center gap-2">Arquivados</span>
                  <span
                    class={`fa-solid fa-chevron-${
                      archivedOpen ? "down" : "right"
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {archivedOpen && (
                  archivedLoading
                    ? (
                      <div class="mt-2 px-3 text-sm">
                        Carregando arquivados...
                      </div>
                    )
                    : (
                      <ul class="mt-2 space-y-2">
                        {archivedItems.map((ar) => (
                          <li>
                            <button
                              type="button"
                              class="w-full rounded-lg px-3 py-2 text-left hover:bg-base-200/60 text-[16px] font-medium"
                              style={{
                                color: "#3B3B3B",
                                fontFamily: "'Roboto', sans-serif",
                              }}
                              onClick={() => openConversation(ar.id)}
                            >
                              {ar.title}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )
                )}
              </div>
            )}
          </div>
        )}

        {/* Rodapé com fundo branco e divisor no topo */}
        <div class="absolute inset-x-0 bottom-0 border-t border-base-200 bg-base-100">
          <div
            class={`flex items-center ${
              collapsed ? "justify-center" : ""
            } gap-3 px-3 py-3 cursor-pointer`}
            role="button"
            aria-label="Abrir menu de perfil"
            onClick={(e) => {
              e.stopPropagation();
              setProfileOpen((v) => !v);
            }}
          >
            <div class="relative">
              <button
                ref={(el) => setProfileAnchorEl(el)}
                type="button"
                class="flex h-11 w-11 items-center justify-center rounded-full"
                style={{
                  backgroundColor: "#1D293D",
                  color: "#DCFCE7",
                  boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
                }}
                aria-label="Conta"
                onClick={(e) => {
                  e.stopPropagation();
                  setProfileOpen((v) => !v);
                }}
              >
                <span class="text-sm font-semibold">
                  {(user?.email || "?").slice(0, 2).toUpperCase()}
                </span>
              </button>
              {profileOpen && (
                <div
                  class="absolute z-50 mt-2 min-w-[220px] rounded-xl border border-base-200 bg-base-100 p-2 shadow-xl"
                  style={collapsed
                    ? ({
                      position: "fixed",
                      left: "16px",
                      bottom: "64px",
                    } as const)
                    : ({ left: 0, bottom: 48 } as const)}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div class="px-3 pb-2 text-sm font-bold text-base-content">
                    {user?.email ?? "Conta"}
                  </div>
                  <a
                    href="#help"
                    class="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-base-content/80 hover:bg-base-200 hover:text-base-content"
                  >
                    <span
                      class="fa-solid fa-circle-question"
                      aria-hidden="true"
                    />
                    <span>Ajuda</span>
                  </a>
                  <a
                    href="/home?section=settings"
                    class="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-base-content/80 hover:bg-base-200 hover:text-base-content"
                  >
                    <span class="fa-solid fa-gear" aria-hidden="true" />
                    <span>Configurações</span>
                  </a>
                  <a
                    href="/logout"
                    class="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-base-content/80 hover:bg-base-200 hover:text-base-content"
                  >
                    <span
                      class="fa-solid fa-right-from-bracket"
                      aria-hidden="true"
                    />
                    <span>Sair</span>
                  </a>
                </div>
              )}
            </div>
            {!collapsed && (
              <div class="min-w-0">
                <div class="line-clamp-1 text-sm font-semibold text-base-content">
                  {user?.email ?? "Conta"}
                </div>
                <div class="text-xs text-base-content/60">Free</div>
              </div>
            )}
          </div>
        </div>
      </div>
      {searchOpen && (
        <div
          class="fixed inset-0 z-50 flex items-start justify-center bg-black/40"
          onClick={() => setSearchOpen(false)}
        >
          <div
            class="mt-24 w-full max-w-xl rounded-xl border border-base-200 bg-base-100 p-4 text-base-content shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div class="flex items-center justify-between pb-2">
              <div class="text-sm font-semibold">Buscar em chats</div>
              <button
                type="button"
                class="h-8 w-8 rounded-lg text-base-content/70 hover:bg-base-200 hover:text-base-content"
                aria-label="Fechar"
                onClick={() => setSearchOpen(false)}
              >
                <span class="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <div>
              <input
                ref={searchInputRef}
                type="text"
                class="w-full rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm"
                placeholder="Buscar pelo título"
                value={searchQuery}
                onInput={(e) =>
                  setSearchQuery((e.currentTarget as HTMLInputElement).value)}
              />
            </div>
            <div class="mt-3 max-h-96 overflow-auto">
              {loading && <div class="px-1 py-2 text-sm">Carregando...</div>}
              {!loading && items.length === 0 && (
                <div class="px-1 py-2 text-sm">
                  Nenhuma conversa encontrada.
                </div>
              )}
              {!loading && items.length > 0 && (
                <ul class="space-y-1">
                  {items
                    .filter((it) => {
                      const t =
                        (readMeta(it.id).title ?? it.title ?? "Conversa")
                          .toLowerCase();
                      const q = searchQuery.trim().toLowerCase();
                      return q ? t.includes(q) : true;
                    })
                    .slice(0, 50)
                    .map((it) => (
                      <li>
                        <button
                          type="button"
                          class="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-base-200/60"
                          onClick={() => {
                            openConversation(it.id);
                            setSearchOpen(false);
                          }}
                        >
                          <span class="flex items-center gap-2">
                            <span class="inline-flex w-4 justify-center text-base-content/60">
                              {it.pinned && (
                                <span
                                  class="fa-solid fa-thumbtack"
                                  aria-hidden="true"
                                />
                              )}
                            </span>
                            <span
                              class="line-clamp-1 text-[16px] font-medium"
                              style={{
                                color: "#3B3B3B",
                                fontFamily: "'Roboto', sans-serif",
                              }}
                            >
                              {readMeta(it.id).title ?? it.title ?? "Conversa"}
                            </span>
                          </span>
                          <span class="text-xs text-base-content/60">
                            {it.subtitle ?? ""}
                          </span>
                        </button>
                      </li>
                    ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
      {banner && (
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
          {banner}
        </div>
      )}
    </aside>
  );
}
