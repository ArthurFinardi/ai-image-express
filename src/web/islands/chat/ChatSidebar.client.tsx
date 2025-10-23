import { useEffect, useState } from "preact/hooks";
import { useAuth } from "../../shared/auth/useAuth.client.ts";

export default function ChatSidebar() {
  const { status } = useAuth();
  const [opening, setOpening] = useState(false);
  const [items, setItems] = useState<
    Array<{ id: string; updatedAt: string; lastMessageAt: string | null }>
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
      const res = await fetch(`/api/chat/conversations?limit=20`, {
        credentials: "include",
      });
      const data = await res.json().catch(() => []);
      if (Array.isArray(data)) {
        setItems(
          data.map((d) => ({
            id: String(d.id ?? d.conversationId ?? ""),
            updatedAt: String(
              d.updatedAt ?? d.createdAt ?? new Date().toISOString(),
            ),
            lastMessageAt: d.lastMessageAt ?? null,
          })).filter((x) => x.id),
        );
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
                  <button
                    type="button"
                    class="w-full rounded-lg px-3 py-2 text-left hover:bg-base-content/10"
                    onClick={() => openConversation(it.id)}
                  >
                    <div class="flex items-center justify-between">
                      <span class="font-medium">Conversa</span>
                      <span class="text-xs opacity-60">
                        {(it.lastMessageAt ?? it.updatedAt).replace("T", " ")
                          .slice(0, 16)}
                      </span>
                    </div>
                    <div class="text-xs opacity-70">
                      id: {it.id.slice(0, 8)}…
                    </div>
                  </button>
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
