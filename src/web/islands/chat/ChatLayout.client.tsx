import { useEffect } from "preact/hooks";

export default function ChatLayout() {
  useEffect(() => {
    const isMobile = () =>
      globalThis.matchMedia &&
      globalThis.matchMedia("(max-width: 640px)").matches;

    const ensureFooterFixed = () => {
      try {
        const mf = document.getElementById("marketing-footer");
        if (mf) {
          mf.classList.add("fixed", "bottom-0", "left-0", "right-0", "z-30");
        }
      } catch {
        /* noop */
      }
    };

    const recalc = () => {
      try {
        const header = document.getElementById("chat-navbar");
        const footer = document.getElementById("marketing-footer");
        const navH = header ? header.getBoundingClientRect().height : 0;
        // viewport real em mobile (evita 100vh com UI do navegador)
        const innerH = Math.max(globalThis.innerHeight || 0, 0);
        document.documentElement.style.setProperty("--vh", `${innerH}px`);
        let footerH = 0;
        if (footer) {
          if (isMobile()) {
            footer.classList.add("hidden");
            footerH = 0;
          } else {
            footer.classList.remove("hidden");
            footerH = footer.getBoundingClientRect().height;
          }
        }
        const sideGap = isMobile() ? 16 : 0;
        const leftGrow = isMobile() ? 0 : 24; // expande levemente à esquerda em desktop
        const panelBottom = isMobile() ? 0 : (footerH + 10);
        document.documentElement.style.setProperty(
          "--chat-navbar-height",
          `${navH}px`,
        );
        document.documentElement.style.setProperty(
          "--chat-footer-height",
          `${footerH}px`,
        );
        document.documentElement.style.setProperty(
          "--chat-side-gap",
          `${sideGap}px`,
        );
        document.documentElement.style.setProperty(
          "--chat-left-grow",
          `${leftGrow}px`,
        );
        document.documentElement.style.setProperty(
          "--chat-panel-bottom",
          `${panelBottom}px`,
        );
        document.documentElement.style.setProperty(
          "--chat-viewport",
          `calc(var(--vh, 100vh) - ${navH}px - ${panelBottom}px)`,
        );
      } catch {
        /* noop */
      }
    };

    // Estado inicial: deixa o footer fixo e calcula variáveis
    ensureFooterFixed();
    recalc();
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
          main.classList.remove(
            "justify-center",
            "text-center",
            "items-center",
          );
          main.classList.add(
            "justify-between",
            "items-stretch",
            "overflow-hidden",
            "pb-6",
          );
        }
        // Ajusta container interno para permitir viewport flex
        const container = document.getElementById("chat-container");
        if (container) {
          container.classList.add("flex", "flex-col", "h-full", "min-h-0");
        }
        const footerInner = document.getElementById("marketing-footer");
        if (footerInner) {
          // metade do original: py-2 (0.5rem)
          footerInner.classList.remove("py-6");
          footerInner.classList.add("py-2");
        }
        recalc();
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
          main.classList.remove(
            "justify-between",
            "items-stretch",
            "overflow-hidden",
            "pb-6",
          );
          main.classList.add("justify-center", "text-center", "items-center");
        }
        // Volta container ao estado inicial centralizado
        const container = document.getElementById("chat-container");
        if (container) {
          container.classList.remove("flex", "flex-col", "h-full", "min-h-0");
        }
        const footerInner = document.getElementById("marketing-footer");
        if (footerInner) {
          footerInner.classList.remove("py-2");
          footerInner.classList.add("py-6");
        }
        ensureFooterFixed();
        recalc();
      } catch {
        /* noop */
      }
    };
    globalThis.addEventListener("chat:started", onStart);
    globalThis.addEventListener("chat:reset", onReset);
    // Limpa ao sair da tela (navegação/refresh)
    globalThis.addEventListener("pagehide", clearChatCookies);
    globalThis.addEventListener("beforeunload", clearChatCookies);
    // recalc em resize
    globalThis.addEventListener("resize", recalc);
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
      globalThis.removeEventListener("resize", recalc);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  return null;
}
