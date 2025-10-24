import { useEffect } from "preact/hooks";

export default function ChatLayout() {
  useEffect(() => {
    const clearChatCookies = () => {
      try {
        // limpa cookies acessíveis do chat; se HttpOnly antigos existirem, o logout no servidor os remove
        document.cookie = "chat_cid=; Path=/; SameSite=Lax; Max-Age=0";
        document.cookie = "chat_aid=; Path=/; SameSite=Lax; Max-Age=0";
      } catch {
        /* noop */
      }
      try {
        globalThis.dispatchEvent(new CustomEvent("chat:reset"));
      } catch {
        /* noop */
      }
    };
    const onStart = () => {
      try {
        const hero = document.getElementById("chat-hero");
        if (hero) hero.style.display = "none";
        const main = document.getElementById("chat-main");
        if (main) {
          main.classList.remove("justify-center", "text-center");
          main.classList.add("justify-between");
        }
        const footerInner = document.getElementById("marketing-footer");
        if (footerInner) {
          footerInner.classList.remove("py-6");
          footerInner.classList.add("py-3");
        }
      } catch {
        /* noop */
      }
    };
    const onReset = () => {
      try {
        const hero = document.getElementById("chat-hero");
        if (hero) hero.style.display = "";
        const main = document.getElementById("chat-main");
        if (main) {
          main.classList.remove("justify-between");
          main.classList.add("justify-center", "text-center");
        }
        const footerInner = document.getElementById("marketing-footer");
        if (footerInner) {
          footerInner.classList.remove("py-3");
          footerInner.classList.add("py-6");
        }
      } catch {
        /* noop */
      }
    };
    globalThis.addEventListener("chat:started", onStart);
    globalThis.addEventListener("chat:reset", onReset);
    // Limpa ao sair da tela (navegação/refresh)
    globalThis.addEventListener("pagehide", clearChatCookies);
    globalThis.addEventListener("beforeunload", clearChatCookies);
    const onVis = () => {
      try {
        if (document.visibilityState === "hidden") clearChatCookies();
      } catch {
        /* noop */
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      globalThis.removeEventListener("chat:started", onStart);
      globalThis.removeEventListener("chat:reset", onReset);
      globalThis.removeEventListener("pagehide", clearChatCookies);
      globalThis.removeEventListener("beforeunload", clearChatCookies);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  return null;
}
