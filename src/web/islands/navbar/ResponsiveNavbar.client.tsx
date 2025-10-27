import { useState } from "preact/hooks";
import type { JSX } from "preact";
import type { NavbarAction, ResponsiveNavbarProps } from "./types.ts";
import { useAuth } from "../../features/auth/presenter/hooks/useAuth.client.ts";

const openLoginModal = () => {
  globalThis.dispatchEvent(new CustomEvent("login-modal:open"));
};

const getHref = (action: NavbarAction, fallback = "#") =>
  action.href ?? fallback;

const handleAction = (
  action: NavbarAction,
  after?: () => void,
) =>
(event: Event) => {
  after?.();
  if (action.mode === "modal") {
    event.preventDefault();
    openLoginModal();
  }
};

const renderDesktopAction = (action: NavbarAction) => {
  if (action.mode === "modal") {
    if (action.variant === "icon") {
      return (
        <button
          type="button"
          data-login-modal-open
          class="flex h-12 w-12 items-center justify-center rounded-full text-base-content transition hover:bg-base-content/80 hover:text-base-100"
          aria-label={action.ariaLabel ?? action.label}
          onClick={handleAction(action)}
        >
          {action.iconClass && (
            <span class={`${action.iconClass} text-2xl`} aria-hidden="true" />
          )}
        </button>
      );
    }
    if (action.variant === "outline") {
      return (
        <button
          type="button"
          data-login-modal-open
          class="rounded-full border border-base-content px-4 py-2 text-sm font-semibold text-base-content transition hover:bg-base-content hover:text-base-100"
          onClick={handleAction(action)}
        >
          {action.label}
        </button>
      );
    }
    return (
      <button
        type="button"
        data-login-modal-open
        class="text-sm font-medium text-base-content"
        onClick={handleAction(action)}
      >
        {action.label}
      </button>
    );
  }

  if (action.variant === "icon") {
    return (
      <a
        href={getHref(action)}
        class="flex h-12 w-12 items-center justify-center rounded-full text-base-content transition hover:bg-base-content/80 hover:text-base-100"
        aria-label={action.ariaLabel ?? action.label}
      >
        {action.iconClass && (
          <span class={`${action.iconClass} text-2xl`} aria-hidden="true" />
        )}
      </a>
    );
  }

  if (action.variant === "outline") {
    return (
      <a
        href={getHref(action)}
        class="rounded-full border border-base-content px-4 py-2 text-sm font-semibold text-base-content transition hover:bg-base-content hover:text-base-100"
      >
        {action.label}
      </a>
    );
  }
  return (
    <a href={getHref(action)} class="text-sm font-medium text-base-content">
      {action.label}
    </a>
  );
};

const renderMobileAction = (
  action: NavbarAction,
  closeMenu: () => void,
) => {
  if (action.mode === "modal") {
    return (
      <button
        key={`${action.variant}-${action.label}`}
        type="button"
        data-login-modal-open
        class="flex items-center gap-3 rounded-full px-4 py-2 text-sm font-semibold text-base-content transition hover:bg-base-content/10"
        onClick={handleAction(action, closeMenu)}
      >
        {action.iconClass && (
          <span class={`${action.iconClass} text-lg`} aria-hidden="true" />
        )}
        <span>{action.label}</span>
      </button>
    );
  }

  return (
    <a
      key={`${action.variant}-${action.href}`}
      href={getHref(action)}
      class="flex items-center gap-3 rounded-full px-4 py-2 text-sm font-semibold text-base-content transition hover:bg-base-content/10"
      onClick={() => closeMenu()}
    >
      {action.iconClass && (
        <span class={`${action.iconClass} text-lg`} aria-hidden="true" />
      )}
      <span>{action.label}</span>
    </a>
  );
};

/**
 * Island responsavel por controlar o menu responsivo da navbar.
 */
