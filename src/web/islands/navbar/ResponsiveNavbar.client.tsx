import { useState } from "../../../deps.ts";
import type { NavbarAction, ResponsiveNavbarProps } from "./types.ts";

const renderDesktopAction = (action: NavbarAction) => {
  if (action.variant === "outline") {
    return (
      <a
        href={action.href}
        class="rounded-full border border-base-content px-4 py-2 text-sm font-semibold text-base-content transition hover:bg-base-content hover:text-base-100"
      >
        {action.label}
      </a>
    );
  }

  if (action.variant === "icon") {
    return (
      <a
        href={action.href}
        class="flex h-12 w-12 items-center justify-center rounded-full text-base-content transition hover:bg-base-content/80 hover:text-base-100"
        aria-label={action.ariaLabel ?? action.label}
      >
        {action.iconClass && (
          <span class={`${action.iconClass} text-2xl`} aria-hidden="true" />
        )}
      </a>
    );
  }

  return (
    <a href={action.href} class="text-sm font-medium text-base-content">
      {action.label}
    </a>
  );
};

const renderMobileAction = (
  action: NavbarAction,
  onSelect: () => void,
) => (
  <a
    key={`${action.variant}-${action.href}`}
    href={action.href}
    class="flex items-center gap-3 rounded-full px-4 py-2 text-sm font-semibold text-base-content transition hover:bg-base-content/10"
    onClick={onSelect}
  >
    {action.iconClass && (
      <span class={`${action.iconClass} text-lg`} aria-hidden="true" />
    )}
    <span>{action.label}</span>
  </a>
);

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

  const toggleMenu = () => setIsMenuOpen((open) => !open);
  const closeMenu = () => setIsMenuOpen(false);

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

        <div class="flex items-center gap-4 md:hidden">
          <a
            href={primaryAction.href}
            class="rounded-full px-4 py-2 text-sm font-semibold transition"
            style={{
              backgroundColor: "#1D293D",
              color: "#DCFCE7",
              boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
            }}
            onClick={closeMenu}
          >
            {primaryAction.label}
          </a>
        </div>

        <div class="hidden items-center gap-4 md:flex">
          <a
            href={primaryAction.href}
            class="rounded-full px-4 py-2 text-sm font-semibold transition"
            style={{
              backgroundColor: "#1D293D",
              color: "#DCFCE7",
              boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
            }}
          >
            {primaryAction.label}
          </a>
          {secondaryActions.map((action) => (
            <div key={`${action.variant}-${action.href}`}>
              {renderDesktopAction(action)}
            </div>
          ))}
        </div>
      </div>

      {isMenuOpen && (
        <div class="px-6 pb-4 md:hidden">
          <nav class="flex flex-col gap-3 rounded-2xl border border-base-content/10 bg-base-100/95 p-4 shadow-lg">
            {secondaryActions.map((action) =>
              renderMobileAction(action, closeMenu)
            )}
          </nav>
        </div>
      )}
    </header>
  );
};

export default ResponsiveNavbarClient;
