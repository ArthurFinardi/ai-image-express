import type { SiteFeature } from "../../models/site.models.ts";

interface SiteWhatsappHeroProps {
  feature: SiteFeature;
}

/**
 * Hero dedicado ao fluxo via WhatsApp.
 */
export const SiteWhatsappHero = ({ feature }: SiteWhatsappHeroProps) => (
  <section
    class="w-full py-20"
    style={{
      backgroundColor: "var(--color-hero-surface)",
      color: "var(--color-text-primary)",
    }}
  >
    <div class="mx-auto flex w-full max-w-6xl flex-col-reverse gap-10 px-6 lg:flex-row lg:items-center">
      <div class="flex flex-1 flex-col gap-6 text-left">
        <div class="flex items-center gap-4">
          <img
            src="/images/icon_yellow.png"
            alt="Ícone atendimento"
            class="h-8 w-8 object-contain lg:h-10 lg:w-10"
          />
          <span
            class="text-sm font-semibold uppercase tracking-widest"
            style={{ color: "var(--color-primary)" }}
          >
            Atendimento ágil
          </span>
        </div>
        <h3
          class="max-w-xl text-[48px] leading-tight"
          style={{
            fontFamily: "'Roboto', sans-serif",
            fontWeight: 800,
            color: "var(--color-text-primary)",
          }}
        >
          {feature.title}
        </h3>
        <p
          class="text-[18px]"
          style={{
            fontFamily: "'Roboto', sans-serif",
            fontWeight: 500,
            color: "var(--color-text-secondary)",
          }}
        >
          {feature.description}
        </p>
        <ul
          class="flex flex-col gap-2 text-[18px]"
          style={{
            fontFamily: "'Roboto', sans-serif",
            fontWeight: 500,
            color: "var(--color-text-secondary)",
          }}
        >
          <li>1. Envie suas fotos pelo WhatsApp</li>
          <li>2. Escolha o serviço desejado</li>
          <li>3. Receba tudo tratado e seguro</li>
        </ul>
      </div>
      <div class="flex flex-1 items-center justify-center">
        <img
          src="/images/whatsapp.png"
          alt="Fluxo via WhatsApp"
          class="h-full max-h-[520px] w-full max-w-xl object-contain"
        />
      </div>
    </div>
  </section>
);
