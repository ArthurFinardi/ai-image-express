export interface IChatPresenceService {
  stream(req: Request): Response;
  streamConversation(req: Request, conversationId: string): Response;
  join(
    conversationId: string,
    info: { userId?: string | null; email?: string | null },
  ): void;
  leave(
    conversationId: string,
    info: { userId?: string | null; email?: string | null },
  ): void;
  typing(
    conversationId: string,
    info: { userId?: string | null; email?: string | null; typing: boolean },
  ): void;
}

export { AdminPresenceService as ChatPresenceService } from "./admin.presence.service.ts";
