import { type SiteHero } from "../../models/site.models.ts";

interface SiteHeroSectionProps {
  hero: SiteHero;
}

const gradientStyle = {
  backgroundImage:
    "linear-gradient(135deg, #FFFFFF 0%, #BEDBFF 35%, #7BF1A8 65%, #FFDA1F 100%)",
};

const headingStyles = {
  fontFamily: "'Roboto', sans-serif",
  fontWeight: 800,
  fontSize: "60px",
  lineHeight: "1.1",
};

const primaryButtonStyles = {
  boxShadow: "0 18px 40px -15px rgba(15, 23, 42, 0.35)",
};

const secondaryButtonStyles = {
  backgroundColor: "#1D293D",
  color: "#DCFCE7",
  borderColor: "#1D293D",
  boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
};

/**
 * Seção hero com navegação, CTA e vitrine da marca.
 */
export const SiteHeroSection = ({ hero }: SiteHeroSectionProps) => (
  <section class="w-full overflow-hidden pt-10 pb-20" style={gradientStyle}>
    <div
      class="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 text-base"
      style={{ color: "#333333" }}
    >
      <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex items-center gap-3">
          <div class="flex h-12 w-12 items-center justify-center rounded-full bg-white/70 shadow-lg">
            <i class="fa-solid fa-image text-xl text-[#FFDA1F]"></i>
          </div>
          <span class="text-lg font-semibold tracking-wide">
            Image Express
          </span>
        </div>
        <nav class="flex flex-wrap items-center justify-center gap-3 text-sm font-medium">
          <a href="/docs" class="btn btn-ghost btn-sm">Docs</a>
          <a href="/showcase" class="btn btn-ghost btn-sm">Showcase</a>
          <a href="/login" class="btn btn-ghost btn-sm">Login</a>
          <a href="#github" class="btn btn-ghost btn-sm" aria-label="Github">
            <i class="fa-brands fa-github text-lg"></i>
            <span class="ml-2 hidden sm:inline">Github</span>
          </a>
          <a href="#discord" class="btn btn-ghost btn-sm" aria-label="Discord">
            <i class="fa-brands fa-discord text-lg"></i>
            <span class="ml-2 hidden sm:inline">Discord</span>
          </a>
          <button
            type="button"
            class="btn btn-ghost btn-sm swap"
            data-theme-toggle
            aria-label="Alternar tema"
          >
            <div class="swap-on flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
              <span class="hidden sm:inline">Tema</span>
            </div>
            <div class="swap-off flex items-center gap-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
              <span class="hidden sm:inline">Tema</span>
            </div>
          </button>
        </nav>
      </div>

      <div class="flex w-full flex-col items-start gap-8 lg:flex-row lg:items-center lg:gap-12">
        <div class="flex flex-1 flex-col gap-5 text-left">
          <h1 style={headingStyles}>{hero.title}</h1>
          <div class="flex flex-wrap gap-4 text-sm text-[#4A5565]">
            {hero.highlightCode.map((line) => (
              <span key={line} class="flex items-center gap-2">
                <i class="fa-solid fa-circle-check text-[#05DF72]"></i>
                {line}
              </span>
            ))}
          </div>
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href={hero.ctaHref}
              class="btn btn-primary btn-lg"
              style={primaryButtonStyles}
            >
              Iniciar agora
            </a>
            <a
              href={hero.secondaryActionHref}
              class="btn btn-lg"
              style={secondaryButtonStyles}
            >
              {hero.secondaryActionLabel}
            </a>
          </div>
        </div>
        <div class="flex flex-1 items-center justify-center lg:justify-end">
          <div class="flex h-56 w-56 items-center justify-center rounded-full bg-white/90 shadow-2xl backdrop-blur-sm lg:h-64 lg:w-64">
            <i class="fa-solid fa-image text-6xl text-[#FFDA1F]"></i>
          </div>
        </div>
      </div>
    </div>
  </section>
);
