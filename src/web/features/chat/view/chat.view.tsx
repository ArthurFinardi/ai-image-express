import { useChatState } from "./chat.state.ts";
import { ChatPanel } from "./components/chat.panel.tsx";
import { MarketingFooter } from "../../../islands/footer/index.ts";
import { loadLoginViewModel } from "../../auth/services/auth.services.ts";
import {
  type NavbarAction,
  ResponsiveNavbar,
} from "../../../islands/navbar/index.ts";
import { LoginModal } from "../../auth/view/components/login.modal.tsx";

/**
 * Tela publica de chat exibida em `/chat`.
 */
export const ChatView = () => {
  const {
    brandName,
    heroQuestion,
    termsHref,
    privacyHref,
    attachLabel,
    inputPlaceholder,
  } = useChatState();

  const loginModal = loadLoginViewModel();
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
      <main class="flex flex-1 flex-col items-center justify-center gap-8 px-6 text-center">
        <h1
          class="text-4xl font-bold text-base-content"
          style={{
            fontFamily: "'Roboto', sans-serif",
            color: "#1D293D",
          }}
        >
          {heroQuestion}
        </h1>
        <ChatPanel
          placeholder={inputPlaceholder}
          attachLabel={attachLabel}
        />
      </main>
      <LoginModal
        form={loginModal.form}
        termsHref={loginModal.termsHref}
        privacyHref={loginModal.privacyHref}
      />
      <MarketingFooter termsHref={termsHref} privacyHref={privacyHref} />
    </div>
  );
};
