import { createHttpClient } from "../../../../../core/infra/http/http.client.ts";

export interface ChatMessageDto {
  id?: string;
  chatId?: string;
  role: "user" | "assistant";
  content: string;
  createdAt?: string;
}

const readEnv = (k: string): string | undefined => {
  try {
    if (typeof Deno !== "undefined" && typeof Deno.env?.get === "function") {
      return Deno.env.get(k) ?? undefined;
    }
  } catch (_) {
    // ignore
  }
  return undefined;
};

const rawBase = readEnv("BASE_URL") ??
  `${readEnv("SUPABASE_URL")}/functions/v1`;
const baseUrl = (rawBase || "").replace(/\/+$/, "");
const rawToken = readEnv("AUTHORIZATION_TOKEN") ?? readEnv("SUPABASE_ANON_KEY");
const authHeader = rawToken
  ? (rawToken.startsWith("Bearer ") ? rawToken : `Bearer ${rawToken}`)
  : undefined;

const http = createHttpClient({
  "Content-Type": "application/json",
  ...(authHeader ? { Authorization: authHeader } : {}),
});

export class ChatMessageRepository {
  async create(message: ChatMessageDto): Promise<ChatMessageDto> {
    const res = await http.post<ChatMessageDto>({
      url: `${baseUrl}/chat_message`,
      body: message,
    });
    const handled = (await import("../../../../../core/helpers/index.ts"))
      .result
      .from(res);
    if (handled.isError()) throw handled.ErrorValue();
    return handled.SuccessValue().data as unknown as ChatMessageDto;
  }
}

export const createChatMessageRepository = () => new ChatMessageRepository();
