export interface MarketingFooterProps {
  termsHref: string;
  privacyHref: string;
}

/**
 * Rodapé SSR reutilizável utilizado nas páginas públicas.
 * Não requer hidratação no cliente.
 */
export const MarketingFooter = (
  { termsHref, privacyHref }: MarketingFooterProps,
) => (
  <footer class="w-full">
    <div
      id="marketing-footer"
      class="mx-auto max-w-4xl px-6 py-6 text-center text-sm text-base-content/70"
    >
      <span>
        Ao enviar mensagens para o IExpress AI, voce aceita nossos{" "}
        <a href={termsHref} class="link link-hover text-primary">
          Termos
        </a>{" "}
        e declara ter lido nossa{" "}
        <a href={privacyHref} class="link link-hover text-primary">
          Politica de Privacidade
        </a>.
      </span>
    </div>
  </footer>
);
