import {
  resolveFunctionsAuth,
  resolveSupabaseRest,
} from "../../../../../core/infra/api/config.ts";
import type {
  IPublicChatService,
  PublicSendResult,
} from "./public.chat.service.ts";
import { createPublicChatRepository } from "../../data/repository/public.chat.repository.ts";

const b64 = (s: string) => {
  try {
    return btoa(s);
  } catch {
    return s;
  }
};

const parseCookies = (req: Request): Record<string, string> => {
  const raw = req.headers.get("cookie") ?? "";
  const out: Record<string, string> = {};
  for (const part of raw.split(";")) {
    const [k, v] = part.split("=");
    if (k && v) out[k.trim()] = decodeURIComponent(v.trim());
  }
  return out;
};

const getIp = (req: Request): string | undefined => {
  const h = req.headers;
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("cf-connecting-ip") || undefined;
};

export class PublicChatService implements IPublicChatService {
  private readonly repo = createPublicChatRepository();

  async send(input: {
    req: Request;
    content: string;
    conversationId?: string;
    forceNew?: boolean;
    currentUserEmail?: string | null;
  }): Promise<PublicSendResult> {
    const { baseUrl, authHeader } = resolveFunctionsAuth(
      input.req.headers.get("authorization"),
    );
    if (!baseUrl || !authHeader) return { error: "Configuração ausente" };

    const cookies = parseCookies(input.req);
    let anonChatId = cookies["chat_aid"];
    if (!anonChatId) {
      const ip = getIp(input.req) ?? "unknown";
      const ua = input.req.headers.get("user-agent") ?? "";
      anonChatId = b64(`${ip}|${ua}`);
    }

    let conversationId = input.forceNew
      ? undefined
      : (input.conversationId || cookies["chat_cid"]);

    // resolve internal user id by email if any
    let internalUserId: string | null = null;
    if (input.currentUserEmail) {
      internalUserId = await this.repo.resolveUserIdByEmail(
        baseUrl,
        authHeader,
        input.currentUserEmail,
      ).catch(() => null);
    }

    const cookiesToSet: Array<
      { name: string; value: string; maxAge?: number }
    > = [];
    if (!conversationId) {
      const openBody = internalUserId
        ? {
          userId: internalUserId,
          channel: "web",
          forceNew: Boolean(input.forceNew),
        }
        : { anonChatId, channel: "web", forceNew: Boolean(input.forceNew) };
      const resConv = await this.repo.openConversation(
        baseUrl,
        authHeader,
        openBody,
      );
      const data = await resConv.json().catch(() => ({} as unknown));
      if (!resConv.ok) {
        const d = data as Record<string, unknown>;
        const msg = String(
          d?.["message"] ?? d?.["error"] ?? "Falha ao abrir conversa",
        );
        return { error: msg };
      }
      const dv = data as Record<string, unknown>;
      const get = (
        o: unknown,
        k: string,
      ) => (o && typeof o === "object"
        ? (o as Record<string, unknown>)[k]
        : undefined);
      conversationId = String(
        get(dv, "id") ?? get(get(dv, "conversation"), "id") ?? "",
      );
      if (conversationId && internalUserId) {
        cookiesToSet.push({
          name: "chat_cid",
          value: conversationId,
          maxAge: 60 * 60 * 24 * 30,
        });
      }
      if (!cookies["chat_aid"]) {
        cookiesToSet.push({
          name: "chat_aid",
          value: anonChatId,
          maxAge: 60 * 60 * 24 * 30,
        });
      }
    }

    if (!conversationId) return { error: "Conversa indisponível" };

    const resMsg = await this.repo.sendMessage(
      baseUrl,
      authHeader,
      conversationId,
      {
        senderRole: "user",
        senderId: internalUserId ?? null,
        content: input.content,
        contentType: "text",
      },
    );
    if (!resMsg.ok) {
      const dataMsg = await resMsg.json().catch(() => ({}));
      const msg = String(
        (dataMsg as Record<string, unknown>)["message"] ??
          (dataMsg as Record<string, unknown>)["error"] ?? "Falha ao enviar",
      );
      return { error: msg };
    }
    return { ok: true, conversationId, cookiesToSet };
  }

  async history(
    input: { req: Request; conversationId: string; limit?: number },
  ): Promise<unknown> {
    const { baseUrl, authHeader } = resolveFunctionsAuth(
      input.req.headers.get("authorization"),
    );
    if (!baseUrl || !authHeader) return { error: "Configuração ausente" };
    const limit = input.limit ?? 50;
    return await this.repo.fetchMessages(
      baseUrl,
      authHeader,
      input.conversationId,
      limit,
    );
  }

  async listConversations(input: {
    req: Request;
    currentUserEmail?: string | null;
    limit?: number;
    archived?: boolean;
    q?: string;
  }): Promise<unknown[]> {
    const { baseUrl, authHeader } = resolveFunctionsAuth(
      input.req.headers.get("authorization"),
    );
    const { supabaseUrl, serviceKey } = resolveSupabaseRest();
    if (!baseUrl || !authHeader || !supabaseUrl || !serviceKey) return [];
    const email = input.currentUserEmail ?? undefined;
    if (!email) return [];
    const userId = await this.repo.resolveUserIdByEmail(
      baseUrl,
      authHeader,
      email,
    );
    if (!userId) return [];
    return await this.repo.listConversationsByUserRest(
      supabaseUrl,
      serviceKey,
      userId,
      {
        limit: input.limit ?? 20,
        archived: Boolean(input.archived),
        q: input.q?.trim() || undefined,
      },
    );
  }
}
