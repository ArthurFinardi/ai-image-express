import { useChatState } from "./chat.state.ts";
import { ChatNavbar } from "./components/chat.navbar.tsx";
import { ChatPanel } from "./components/chat.panel.tsx";
import { ChatFooter } from "./components/chat.footer.tsx";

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

  return (
    <div
      class="flex min-h-screen flex-col"
      style={{
        backgroundImage:
          "linear-gradient(135deg, #FFFFFF 0%, #BEDBFF 35%, #7BF1A8 65%, #FFDA1F 100%)",
      }}
    >
      <ChatNavbar brandName={brandName} />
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
      <ChatFooter termsHref={termsHref} privacyHref={privacyHref} />
    </div>
  );
};
