interface LoginFooterProps {
  text: string;
}

/**
 * Rodape simples para a pagina de autenticacao.
 */
export const LoginFooter = ({ text }: LoginFooterProps) => (
  <footer class="w-full border-t border-base-300 bg-base-100 py-6">
    <div class="mx-auto flex max-w-5xl justify-center px-6">
      <p class="text-sm text-base-content/70 text-center">{text}</p>
    </div>
  </footer>
);
