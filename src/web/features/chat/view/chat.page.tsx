import { LoginModal } from "../../auth/view/components/login.modal.tsx";
import type { ChatViewModel } from "./chat.model.ts";
import ChatPanel from "../../../islands/chat/ChatPanel.client.tsx";
import ChatMessages from "../../../islands/chat/ChatMessages.client.tsx";
import ChatSidebar from "../../../islands/chat/ChatSidebar.client.tsx";
import ChatLayout from "../../../islands/chat/ChatLayout.client.tsx";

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
          {/* Navbar igual ao /home, sem logo imagem e sem link, apenas texto */}
          <header class="flex h-16 items-center justify-between border-b border-base-200 bg-base-100 px-4">
            <div class="flex items-center gap-3">
              <span class="text-lg font-semibold">IExpress AI</span>
            </div>
            <div class="flex items-center gap-2">
              {/* espaço reservado para ações futuras (ex.: ajuda) */}
            </div>
          </header>

          {/* Área do chat */}
          <main id="chat-main" class="flex-1 overflow-auto bg-base-100 p-6">
            <div class="mx-auto max-w-7xl">
              {/* Hero é ocultado quando o chat começa (controlado pelo ChatLayout) */}
              <h1
                id="chat-hero"
                class="mb-6 text-3xl font-bold text-base-content"
                style={{ color: "#1D293D" }}
              >
                {heroQuestion}
              </h1>
              <ChatLayout />
              <ChatMessages />
              <div class="mt-4">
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
    </div>
  );
};
