import type { Handlers } from "$fresh/server.ts";
import { createChatMessageRepository } from "../../../features/chat/data/chat_message.repository.ts";

const b64 = (s: string) => {
  try {
    return btoa(s);
  } catch {
    return s;
  }
};

const getIp = (req: Request): string | undefined => {
  const h = req.headers;
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("cf-connecting-ip") || undefined;
};

export const handler: Handlers = {
  async POST(req) {
    try {
      const { content } = await req.json();
      if (!content || typeof content !== "string") {
        return new Response(JSON.stringify({ error: "Conteúdo inválido" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      const ip = getIp(req) ?? "unknown";
      const ua = req.headers.get("user-agent") ?? "";
      const chatId = b64(`${ip}|${ua}`);
      const repo = createChatMessageRepository();
      // Envia mensagem do usuário ao backend (tolerante a falhas)
      try {
        await repo.create({ chatId, role: "user", content });
      } catch (_) {
        // mantém somente UI se falhar
      }
      // (Stub) Sem integração de resposta do atendente ainda
      return new Response(
        JSON.stringify({
          ok: true,
          chatId,
          user: { content },
          assistant: null,
        }),
        { headers: { "content-type": "application/json" } },
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      return new Response(JSON.stringify({ error: message }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }
  },
};

export default function ApiChatSend() {
  return null;
}
