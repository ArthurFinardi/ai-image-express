import { createChatRepository } from "./data/repository/chat.repository.ts";
import { ChatService } from "./domain/services/chat.service.impl.ts";
import { createChatViewModel } from "./presenter/viewmodel/chat.viewmodel.ts";
import { ChatPage } from "./presenter/page/chat.page.tsx";
export type { ChatViewModel } from "./presenter/model/chat.model.ts";

export const loadChatFeature = async () => {
  const repo = createChatRepository();
  const service = new ChatService(repo);
  const vm = await createChatViewModel(service);
  return { ChatPage, vm };
};

export { ChatPage };
