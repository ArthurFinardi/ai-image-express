import { LoginModal } from "../../../auth/presenter/components/login.modal.tsx";
import type { ChatViewModel } from "../model/chat.model.ts";
import ChatPanel from "../../../../islands/chat/ChatPanel.client.tsx";
import ChatMessages from "../../../../islands/chat/ChatMessages.client.tsx";
import ChatSidebar from "../../../../islands/chat/ChatSidebar.client.tsx";
import ChatLayout from "../../../../islands/chat/ChatLayout.client.tsx";
import { MarketingFooter } from "../../../../shared/components/MarketingFooter.tsx";
import ChatHeader from "../../../../islands/chat/ChatHeader.client.tsx";

export const ChatPage = ({
  brandName: _brandName,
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

  return (
    <div class="min-h-screen w-full bg-base-100 text-base-content">
      <div class="flex">
        {/* Sidebar de chats com mesmo layout do /home */}
        <ChatSidebar />

        {/* Conteúdo principal (ocupa o restante, respeitando largura do menu) */}
        <div class="flex h-screen min-w-0 flex-1 flex-col">
          <ChatHeader />

          {/* Área do chat */}
          <main
            id="chat-main"
            class="flex flex-1 flex-col items-center justify-center gap-8 bg-base-100 px-6 text-center"
          >
            <div
              id="chat-container"
              class="mx-auto w-full max-w-7xl px-4 sm:px-0"
            >
              {/* Hero é ocultado quando o chat começa (controlado pelo ChatLayout) */}
              <h1
                id="chat-hero"
                class="text-3xl font-bold text-base-content text-center"
                style={{ color: "#1D293D" }}
              >
                {heroQuestion}
              </h1>
              <ChatLayout />
              <ChatMessages />
              <div class="mt-10">
                <ChatPanel
                  placeholder={inputPlaceholder}
                  attachLabel={attachLabel}
                />
              </div>
            </div>
          </main>
        </div>
      </div>
      <LoginModal
        form={loginModal.form}
        termsHref={loginModal.termsHref}
        privacyHref={loginModal.privacyHref}
      />
      <MarketingFooter termsHref={termsHref} privacyHref={privacyHref} />
    </div>
  );
};
