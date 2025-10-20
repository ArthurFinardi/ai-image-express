interface ChatNavbarProps {
  brandName: string;
}

/**
 * Navbar minimalista para a tela publica de chat.
 */
export const ChatNavbar = ({ brandName }: ChatNavbarProps) => (
  <header class="w-full">
    <div class="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
      <span class="flex items-center gap-2 text-lg font-semibold text-base-content">
        <img
          src="/images/icon.png"
          alt="IExpress AI"
          width={32}
          height={32}
          class="h-8 w-8 object-contain"
        />
        {brandName}
      </span>
      <div class="flex items-center gap-4">
        <a href="/login" class="text-sm font-medium text-base-content">
          Entrar
        </a>
        <a
          href="/signup"
          class="rounded-full border border-base-content px-4 py-2 text-sm font-semibold text-base-content transition hover:bg-base-content hover:text-base-100"
        >
          Cadastrar-se gratuitamente
        </a>
      </div>
    </div>
  </header>
);
