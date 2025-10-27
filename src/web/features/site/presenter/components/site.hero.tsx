import { type SiteHero } from "../model/site.model.ts";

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
} as const;

const primaryButtonStyles = {
  boxShadow: "0 18px 40px -15px rgba(15, 23, 42, 0.35)",
};

const secondaryButtonStyles = {
  backgroundColor: "#1D293D",
  color: "#DCFCE7",
  borderColor: "#1D293D",
  boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
};

export const SiteHeroSection = ({ hero }: SiteHeroSectionProps) => (
  <section
    class="w-full overflow-hidden pt-10 pb-28 lg:pt-14 lg:pb-32"
    style={gradientStyle}
  >
    <div
      class="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 text-base"
      style={{ color: "#333333" }}
    >
      <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex items-center gap-3"></div>
        <nav class="flex flex-wrap items-center justify-center gap-3 text-sm font-medium">
          <a href="/docs" class="btn btn-ghost btn-sm">Docs</a>
          <a href="/" class="btn btn-ghost btn-sm">Chat</a>
          <button
            type="button"
            class="btn btn-ghost btn-sm"
            data-login-modal-open
          >
            Entrar
          </button>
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
              <i class="fa-solid fa-sun" />
              <span class="hidden sm:inline">Tema</span>
            </div>
            <div class="swap-off flex items-center gap-2">
              <i class="fa-solid fa-moon" />
              <span class="hidden sm:inline">Tema</span>
            </div>
          </button>
        </nav>
      </div>

      <div class="flex w-full flex-col items-start gap-10 lg:flex-row lg:items-center lg:gap-16">
        <div class="flex flex-1 flex-col gap-6 text-left">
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
          <div class="flex h-64 w-64 items-center justify-center overflow-hidden rounded-full bg-white/90 shadow-2xl backdrop-blur-sm lg:h-72 lg:w-72">
            <img
              src="/images/logo.png"
              alt="Marca Image Express"
              class="h-full w-full object-contain p-6"
            />
          </div>
        </div>
      </div>
    </div>
  </section>
);

export default SiteHeroSection;
