interface SiteHeroInfoProps {
  subtitle: string;
}

/**
 * Complemento ao hero com mensagem principal do serviço.
 */
export const SiteHeroInfoSection = ({ subtitle }: SiteHeroInfoProps) => (
  <section class="w-full bg-white py-10">
    <div class="mx-auto max-w-4xl px-6 text-center">
      <p class="text-lg text-[#4A5565]">{subtitle}</p>
    </div>
  </section>
);
