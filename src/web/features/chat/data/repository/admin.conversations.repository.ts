export class AdminConversationsRepository {
  async listByUrl(rest: URL, opts: { serviceKey: string }): Promise<unknown[]> {
    const r = await fetch(rest, {
      headers: {
        apikey: opts.serviceKey,
        authorization: `Bearer ${opts.serviceKey}`,
        accept: "application/json",
      },
    });
    const d = await r.json().catch(() => []);
    return Array.isArray(d) ? d : [];
  }

  async updateByUrl(rest: URL, payload: Record<string, unknown>, opts: {
    serviceKey: string;
  }): Promise<unknown> {
    const r = await fetch(rest, {
      method: "PATCH",
      headers: {
        apikey: opts.serviceKey,
        authorization: `Bearer ${opts.serviceKey}`,
        accept: "application/json",
        "content-type": "application/json",
        Prefer: "return=representation",
      } as unknown as HeadersInit,
      body: JSON.stringify(payload),
    });
    const d = await r.json().catch(() => []);
    return Array.isArray(d) ? d[0] : d;
  }
}

export const createAdminConversationsRepository = () =>
  new AdminConversationsRepository();
