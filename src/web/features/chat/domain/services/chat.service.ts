import type { ChatConfig } from "../entities/chat.entity.ts";

export interface IChatService {
  getConfig(): Promise<ChatConfig>;
}
