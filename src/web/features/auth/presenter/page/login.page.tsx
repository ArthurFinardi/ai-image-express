import { MarketingFooter } from "../../../../shared/components/MarketingFooter.tsx";
import { LoginModal } from "../components/login.modal.tsx";
import ResponsiveNavbar from "../../../../islands/navbar/ResponsiveNavbar.client.tsx";
import type { NavbarAction } from "../../../../islands/navbar/types.ts";
import type { LoginViewModel } from "../model/login.model.ts";

export const LoginPage = (
  { brandName, form, termsHref, privacyHref }: LoginViewModel,
) => {
  const primaryAction: NavbarAction = {
    label: "Entrar",
    href: "/login",
    variant: "link",
    mode: "modal",
  };
  const secondaryActions: NavbarAction[] = [
    {
      label: "Cadastrar-se gratuitamente",
      href: "/signup",
      variant: "outline",
      mode: "modal",
    },
    {
      label: "Conhecer o site",
      href: "/site",
      variant: "icon",
      iconClass: "fa-solid fa-circle-question",
      ariaLabel: "Conhecer o site",
    },
  ];

  return (
    <div
      class="flex min-h-screen flex-col"
      style={{
        backgroundImage:
          "linear-gradient(135deg, #FFFFFF 0%, #BEDBFF 35%, #7BF1A8 65%, #FFDA1F 100%)",
      }}
    >
      <ResponsiveNavbar
        brandName={brandName}
        brandHref="/site"
        brandLogoSrc="/images/icon.png"
        brandLogoAlt="IExpress AI"
        primaryAction={primaryAction}
        secondaryActions={secondaryActions}
      />
      <main class="flex flex-1 items-center justify-center px-6 text-center">
        <div class="max-w-xl space-y-6">
          <div class="space-y-4">
            <h1 class="text-3xl font-bold text-base-content">
              Bem-vindo ao Image Express AI
            </h1>
            <p class="text-base text-base-content/70">
              Inicie o acesso para acompanhar pedidos, enviar arquivos e
              conversar com assistentes inteligentes em um unico lugar.
            </p>
          </div>
          <button
            type="button"
            data-login-modal-open
            class="mx-auto flex items-center justify-center rounded-full px-6 py-3 text-sm font-semibold transition"
            style={{
              backgroundColor: "#1D293D",
              color: "#DCFCE7",
              boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
            }}
          >
            Abrir modal de acesso
          </button>
        </div>
      </main>
      <LoginModal
        form={form}
        termsHref={termsHref}
        privacyHref={privacyHref}
        autoOpen
      />
      <MarketingFooter termsHref={termsHref} privacyHref={privacyHref} />
    </div>
  );
};
