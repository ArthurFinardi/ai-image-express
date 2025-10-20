interface LoginNavbarProps {
  brandName: string;
}

/**
 * Navbar superior exibindo a marca do produto.
 */
export const LoginNavbar = ({ brandName }: LoginNavbarProps) => (
  <header class="w-full bg-base-100">
    <div class="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
      <span class="flex items-center gap-3 text-lg font-semibold tracking-wide text-base-content">
        <img
          src="/images/icon.png"
          alt="Image Express logomarca"
          width={40}
          height={40}
          class="h-10 w-10 object-contain"
        />
        {brandName}
      </span>
      <span
        class="text-base-content"
        style={{
          color: "#18181B",
          fontFamily: "'Roboto', sans-serif",
          fontSize: "12px",
          fontWeight: 400,
        }}
      >
        Plataforma de edição inteligente
      </span>
    </div>
  </header>
);
