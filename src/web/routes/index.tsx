import { loadChatFeature } from "../features/chat/index.ts";

/**
 * Pagina inicial (chat) acessivel em `/`.
 */
export default async function IndexRoute() {
  const { ChatPage, vm } = await loadChatFeature();
  return <ChatPage {...vm} />;
}
