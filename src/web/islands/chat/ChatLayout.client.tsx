import { useEffect } from "preact/hooks";

export default function ChatLayout() {
  useEffect(() => {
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
    return () => globalThis.removeEventListener("chat:started", onStart);
  }, []);
  return null;
}
