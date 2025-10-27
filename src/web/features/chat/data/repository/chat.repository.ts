import type { ChatConfig } from "../../domain/entities/chat.entity.ts";
import type { IChatRepository } from "../../domain/repository/chat.repository.ts";

export class ChatRepository implements IChatRepository {
  getConfig(): Promise<ChatConfig> {
    return Promise.resolve({
      brandName: "IExpress AI",
      heroQuestion: "Como posso ajudar?",
    });
  }
}

export const createChatRepository = (): IChatRepository => new ChatRepository();
