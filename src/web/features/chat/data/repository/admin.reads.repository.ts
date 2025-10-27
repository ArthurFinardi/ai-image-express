export class AdminReadsRepository {
  async upsert(
    rest: URL,
    serviceKey: string,
    payload: { conversation_id: string; user_id: string; last_seen_at: string },
  ): Promise<boolean> {
    const r = await fetch(rest, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`,
        accept: "application/json",
        "content-type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      } as unknown as HeadersInit,
      body: JSON.stringify(payload),
    });
    return r.ok;
  }

  async patch(
    patch: URL,
    serviceKey: string,
    payload: { last_seen_at: string },
  ): Promise<boolean> {
    const r2 = await fetch(patch, {
      method: "PATCH",
      headers: {
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`,
        accept: "application/json",
        "content-type": "application/json",
        Prefer: "return=minimal",
      } as unknown as HeadersInit,
      body: JSON.stringify(payload),
    });
    return r2.ok;
  }
}

export const createAdminReadsRepository = () => new AdminReadsRepository();
