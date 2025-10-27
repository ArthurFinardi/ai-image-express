export interface PublicSendResult {
  ok?: true;
  error?: string;
  conversationId?: string;
  cookiesToSet?: Array<{ name: string; value: string; maxAge?: number }>;
}

export interface IPublicChatService {
  send(input: {
    req: Request;
    content: string;
    conversationId?: string;
    forceNew?: boolean;
    currentUserEmail?: string | null;
  }): Promise<PublicSendResult>;

  history(
    input: { req: Request; conversationId: string; limit?: number },
  ): Promise<unknown>;

  listConversations(input: {
    req: Request;
    currentUserEmail?: string | null;
    limit?: number;
    archived?: boolean;
    q?: string;
  }): Promise<unknown[]>;
}
