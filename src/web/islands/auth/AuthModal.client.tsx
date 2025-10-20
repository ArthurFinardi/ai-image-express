import { useEffect, useState } from "../../../deps.ts";
import type { LoginFormConfig } from "../../features/auth/models/auth.models.ts";
import { LoginFormCard } from "../../features/auth/view/components/login.form.tsx";

interface AuthModalProps {
  form: LoginFormConfig;
  termsHref: string;
  privacyHref: string;
  autoOpen?: boolean;
}

const EVENT_OPEN = "auth-modal:open";
const EVENT_CLOSE = "auth-modal:close";

/**
 * Modal reutilizavel para o fluxo inicial de autenticacao.
 */
const AuthModalClient = ({
  form,
  termsHref,
  privacyHref,
  autoOpen = false,
}: AuthModalProps) => {
  const [isOpen, setIsOpen] = useState(autoOpen);

  useEffect(() => {
    if (autoOpen) {
      setIsOpen(true);
    }
  }, [autoOpen]);

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    const handleClose = () => setIsOpen(false);

    const handleGlobalClick = (event: Event) => {
      const target = event.target as Element | null;
      if (!target) return;
      const trigger = target.closest("[data-auth-modal-open]");
      if (trigger) {
        event.preventDefault();
        setIsOpen(true);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    globalThis.addEventListener(EVENT_OPEN, handleOpen as EventListener);
    globalThis.addEventListener(EVENT_CLOSE, handleClose as EventListener);
    globalThis.addEventListener("click", handleGlobalClick);
    globalThis.addEventListener("keydown", handleKeyDown);

    return () => {
      globalThis.removeEventListener(EVENT_OPEN, handleOpen as EventListener);
      globalThis.removeEventListener(EVENT_CLOSE, handleClose as EventListener);
      globalThis.removeEventListener("click", handleGlobalClick);
      globalThis.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const closeModal = () => setIsOpen(false);

  const handleOverlayClick = (event: MouseEvent) => {
    if (event.target === event.currentTarget) {
      closeModal();
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div
      class="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: "rgba(15, 23, 42, 0.55)" }}
      onClick={handleOverlayClick}
    >
      <div class="absolute inset-0" aria-hidden="true"></div>
      <div class="relative z-10 w-full max-w-lg px-4">
        <div class="rounded-3xl bg-gradient-to-br from-white to-white/90 p-[1px] shadow-2xl">
          <div class="rounded-[calc(1.5rem-4px)] bg-base-100 p-8">
            <div class="mb-6 flex items-start justify-between">
              <div>
                <h2 class="text-2xl font-bold text-base-content">
                  {form.title}
                </h2>
                <p class="mt-2 text-sm leading-relaxed text-base-content/70">
                  {form.subtitle}
                </p>
              </div>
              <button
                type="button"
                class="flex h-10 w-10 items-center justify-center rounded-full text-base-content/70 transition hover:bg-base-content/10 hover:text-base-content"
                aria-label="Fechar"
                onClick={closeModal}
              >
                <span class="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            </div>
            <LoginFormCard form={form} />
            <p class="mt-6 text-xs text-base-content/60">
              Ao continuar, voce aceita nossos{" "}
              <a href={termsHref} class="link link-hover text-primary">
                Termos de uso
              </a>{" "}
              e confirma que leu nossa{" "}
              <a href={privacyHref} class="link link-hover text-primary">
                Politica de Privacidade
              </a>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthModalClient;
export type { AuthModalProps };
