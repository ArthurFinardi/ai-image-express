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
      <p
        class="max-w-2xl text-[20px] text-[#333333]"
        style={{ fontFamily: "'Roboto', sans-serif", fontWeight: 500 }}
      >
        Cuidamos de cada detalhe do processo. Da restauração à entrega, para que
        você tenha resultados profissionais sem sair do WhatsApp.
      </p>
    </div>
  </section>
);
