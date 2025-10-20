interface ChatFooterProps {
  termsHref: string;
  privacyHref: string;
}

/**
 * Rodape reutilizavel para a experiencia de chat.
 */
export const ChatFooter = ({ termsHref, privacyHref }: ChatFooterProps) => (
  <footer class="w-full">
    <div class="mx-auto max-w-4xl px-6 py-6 text-center text-sm text-base-content/70">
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
