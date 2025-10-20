import { ChatView } from "../features/chat/chat.ts";

/**
 * Pagina inicial (chat) acessivel em `/`.
 */
export default function IndexRoute() {
  return <ChatView />;
}
