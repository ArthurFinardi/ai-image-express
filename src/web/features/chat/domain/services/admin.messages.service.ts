import { resolveFunctionsAuth } from "../../../../../core/infra/api/config.ts";
import { createAdminMessagesRepository } from "../../data/repository/admin.messages.repository.ts";

export class AdminMessagesService {
  private readonly repo = createAdminMessagesRepository();

  private async resolveInternalUserIdByEmail(
    email: string | null | undefined,
    reqAuth?: string | null,
  ): Promise<string | null> {
    if (!email) return null;
    const { baseUrl, authHeader } = resolveFunctionsAuth(reqAuth ?? null);
    if (!baseUrl || !authHeader) return null;
    try {
      const r = await fetch(
        `${baseUrl}/user/by-email?email=${encodeURIComponent(email)}`,
        {
          headers: {
            authorization: authHeader,
            "content-type": "application/json",
          },
        },
      );
      const d = await r.json().catch(() => ({}));
      return r.ok && d && (d as Record<string, unknown>)["id"]
        ? String((d as Record<string, unknown>)["id"])
        : null;
    } catch {
      return null;
    }
  }

  async send(
    params: {
      conversationId: string;
      content: string;
      currentUserEmail?: string | null;
      reqAuth?: string | null;
    },
  ): Promise<{ ok: true } | { error: string }> {
    const { baseUrl, authHeader } = resolveFunctionsAuth(
      params.reqAuth ?? null,
    );
    if (!baseUrl || !authHeader) return { error: "Configuração ausente" };

    const internalUserId = await this.resolveInternalUserIdByEmail(
      params.currentUserEmail ?? null,
      params.reqAuth,
    );
    const res = await this.repo.send(
      baseUrl,
      authHeader,
      params.conversationId,
      {
        senderRole: "agent",
        senderId: internalUserId ?? null,
        content: params.content,
        contentType: "text",
      },
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = String(
        (data as Record<string, unknown>)?.["message"] ??
          (data as Record<string, unknown>)?.["error"] ?? "Falha ao enviar",
      );
      return { error: msg };
    }
    return { ok: true };
  }
}
