import type { ChatConfig } from "../domain/entities/chat.entity.ts";
import type { IChatRepository } from "../domain/chat.repository.ts";

export class ChatRepository implements IChatRepository {
  async getConfig(): Promise<ChatConfig> {
    return {
      brandName: "IExpress AI",
      heroQuestion: "Como posso ajudar?",
    };
  }
}

export const createChatRepository = (): IChatRepository => new ChatRepository();
