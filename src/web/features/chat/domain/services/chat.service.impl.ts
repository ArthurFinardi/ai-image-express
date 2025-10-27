import type { ChatConfig } from "../entities/chat.entity.ts";
import type { IChatService } from "./chat.service.ts";
import type { IChatRepository } from "../repository/chat.repository.ts";

export class ChatService implements IChatService {
  constructor(private readonly repo: IChatRepository) {}

  getConfig(): Promise<ChatConfig> {
    return this.repo.getConfig();
  }
}