const ResponsiveNavbarClient = ({
  brandName,
  brandHref,
  brandLogoSrc,
  brandLogoAlt,
  brandLogoSize = 32,
  primaryAction,
  secondaryActions,
}: ResponsiveNavbarProps) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { status } = useAuth();

  const toggleMenu = () => setIsMenuOpen((open) => !open);
  const closeMenu = () => setIsMenuOpen(false);

  const hideAuthCtas = status === "authenticated";
  let primaryButton: JSX.Element | null = null;
  if (!hideAuthCtas) {
    if (primaryAction.mode === "modal") {
      primaryButton = (
        <button
          type="button"
          data-login-modal-open
          class="rounded-full px-4 py-2 text-sm font-semibold transition"
          style={{
            backgroundColor: "#1D293D",
            color: "#DCFCE7",
            boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
          }}
          onClick={handleAction(primaryAction)}
        >
          {primaryAction.label}
        </button>
      );
    } else {
      primaryButton = (
        <a
          href={getHref(primaryAction, "/login")}
          class="rounded-full px-4 py-2 text-sm font-semibold transition"
          style={{
            backgroundColor: "#1D293D",
            color: "#DCFCE7",
            boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
          }}
        >
          {primaryAction.label}
        </a>
      );
    }
  }

  // mobile primary action (precomputed to simplify JSX)
  const primaryMobile = !hideAuthCtas
    ? (primaryAction.mode === "modal"
      ? (
        <button
          type="button"
          data-login-modal-open
          class="rounded-full px-4 py-2 text-sm font-semibold transition"
          style={{
            backgroundColor: "#1D293D",
            color: "#DCFCE7",
            boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
          }}
          onClick={handleAction(primaryAction, closeMenu)}
        >
          {primaryAction.label}
        </button>
      )
      : (
        <a
          href={getHref(primaryAction, "/login")}
          class="rounded-full px-4 py-2 text-sm font-semibold transition"
          style={{
            backgroundColor: "#1D293D",
            color: "#DCFCE7",
            boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
          }}
          onClick={() => closeMenu()}
        >
          {primaryAction.label}
        </a>
      ))
    : null;

  return (
    <header class="w-full">
      <div class="flex items-center justify-between px-6 py-4">
        <div class="flex items-center gap-2">
          <a
            href={brandHref}
            class="flex items-center gap-2 text-lg font-semibold text-base-content transition hover:opacity-80"
          >
            <img
              src={brandLogoSrc}
              alt={brandLogoAlt}
              width={brandLogoSize}
              height={brandLogoSize}
              class="object-contain"
            />
            {brandName}
          </a>
          <button
            type="button"
            class="flex h-10 w-10 items-center justify-center rounded-full text-base-content transition hover:bg-base-content/10 md:hidden"
            aria-label={isMenuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={isMenuOpen}
            onClick={toggleMenu}
          >
            <span class="fa-solid fa-chevron-down" aria-hidden="true" />
          </button>
        </div>

        <div class="flex items-center gap-4 md:hidden">{primaryMobile}</div>

        <div class="hidden items-center gap-4 md:flex">
          {primaryButton}
          {(hideAuthCtas
            ? secondaryActions.filter((a) => a.variant === "icon")
            : secondaryActions).map((action) => (
              <div key={`${action.variant}-${action.href ?? action.label}`}>
                {renderDesktopAction(action)}
              </div>
            ))}
          {status === "authenticated" && (
            <a
              href="/logout"
              class="flex h-12 w-12 items-center justify-center rounded-full text-base-content transition hover:bg-base-content/80 hover:text-base-100"
              aria-label="Sair"
              title="Sair"
            >
              <span
                class="fa-solid fa-right-from-bracket text-2xl"
                aria-hidden="true"
              />
            </a>
          )}
        </div>
      </div>

      {isMenuOpen && (
        <div class="px-6 pb-4 md:hidden">
          <nav class="flex flex-col gap-3 rounded-2xl border border-base-content/10 bg-base-100/95 p-4 shadow-lg">
            {secondaryActions.map((action) =>
              renderMobileAction(action, closeMenu)
            )}
            {status === "authenticated" && (
              <a
                href="/logout"
                class="flex items-center gap-3 rounded-full px-4 py-2 text-sm font-semibold text-base-content transition hover:bg-base-content/10"
                aria-label="Sair"
                title="Sair"
                onClick={() => closeMenu()}
              >
                <span
                  class="fa-solid fa-right-from-bracket text-lg"
                  aria-hidden="true"
                />
                <span>Sair</span>
              </a>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};

export default ResponsiveNavbarClient;
