interface SiteHeroInfoProps {
  subtitle: string;
}

/**
 * Complemento ao hero com mensagem principal do serviço.
 */
export const SiteHeroInfoSection = ({ subtitle }: SiteHeroInfoProps) => (
  <section
    class="w-full py-16"
    style={{
      backgroundColor: "var(--color-hero-surface)",
      color: "var(--color-text-primary)",
    }}
  >
    <div class="mx-auto flex max-w-4xl flex-col items-center gap-6 px-6 text-center">
      <h2
        class="text-[60px] leading-tight"
        style={{
          fontFamily: "'Roboto', sans-serif",
          fontWeight: 800,
          color: "var(--color-text-primary)",
        }}
      >
        {subtitle}
      </h2>
      <p
        class="max-w-2xl text-[20px]"
        style={{
          fontFamily: "'Roboto', sans-serif",
          fontWeight: 500,
          color: "var(--color-text-secondary)",
        }}
      >
        Cuidamos de cada detalhe do processo — da restauração à entrega — para
        que você tenha resultados profissionais sem sair do WhatsApp.
      </p>
    </div>
  </section>
);
