import { useState } from "preact/hooks";
import { useAuth } from "../../shared/auth/useAuth.client.ts";

export default function ChatSidebar() {
  const { status } = useAuth();
  const [opening, setOpening] = useState(false);

  if (status !== "authenticated") return null;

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
          Em breve seus chats aparecerão aqui.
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
