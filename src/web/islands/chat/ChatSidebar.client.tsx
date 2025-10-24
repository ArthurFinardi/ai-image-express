import { useEffect, useState } from "preact/hooks";
import { useAuth } from "../../shared/auth/useAuth.client.ts";

export default function ChatSidebar() {
  const { status } = useAuth();
  const [opening, setOpening] = useState(false);
  const [items, setItems] = useState<
    Array<{
      id: string;
      updatedAt: string;
      lastMessageAt: string | null;
      title?: string;
      subtitle?: string;
    }>
  >([]);
  const [loading, setLoading] = useState(false);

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
        setItems(convs.map((c) => ({
          ...c,
          title: titleMap.get(c.id) ?? "Conversa",
          subtitle: formatDateTime(c.lastMessageAt ?? c.updatedAt),
        })));
      }
    } catch (_) {
      // noop
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadConversations();
  }, []);
  useEffect(() => {
    if (status === "authenticated") void loadConversations();
  }, [status]);
  useEffect(() => {
    const refresh = () => {
      void loadConversations();
    };
    globalThis.addEventListener("chat:started", refresh);
    globalThis.addEventListener("chat:reset", refresh);
    globalThis.addEventListener("chat:load", refresh as EventListener);
    return () => {
      globalThis.removeEventListener("chat:started", refresh);
      globalThis.removeEventListener("chat:reset", refresh);
      globalThis.removeEventListener("chat:load", refresh as EventListener);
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

  const deleteConversation = async (id: string) => {
    try {
      const confirmDelete = globalThis.confirm?.("Excluir esta conversa?") ??
        false;
      if (!confirmDelete) return;
      const res = await fetch(
        `/api/chat/conversations?id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );
      if (!res.ok) return;
      // se conversa atual, limpa cookie e UI
      try {
        document.cookie = "chat_cid=; Path=/; SameSite=Lax; Max-Age=0";
      } catch (_e) { /* noop */ }
      try {
        globalThis.dispatchEvent(new CustomEvent("chat:reset"));
      } catch (_e) { /* noop */ }
      // atualiza lista localmente
      setItems((arr) => arr.filter((x) => x.id !== id));
    } catch (_e) {
      // noop
    }
  };

  if (status !== "authenticated") return null;
  return (
    <aside
      class="hidden md:block"
      style={{ position: "fixed", left: 0, top: 72, bottom: 0, width: 260 }}
    >
      <div class="flex h-full flex-col gap-3 border-r border-base-200 bg-base-100/80 px-3 py-4">
        <button
          type="button"
          class="btn btn-primary"
          onClick={newConversation}
          disabled={opening}
        >
          Nova conversa
        </button>
        <div class="px-2 pt-2 text-xs font-semibold uppercase tracking-wide text-base-content/60">
          chats
        </div>
        <div class="flex-1 overflow-auto rounded-xl border border-dashed border-base-200 p-3 text-sm text-base-content/60">
          {loading && <div>Carregando conversas...</div>}
          {!loading && items.length === 0 && (
            <div>Nenhuma conversa encontrada.</div>
          )}
          {!loading && items.length > 0 && (
            <ul class="space-y-2">
              {items.map((it) => (
                <li>
                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      class="flex-1 rounded-lg px-3 py-2 text-left hover:bg-base-content/10"
                      onClick={() => openConversation(it.id)}
                      title="Abrir conversa"
                    >
                      <div class="mb-0.5 line-clamp-1 font-medium">
                        {it.title ?? "Conversa"}
                      </div>
                      <div class="text-xs opacity-60">{it.subtitle ?? ""}</div>
                    </button>
                    <button
                      type="button"
                      class="h-9 w-9 shrink-0 rounded-lg text-base-content/70 transition hover:bg-base-content/10 hover:text-base-content"
                      onClick={() => void deleteConversation(it.id)}
                      title="Excluir"
                      aria-label="Excluir conversa"
                    >
                      <span class="fa-solid fa-trash" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div class="pt-2">
          <a
            href="/home?section=settings"
            class="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-base-content transition hover:bg-base-content/10"
            title="Perfil"
          >
            <span class="fa-solid fa-user" aria-hidden="true" />
            <span>Perfil</span>
          </a>
        </div>
      </div>
    </aside>
  );
}
