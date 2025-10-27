import type { ChatConfig } from "../entities/chat.entity.ts";

export interface IChatRepository {
  getConfig(): Promise<ChatConfig>;
}
