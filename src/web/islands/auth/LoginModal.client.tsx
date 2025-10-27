import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { LoginFormConfig } from "../../features/auth/domain/entities/auth.entity.ts";
import { LoginFormCard } from "../../features/auth/presenter/components/login.form.tsx";

export interface LoginModalProps {
  form: LoginFormConfig;
  termsHref: string;
  privacyHref: string;
  autoOpen?: boolean;
}

const EVENT_OPEN = "login-modal:open";
const EVENT_CLOSE = "login-modal:close";

/**
 * Modal reutilizável para o fluxo inicial de autenticação.
 */
const LoginModalClient = ({
  form,
  termsHref,
  privacyHref,
  autoOpen = false,
}: LoginModalProps) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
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
      const trigger = target.closest("[data-login-modal-open]");
      if (trigger) {
        event.preventDefault();
        setIsOpen(true);
      }
    };

    globalThis.addEventListener(EVENT_OPEN, handleOpen as EventListener);
    globalThis.addEventListener(EVENT_CLOSE, handleClose as EventListener);
    globalThis.addEventListener("click", handleGlobalClick);

    return () => {
      globalThis.removeEventListener(EVENT_OPEN, handleOpen as EventListener);
      globalThis.removeEventListener(EVENT_CLOSE, handleClose as EventListener);
      globalThis.removeEventListener("click", handleGlobalClick);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const syncDialogState = () => setIsOpen(dialog.open);
    dialog.addEventListener("close", syncDialogState);
    dialog.addEventListener("cancel", syncDialogState);
    return () => {
      dialog.removeEventListener("close", syncDialogState);
      dialog.removeEventListener("cancel", syncDialogState);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const closeModal = () => setIsOpen(false);

  const handleDialogClick = (
    event: JSX.TargetedMouseEvent<HTMLDialogElement>,
  ) => {
    const dialog = dialogRef.current;
    if (dialog && event.target === dialog) {
      closeModal();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      class="modal modal-bottom sm:modal-middle"
      onClick={handleDialogClick}
    >
      <div class="modal-box rounded-3xl bg-base-100/95 p-0 shadow-2xl">
        <div class="rounded-t-3xl bg-gradient-to-br from-white to-white/90 p-[1px]">
          <div class="rounded-t-[calc(1.5rem-1px)] bg-base-100 p-8">
            <div class="flex items-start justify-between gap-4">
              <div class="space-y-2">
                <h2 class="text-2xl font-bold text-base-content">
                  {form.title}
                </h2>
                <p class="text-sm leading-relaxed text-base-content/70">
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
          </div>
        </div>
        <div class="px-8 pb-8">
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
      <form method="dialog" class="modal-backdrop">
        <button type="submit" aria-label="Fechar modal" />
      </form>
    </dialog>
  );
};

export default LoginModalClient;
