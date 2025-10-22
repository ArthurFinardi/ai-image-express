import { ResponsiveNavbar } from "../../../islands/navbar/ResponsiveNavbar.tsx";
import { MarketingFooter } from "../../../shared/components/MarketingFooter.tsx";
import type { NavbarAction } from "../../../islands/navbar/types.ts";
import { LoginModal } from "../../auth/view/components/login.modal.tsx";
import type { ChatViewModel } from "./chat.model.ts";
import ChatPanel from "../../../islands/chat/ChatPanel.client.tsx";
import ChatMessages from "../../../islands/chat/ChatMessages.client.tsx";
import ChatSidebar from "../../../islands/chat/ChatSidebar.client.tsx";
import ChatLayout from "../../../islands/chat/ChatLayout.client.tsx";

export const ChatPage = ({
  brandName,
  heroQuestion,
  termsHref,
  privacyHref,
  attachLabel,
  inputPlaceholder,
}: ChatViewModel) => {
  const loginModal = {
    form: {
      title: "Entrar ou cadastrar",
      subtitle:
        "Voce vai poder aproveitar respostas inteligentes e, alem disso, carregar imagens, arquivos e muito mais.",
      submitLabel: "Continuar",
      emailPlaceholder: "Digite seu e-mail",
    },
    termsHref,
    privacyHref,
  } as const;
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
      <main
        id="chat-main"
        class="flex flex-1 flex-col items-center justify-center gap-8 px-6 text-center"
      >
        <ChatSidebar />
        <h1
          id="chat-hero"
          class="text-4xl font-bold text-base-content"
          style={{
            fontFamily: "'Roboto', sans-serif",
            color: "#1D293D",
          }}
        >
          {heroQuestion}
        </h1>
        <ChatLayout />
        <ChatMessages />
        <ChatPanel placeholder={inputPlaceholder} attachLabel={attachLabel} />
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
