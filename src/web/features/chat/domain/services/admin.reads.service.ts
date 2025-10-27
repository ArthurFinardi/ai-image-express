import { resolveSupabaseRest } from "../../../../../core/infra/api/config.ts";
import { createAdminReadsRepository } from "../../data/repository/admin.reads.repository.ts";

export class AdminReadsService {
  private readonly repo = createAdminReadsRepository();

  async markRead(
    conversationId: string,
    userId: string,
  ): Promise<{ ok: true } | { error: string }> {
    const { supabaseUrl, serviceKey } = resolveSupabaseRest();
    if (!supabaseUrl || !serviceKey) {
      return { error: "Configuração REST ausente" };
    }
    const rest = new URL(`${supabaseUrl}/rest/v1/chat_conversation_reads`);
    rest.searchParams.set("on_conflict", "conversation_id,user_id");
    const last_seen_at = new Date().toISOString();
    const ok = await this.repo.upsert(rest, serviceKey, {
      conversation_id: conversationId,
      user_id: userId,
      last_seen_at,
    });
    if (!ok) {
      const patch = new URL(`${supabaseUrl}/rest/v1/chat_conversation_reads`);
      patch.searchParams.set("conversation_id", `eq.${conversationId}`);
      patch.searchParams.set("user_id", `eq.${userId}`);
      const ok2 = await this.repo.patch(patch, serviceKey, { last_seen_at });
      if (!ok2) return { error: "Falha ao registrar leitura" };
    }
    return { ok: true };
  }
}
