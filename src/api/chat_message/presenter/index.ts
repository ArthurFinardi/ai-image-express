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
import { ConversationDatasource } from "../data/datasource/conversation.datasource.ts";
import { ConversationRepository } from "../data/repositories/conversation.repository.ts";
import {
  type ConversationService,
  ConversationServiceImpl,
} from "../domain/services/conversation.service.ts";
import {
  ConversationsViewModel,
  type IConversationsViewModel,
} from "./conversations.viewmodel.ts";
import { createConversationsApi } from "./conversations.api.ts";

export interface ChatMessageModuleBindings {
  datasource: ChatMessageDatasource;
  repository: IChatMessageRepository;
  service: ChatMessageService;
  viewModel: IChatMessageViewModel;
  api: ReturnType<typeof createChatMessageApi>;
  conversations: {
    datasource: ConversationDatasource;
    repository: ConversationRepository;
    service: ConversationService;
    viewModel: IConversationsViewModel;
  };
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

  // Conversations submodule
  const convDs = new ConversationDatasource(provider);
  const convRepo = new ConversationRepository(convDs);
  const convService: ConversationService = new ConversationServiceImpl(
    convRepo,
  );
  const convVm: IConversationsViewModel = new ConversationsViewModel(
    convService,
  );
  const convApi = createConversationsApi(convVm);

  // mount under /conversations
  // deno-lint-ignore no-explicit-any
  (api as any).route("/conversations", convApi);

  return {
    datasource,
    repository,
    service,
    viewModel,
    api,
    conversations: {
      datasource: convDs,
      repository: convRepo,
      service: convService,
      viewModel: convVm,
    },
  };
};

export { createChatMessageApi } from "./chat_message.api.ts";
export { ChatMessageViewModel } from "./chat_message.viewmodel.ts";
export type { IChatMessageViewModel } from "./chat_message.viewmodel.ts";
