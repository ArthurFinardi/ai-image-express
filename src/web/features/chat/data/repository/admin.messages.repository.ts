export class AdminMessagesRepository {
  async send(
    baseUrl: string,
    authHeader: string,
    conversationId: string,
    payload: Record<string, unknown>,
  ): Promise<Response> {
    return await fetch(
      `${baseUrl}/chat_message/conversations/${conversationId}/messages`,
      {
        method: "POST",
        headers: {
          authorization: authHeader,
          "content-type": "application/json",
        },
        body: JSON.stringify(payload),
      },
    );
  }
}

export const createAdminMessagesRepository = () =>
  new AdminMessagesRepository();
