import type { SiteFeature } from "../../models/site.models.ts";

interface SiteWhatsappHeroProps {
  feature: SiteFeature;
}

/**
 * Hero dedicado ao fluxo via WhatsApp.
 */
export const SiteWhatsappHero = ({ feature }: SiteWhatsappHeroProps) => (
  <section class="w-full bg-white py-20">
    <div class="mx-auto flex w-full max-w-6xl flex-col-reverse gap-10 px-6 lg:flex-row lg:items-center">
      <div class="flex flex-1 flex-col gap-6 text-left">
        <div class="flex items-center gap-4">
          <img
            src="/images/icon_yellow.png"
            alt="Ícone atendimento"
            class="h-16 w-16 object-contain"
          />
          <span class="text-sm font-semibold uppercase tracking-widest text-[#FFDA1F]">
          </span>
        </div>
        <h3
          class="max-w-xl text-[48px] leading-tight text-[#4A5565]"
          style={{ fontFamily: "'Roboto', sans-serif", fontWeight: 800 }}
        >
          {feature.title}
        </h3>
        <p
          class="text-[18px] text-[#333333]"
          style={{ fontFamily: "'Roboto', sans-serif", fontWeight: 500 }}
        >
          {feature.description}
        </p>
        <ul
          class="flex flex-col gap-2 text-[18px] text-[#333333]"
          style={{ fontFamily: "'Roboto', sans-serif", fontWeight: 500 }}
        >
          <li>1. Envie suas fotos pelo WhatsApp</li>
          <li>2. Escolha o serviço desejado</li>
          <li>3. Receba tudo tratado e seguro</li>
        </ul>
      </div>
      <div class="flex flex-1 items-center justify-center rounded-3xl bg-gradient-to-br from-[#BEDBFF] via-[#7BF1A8] to-[#FFDA1F] p-10 shadow-xl">
        <div class="flex aspect-[3/4] w-full max-w-md items-center justify-center overflow-hidden rounded-2xl bg-white/80">
          <img
            src="/images/icon_yellow.png"
            alt="Ícone atendimento"
            class="h-32 w-32 object-contain"
          />
        </div>
      </div>
    </div>
  </section>
);
