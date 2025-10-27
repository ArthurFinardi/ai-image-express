import { useAuth } from "../../features/auth/presenter/hooks/useAuth.client.ts";
import { useEffect, useState } from "preact/hooks";

export default function ChatHeader() {
  const { status } = useAuth();
  const unauth = status !== "authenticated";
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const close = () => setMenuOpen(false);
    globalThis.addEventListener("click", close);
    return () => globalThis.removeEventListener("click", close);
  }, []);

  return (
    <header
      id="chat-navbar"
      class="flex h-16 items-center justify-between border-b border-base-200 bg-base-100 px-4"
    >
      <div class="flex items-center gap-3">
        {unauth
          ? (
            <a
              href="/site"
              class="flex items-center gap-2 text-lg font-semibold text-base-content transition hover:opacity-80"
              aria-label="IExpress AI"
            >
              <img
                src="/images/icon.png"
                alt="IExpress AI"
                width={24}
                height={24}
                class="object-contain"
              />
              <span>IExpress AI</span>
            </a>
          )
          : <span class="text-lg font-semibold">IExpress AI</span>}
      </div>
      {/* Ações desktop */}
      <div class="hidden items-center gap-3 sm:flex">
        {unauth
          ? (
            <>
              <a
                data-login-modal-open
                href="/login"
                class="rounded-full px-4 py-2 text-sm font-semibold transition"
                style={{
                  backgroundColor: "#1D293D",
                  color: "#DCFCE7",
                  boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
                }}
              >
                Entrar
              </a>
              <a
                data-login-modal-open
                href="/signup"
                class="rounded-full border border-base-content px-4 py-2 text-sm font-semibold text-base-content transition hover:bg-base-content hover:text-base-100"
              >
                Cadastre-se gratuitamente
              </a>
              <a
                href="/site"
                class="flex h-12 w-12 items-center justify-center rounded-full text-base-content transition hover:bg-base-content/80 hover:text-base-100"
                aria-label="Conhecer o site"
                title="Conhecer o site"
              >
                <span
                  class="fa-solid fa-circle-question text-2xl"
                  aria-hidden="true"
                />
              </a>
            </>
          )
          : (
            <div class="relative">
              <button
                type="button"
                class="flex h-10 w-10 items-center justify-center rounded-full text-base-content/80 transition hover:bg-base-200"
                aria-label="Opções"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((v) => !v);
                }}
              >
                <span
                  class="fa-solid fa-ellipsis-vertical text-xl"
                  aria-hidden="true"
                />
              </button>
              {menuOpen && (
                <div
                  class="absolute right-0 top-12 z-50 w-56 rounded-xl border border-base-200 bg-base-100 p-2 text-sm shadow-xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <a
                    href="/site"
                    class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-base-200"
                    onClick={() => setMenuOpen(false)}
                  >
                    <span
                      class="fa-solid fa-circle-question"
                      aria-hidden="true"
                    />
                    <span>Informações</span>
                  </a>
                  <a
                    href="/logout"
                    class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-base-200"
                    onClick={() => setMenuOpen(false)}
                  >
                    <span
                      class="fa-solid fa-right-from-bracket"
                      aria-hidden="true"
                    />
                    <span>Sair</span>
                  </a>
                </div>
              )}
            </div>
          )}
      </div>

      {
        /* Ações mobile (menu 3 pontinhos) */
      }
      <div class="flex items-center sm:hidden">
        <div class="relative">
          <button
            type="button"
            class="flex h-10 w-10 items-center justify-center rounded-full text-base-content/80 transition hover:bg-base-200"
            aria-label="Opções"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((v) => !v);
            }}
          >
            <span
              class="fa-solid fa-ellipsis-vertical text-xl"
              aria-hidden="true"
            />
          </button>
          {menuOpen && (
            <div
              class="absolute right-0 top-12 z-50 w-56 rounded-xl border border-base-200 bg-base-100 p-2 text-sm shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              {unauth
                ? (
                  <>
                    <a
                      data-login-modal-open
                      href="/login"
                      class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-base-200"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        try {
                          globalThis.dispatchEvent(
                            new CustomEvent("login-modal:open"),
                          );
                        } catch {
                          /* noop */
                        }
                        setMenuOpen(false);
                      }}
                    >
                      <span
                        class="fa-solid fa-right-to-bracket"
                        aria-hidden="true"
                      />
                      <span>Entrar</span>
                    </a>
                    <a
                      data-login-modal-open
                      href="/signup"
                      class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-base-200"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        try {
                          globalThis.dispatchEvent(
                            new CustomEvent("login-modal:open"),
                          );
                        } catch {
                          /* noop */
                        }
                        setMenuOpen(false);
                      }}
                    >
                      <span class="fa-solid fa-user-plus" aria-hidden="true" />
                      <span>Cadastre-se gratuitamente</span>
                    </a>
                    <a
                      href="/site"
                      class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-base-200"
                      onClick={() => setMenuOpen(false)}
                    >
                      <span
                        class="fa-solid fa-circle-question"
                        aria-hidden="true"
                      />
                      <span>Info</span>
                    </a>
                  </>
                )
                : (
                  <>
                    <a
                      href="/site"
                      class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-base-200"
                      onClick={() => setMenuOpen(false)}
                    >
                      <span
                        class="fa-solid fa-circle-question"
                        aria-hidden="true"
                      />
                      <span>Informações</span>
                    </a>
                    <a
                      href="/logout"
                      class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-base-200"
                      onClick={() => setMenuOpen(false)}
                    >
                      <span
                        class="fa-solid fa-right-from-bracket"
                        aria-hidden="true"
                      />
                      <span>Sair</span>
                    </a>
                  </>
                )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
