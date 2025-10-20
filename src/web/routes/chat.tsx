import { ChatView } from "../features/chat/chat.ts";

/**
 * Rota publica do chatbot acessivel em `/chat`.
 */
export default function ChatRoute() {
  return <ChatView />;
}
