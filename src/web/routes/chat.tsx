import { loadChatFeature } from "../features/chat/index.ts";

/**
 * Rota publica do chatbot acessivel em `/chat`.
 */
export default async function ChatRoute() {
  const { ChatPage, vm } = await loadChatFeature();
  return <ChatPage {...vm} />;
}
