import { LoginFormCard } from "./login.form.tsx";
import type { LoginFormConfig } from "../../models/auth.models.ts";

export interface LoginModalProps {
  form: LoginFormConfig;
  termsHref: string;
  privacyHref: string;
  autoOpen?: boolean;
}

/**
 * Modal de login reutilizável que encapsula o island client-side.
 */
export const LoginModal = (
  { form, termsHref, privacyHref, autoOpen = false }: LoginModalProps,
) => {
  const openOnLoad = autoOpen
    ? `window.addEventListener('load', openLoginModal);`
    : "";
  const script = `(() => {
  const dlg = document.getElementById('login-modal');
  if (!(dlg instanceof HTMLDialogElement)) return;
  function openLoginModal(){ try{ if(!dlg.open) dlg.showModal(); }catch(_){} }
  function closeLoginModal(){ try{ if(dlg.open) dlg.close(); }catch(_){} }
  document.addEventListener('click', (ev) => {
    const t = ev.target;
    if (!(t instanceof Element)) return;
    if (t.closest('[data-login-modal-open]')) {
      ev.preventDefault();
      openLoginModal();
    }
  });
  window.addEventListener('login-modal:open', openLoginModal);
  ${openOnLoad}
})();`;

  return (
    <>
      <dialog id="login-modal" class="modal modal-bottom sm:modal-middle">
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
                <form method="dialog">
                  <button
                    type="submit"
                    class="flex h-10 w-10 items-center justify-center rounded-full text-base-content/70 transition hover:bg-base-content/10 hover:text-base-content"
                    aria-label="Fechar"
                  >
                    <span class="fa-solid fa-xmark" aria-hidden="true" />
                  </button>
                </form>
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
      <script dangerouslySetInnerHTML={{ __html: script }} />
    </>
  );
};

export type { LoginModalProps };
