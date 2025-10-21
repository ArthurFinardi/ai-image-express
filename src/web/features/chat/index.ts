import { createChatRepository } from "./data/chat.repository.ts";
import { ChatService } from "./domain/chat.service.ts";
import { createChatViewModel } from "./view/chat.viewmodel.ts";
import { ChatPage } from "./view/chat.page.tsx";
export type { ChatViewModel } from "./view/chat.model.ts";

export const loadChatFeature = async () => {
  const repo = createChatRepository();
  const service = new ChatService(repo);
  const vm = await createChatViewModel(service);
  return { ChatPage, vm };
};

export { ChatPage };
