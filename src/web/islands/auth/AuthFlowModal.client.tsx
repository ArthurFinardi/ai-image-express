import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { LoginFormConfig } from "../../features/auth/domain/entities/auth.entity.ts";

export interface AuthFlowModalProps {
  form: LoginFormConfig;
  termsHref: string;
  privacyHref: string;
  autoOpen?: boolean;
}

type Step = "email" | "password" | "signup" | "otp";

const EVENT_OPEN = "login-modal:open";
const EVENT_CLOSE = "login-modal:close";

export default function AuthFlowModalClient({
  form,
  termsHref,
  privacyHref,
  autoOpen = false,
}: AuthFlowModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [isOpen, setIsOpen] = useState(autoOpen);
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (autoOpen) setIsOpen(true);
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

  const submit = async (payload: unknown) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(String(data?.error || "Falha na requisição"));
      }
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha inesperada");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const onSubmitEmail = async (e: Event) => {
    e.preventDefault();
    const data = await submit({ action: "check-email", email });
    if (!data) return;
    setStep(data.exists ? "password" : "signup");
  };

  const onSubmitPassword = async (e: Event) => {
    e.preventDefault();
    const data = await submit({ action: "sign-in", email, password });
    if (!data) return;
    if (data.ok) {
      globalThis.location.href = "/home";
    }
  };

  const onSubmitSignup = async (e: Event) => {
    e.preventDefault();
    if (password !== confirm) {
      setError("Senhas não coincidem");
      return;
    }
    const data = await submit({ action: "sign-up", email, password });
    if (!data) return;
    if (data.next === "otp") {
      setStep("otp");
    } else if (data.ok) {
      globalThis.location.href = "/home";
    }
  };

  const onSubmitOtp = async (e: Event) => {
    e.preventDefault();
    const data = await submit({ action: "verify-otp", email, token: otp });
    if (!data) return;
    if (data.ok) {
      globalThis.location.href = "/home";
    }
  };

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
          {error && (
            <div class="mb-4 rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error">
              {error}
            </div>
          )}

          {step === "email" && (
            <form class="space-y-6" onSubmit={onSubmitEmail}>
              <label class="form-control w-full">
                <span class="label-text text-base-content/80">E-mail</span>
                <input
                  type="email"
                  name="email"
                  value={email}
                  onInput={(e) =>
                    setEmail((e.target as HTMLInputElement).value)}
                  placeholder={form.emailPlaceholder}
                  class="input input-bordered w-full"
                  required
                />
              </label>
              <button
                type="submit"
                class="btn btn-primary btn-block text-base font-semibold"
                disabled={loading}
              >
                {loading ? "Verificando..." : form.submitLabel}
              </button>
            </form>
          )}

          {step === "password" && (
            <form class="space-y-6" onSubmit={onSubmitPassword}>
              <label class="form-control w-full">
                <span class="label-text text-base-content/80">Senha</span>
                <input
                  type="password"
                  name="password"
                  value={password}
                  onInput={(e) =>
                    setPassword((e.target as HTMLInputElement).value)}
                  placeholder="Digite sua senha"
                  class="input input-bordered w-full"
                  required
                />
              </label>
              <button
                type="submit"
                class="btn btn-primary btn-block text-base font-semibold"
                disabled={loading}
              >
                {loading ? "Entrando..." : "Entrar"}
              </button>
            </form>
          )}

          {step === "signup" && (
            <form class="space-y-6" onSubmit={onSubmitSignup}>
              <label class="form-control w-full">
                <span class="label-text text-base-content/80">Criar senha</span>
                <input
                  type="password"
                  name="password"
                  value={password}
                  onInput={(e) =>
                    setPassword((e.target as HTMLInputElement).value)}
                  placeholder="Crie uma senha"
                  class="input input-bordered w-full"
                  required
                />
              </label>
              <label class="form-control w-full">
                <span class="label-text text-base-content/80">
                  Confirmar senha
                </span>
                <input
                  type="password"
                  name="confirm"
                  value={confirm}
                  onInput={(e) =>
                    setConfirm((e.target as HTMLInputElement).value)}
                  placeholder="Repita a senha"
                  class="input input-bordered w-full"
                  required
                />
              </label>
              <button
                type="submit"
                class="btn btn-primary btn-block text-base font-semibold"
                disabled={loading}
              >
                {loading ? "Cadastrando..." : "Cadastrar"}
              </button>
            </form>
          )}

          {step === "otp" && (
            <form class="space-y-6" onSubmit={onSubmitOtp}>
              <label class="form-control w-full">
                <span class="label-text text-base-content/80">
                  Código de verificação
                </span>
                <input
                  type="text"
                  name="otp"
                  value={otp}
                  onInput={(e) => setOtp((e.target as HTMLInputElement).value)}
                  placeholder="Digite o código de 6 dígitos"
                  class="input input-bordered w-full"
                  required
                  pattern="\d{6}"
                />
              </label>
              <button
                type="submit"
                class="btn btn-primary btn-block text-base font-semibold"
                disabled={loading}
              >
                {loading ? "Validando..." : "Confirmar"}
              </button>
              <p class="text-xs text-base-content/60">
                Dica: se o e-mail recebido contiver um link de confirmação,
                basta clicar no link para concluir o acesso. Este campo é usado
                quando o e‑mail trouxer um código de 6 dígitos.
              </p>
            </form>
          )}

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
}
