import type { SupabaseClientProvider } from "../../../core/index.ts";
import { ChatMessageDatasource, ChatMessageRepository } from "../data/index.ts";
import {
  type ChatMessageService,
  ChatMessageServiceImpl,
  type IChatMessageRepository,
} from "../domain/index.ts";
import {
  ChatMessageViewModel,
  type IChatMessageViewModel,
} from "./chat_message.viewmodel.ts";
import { createChatMessageApi } from "./chat_message.api.ts";

export interface ChatMessageModuleBindings {
  datasource: ChatMessageDatasource;
  repository: IChatMessageRepository;
  service: ChatMessageService;
  viewModel: IChatMessageViewModel;
  api: ReturnType<typeof createChatMessageApi>;
}

export const createChatMessageModule = (
  provider: SupabaseClientProvider,
): ChatMessageModuleBindings => {
  const datasource = new ChatMessageDatasource(provider);
  const repository: IChatMessageRepository = new ChatMessageRepository(
    datasource,
  );
  const service: ChatMessageService = new ChatMessageServiceImpl(repository);
  const viewModel: IChatMessageViewModel = new ChatMessageViewModel(service);
  const api = createChatMessageApi(viewModel);

  return {
    datasource,
    repository,
    service,
    viewModel,
    api,
  };
};

export { createChatMessageApi } from "./chat_message.api.ts";
export { ChatMessageViewModel } from "./chat_message.viewmodel.ts";
export type { IChatMessageViewModel } from "./chat_message.viewmodel.ts";
