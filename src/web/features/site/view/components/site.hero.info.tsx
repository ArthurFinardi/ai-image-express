interface SiteHeroInfoProps {
  subtitle: string;
}

/**
 * Complemento ao hero com mensagem principal do serviço.
 */
export const SiteHeroInfoSection = ({ subtitle }: SiteHeroInfoProps) => (
  <section class="w-full bg-white py-16">
    <div class="mx-auto flex max-w-4xl flex-col items-center gap-6 px-6 text-center">
      <h2
        class="text-[60px] leading-tight text-[#4A5565]"
        style={{ fontFamily: "'Roboto', sans-serif", fontWeight: 800 }}
      >
        {subtitle}
      </h2>
      <div
        class="flex flex-col gap-2 text-[20px] text-[#333333]"
        style={{ fontFamily: "'Roboto', sans-serif", fontWeight: 500 }}
      >
        <span>1. Envie suas fotos pelo WhatsApp</span>
        <span>2. Escolha o serviço desejado</span>
        <span>3. Receba tudo tratado e seguro</span>
      </div>
    </div>
  </section>
);
