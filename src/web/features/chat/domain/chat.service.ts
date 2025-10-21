import type { ChatConfig } from "./entities/chat.entity.ts";
import type { IChatRepository } from "./chat.repository.ts";

export class ChatService {
  constructor(private readonly repo: IChatRepository) {}

  getConfig(): Promise<ChatConfig> {
    return this.repo.getConfig();
  }
}
