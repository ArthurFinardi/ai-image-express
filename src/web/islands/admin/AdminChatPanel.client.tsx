import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { useAuth } from "../../features/auth/presenter/hooks/useAuth.client.ts";

type Status = "open" | "pending" | "closed";

type ConversationItem = {
  id: string;
  title?: string | null;
  description?: string;
  pinned?: boolean;
  archived?: boolean;
  status?: Status;
  lastMessageAt?: string | null;
  readAt?: string | null;
  createdAt?: string | null;
  createdByUserId?: string | null;
  assignedAgentId?: string | null;
  tags?: string[];
};

type Attachment = {
  path: string;
  filename?: string;
  mime?: string;
  url?: string;
};
type Message = {
  id: string;
  senderRole: "user" | "agent" | "system";
  content: string;
  createdAt: string;
  type?: "text" | "image";
  attachments?: Attachment[];
};

export default function AdminChatPanel() {
  const { user } = useAuth();
  const [items, setItems] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState<
    {
      archived: boolean;
      status: "all" | Status;
      userEmail?: string;
      pinned?: boolean;
      assigned?: "all" | "me" | "none";
      q?: string;
    }
  >({ archived: false, status: "open", assigned: "all" });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textRef = useRef<HTMLTextAreaElement | null>(null);
  const pollRef = useRef<number | null>(null);
  const sseRef = useRef<EventSource | null>(null);
  const [limit, setLimit] = useState(30);
  const [bulk, setBulk] = useState<Record<string, boolean>>({});
  const [exporting, setExporting] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  // Presence and typing state used by header indicators
  const [presentUsers, setPresentUsers] = useState<
    Array<{
      userId?: string | null;
      email?: string | null;
    }>
  >([]);
  const [typingUsers, setTypingUsers] = useState<Record<string, number>>({});

  const loadConversations = async (opts?: { silent?: boolean }) => {
    const silent = opts?.silent ?? false;
    if (!silent) setLoading(true);
    setRefreshing(true);
    try {
      const qp = new URLSearchParams();
      qp.set("limit", String(limit));
      qp.set("archived", String(filters.archived));
      if (filters.status !== "all") qp.set("status", filters.status);
      if (filters.userEmail && filters.userEmail.trim()) {
        qp.set("userEmail", filters.userEmail.trim());
      }
      if (filters.pinned != null) {
        qp.set("pinned", String(filters.pinned));
      }
      if (filters.assigned && filters.assigned !== "all") {
        qp.set("assigned", filters.assigned);
      }
      if (filters.q && filters.q.trim()) {
        qp.set("q", filters.q.trim());
      }
      const res = await fetch(
        `/api/admin/chat/conversations?${qp.toString()}`,
        { credentials: "include" },
      );
      const data = await res.json().catch(() => []);
      if (Array.isArray(data)) {
        const base: ConversationItem[] = data.map((
          d: Record<string, unknown>,
        ) => ({
          id: String(d.id ?? d.conversationId ?? ""),
          title: (d.title ?? null) as string | null,
          pinned: Boolean(d.pinned ?? false),
          archived: Boolean(d.archived ?? false),
          status: (d.status ?? "open") as Status,
          lastMessageAt: (d.lastMessageAt ?? d.last_message_at ?? null) as
            | string
            | null,
          readAt: (() => {
            const rr = (d as Record<string, unknown>)["reads"] as
              | unknown[]
              | undefined;
            if (Array.isArray(rr) && rr.length > 0) {
              const r0 = rr[0] as Record<string, unknown>;
              const v = r0["last_seen_at"] ?? r0["lastSeenAt"];
              return v ? String(v) : null;
            }
            return null;
          })(),
          createdAt: (d.createdAt ?? d.created_at ?? null) as string | null,
          createdByUserId:
            (d.createdByUserId ?? d.created_by_user_id ?? null) as
              | string
              | null,
          assignedAgentId: (d.assignedAgentId ?? d.assigned_agent_id ?? null) as
            | string
            | null,
          tags: Array.isArray(d["tags"])
            ? (d["tags"] as unknown[]).map((x) => String(x))
            : [],
          description: (() => {
            const msgs = (d as Record<string, unknown>)["messages"] as
              | unknown[]
              | undefined;
            if (Array.isArray(msgs) && msgs.length > 0) {
              const m = msgs[0] as Record<string, unknown>;
              return String(m["content"] ?? "");
            }
            return "";
          })(),
        })).filter((x) => x.id);
        // resolve displayName (nome/email) do usuário criador
        try {
          const ids = Array.from(
            new Set(
              base.map((c) => c.createdByUserId).filter((v): v is string =>
                !!v
              ),
            ),
          );
          const userPairs = await Promise.all(ids.map(async (uid) => {
            try {
              const r = await fetch(
                `/api/admin/user?id=${encodeURIComponent(uid)}`,
                { credentials: "include" },
              );
              const u = await r.json().catch(() => ({}));
              if (r.ok) {
                return {
                  id: uid,
                  name: String(u.name ?? ""),
                  email: String(u.email ?? ""),
                } as const;
              }
            } catch { /* noop */ }
            return { id: uid, name: "", email: "" } as const;
          }));
          const umap = new Map(
            userPairs.map((
              p,
            ) => [p.id, (p.name && p.name.trim()) ? p.name : (p.email || "")]),
          );

          const enriched = base.map((c) => {
            const display = umap.get(c.createdByUserId ?? "") ?? c.title ?? "";
            return { ...c, title: display } as ConversationItem;
          });
          const next = [...enriched];
          next.sort((a, b) => {
            if ((a.pinned ? 1 : 0) !== (b.pinned ? 1 : 0)) {
              return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
            }
            const at = Date.parse(String(a.lastMessageAt ?? a.createdAt ?? ""));
            const bt = Date.parse(String(b.lastMessageAt ?? b.createdAt ?? ""));
            return (Number.isNaN(bt) ? 0 : bt) - (Number.isNaN(at) ? 0 : at);
          });
          setItems(next as typeof items);
        } catch {
          const next = [...base];
          next.sort((a, b) => {
            if ((a.pinned ? 1 : 0) !== (b.pinned ? 1 : 0)) {
              return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
            }
            const at = Date.parse(String(a.lastMessageAt ?? a.createdAt ?? ""));
            const bt = Date.parse(String(b.lastMessageAt ?? b.createdAt ?? ""));
            return (Number.isNaN(bt) ? 0 : bt) - (Number.isNaN(at) ? 0 : at);
          });
          setItems(next as typeof items);
        }
      }
    } catch {
      // noop
    } finally {
      setRefreshing(false);
      if (!silent) setLoading(false);
    }
  };

  const signUrl = async (path: string, conversationId: string) => {
    try {
      const r = await fetch(
        `/api/chat/attachments/${path}?conversationId=${
          encodeURIComponent(conversationId)
        }`,
        { credentials: "include" },
      );
      const j = await r.json().catch(() => ({} as { url?: string }));
      return j?.url as string | undefined;
    } catch {
      return undefined;
    }
  };

  const loadMessages = async (id: string) => {
    try {
      const qp = new URLSearchParams();
      qp.set("id", id);
      qp.set("limit", "100");
      const res = await fetch(`/api/chat/history?${qp.toString()}`, {
        credentials: "include",
      });
      const data = await res.json().catch(() => []);
      if (Array.isArray(data)) {
        const mapped: Message[] = await Promise.all(
          data.map(async (m: Record<string, unknown>) => {
            const senderRole = (m.senderRole as Message["senderRole"]) ??
              (String(m["sender_role"] ?? "user") as Message["senderRole"]);
            const type =
              String(m["contentType"] ?? m["content_type"] ?? "text") ===
                  "image"
                ? "image"
                : "text";
            let attachments: Attachment[] | undefined = undefined;
            const meta = (m["metadata"] ?? {}) as Record<string, unknown>;
            const atts = Array.isArray(meta["attachments"])
              ? (meta["attachments"] as unknown[]).map((a) =>
                a as Record<string, unknown>
              )
              : [];
            if (type === "image" && atts.length > 0) {
              const a0 = atts[0];
              const path = String(a0["path"] ?? "");
              const filename = typeof a0["filename"] === "string"
                ? String(a0["filename"])
                : undefined;
              const mime = typeof a0["mime"] === "string"
                ? String(a0["mime"])
                : undefined;
              const url = path ? await signUrl(path, id) : undefined;
              attachments = [{ path, filename, mime, url }];
            }
            return {
              id: String(m.id ?? crypto.randomUUID()),
              senderRole,
              content: String(m.content ?? ""),
              createdAt: String(m.createdAt ?? m["created_at"] ?? ""),
              type,
              attachments,
            } as Message;
          }),
        );
        setMessages(mapped);
      }
    } catch {
      // noop
    }
  };

  useEffect(() => {
    void loadConversations({ silent: true });
  }, [
    filters.archived,
    filters.status,
    filters.userEmail,
    filters.pinned,
    filters.assigned,
    filters.q,
    limit,
  ]);

  useEffect(() => {
    if (selectedId) void loadMessages(selectedId);
  }, [selectedId]);

  // Realtime via SSE (com fallback para polling)
  useEffect(() => {
    try {
      if (sseRef.current) {
        try {
          sseRef.current.close();
        } catch {
          /* noop */
        }
      }
      const es = new EventSource("/api/admin/chat/stream");
      es.onopen = () => {/* conectado */};
      es.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(ev.data) as {
            type: string;
            data: Record<string, unknown>;
          };
          if (parsed.type?.startsWith("conversation.")) {
            const d = parsed.data;
            if (!d?.id) return;
            const id = String(d.id);
            const createdByUserId = d.createdByUserId
              ? String(d.createdByUserId)
              : undefined;
            setItems((arr) => {
              const exists = arr.some((x) => x.id === id);
              if (parsed.type === "conversation.deleted") {
                return arr.filter((x) => x.id !== id);
              }
              const patch: Partial<ConversationItem> = {
                title: (d.title as string | null) ?? undefined,
                status: (d.status as Status | undefined),
                pinned: (d.pinned as boolean | undefined),
                archived: (d.archived as boolean | undefined),
                assignedAgentId:
                  (d.assignedAgentId as string | null | undefined),
                lastMessageAt: (d.lastMessageAt as string | null | undefined),
              };
              const next = exists
                ? arr.map((x) => (x.id === id ? { ...x, ...patch } : x))
                : [{ id, ...patch } as ConversationItem, ...arr];
              next.sort((a, b) => {
                if ((a.pinned ? 1 : 0) !== (b.pinned ? 1 : 0)) {
                  return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
                }
                const at = new Date(a.lastMessageAt ?? a.createdAt ?? 0)
                  .getTime();
                const bt = new Date(b.lastMessageAt ?? b.createdAt ?? 0)
                  .getTime();
                return bt - at;
              });
              return next;
            });
            // Resolve e aplica título (nome/email) do criador se ainda não houver
            if (createdByUserId) {
              (async () => {
                try {
                  const r = await fetch(
                    `/api/admin/user?id=${encodeURIComponent(createdByUserId)}`,
                    { credentials: "include" },
                  );
                  const u = await r.json().catch(() => ({}));
                  if (r.ok) {
                    const display = (String(u.name ?? "").trim()) ||
                      String(u.email ?? "");
                    if (display) {
                      setItems((arr) =>
                        arr.map((x) =>
                          x.id === id
                            ? ({
                              ...x,
                              title: x.title && x.title.trim()
                                ? x.title
                                : display,
                            })
                            : x
                        )
                      );
                    }
                  }
                } catch { /* noop */ }
              })();
            }
          }
          if (parsed.type === "message.created") {
            const d = parsed.data;
            const cid = String(d.conversationId ?? "");
            if (!cid) return;
            setItems((arr) => {
              const next = arr.map((x) => {
                if (x.id !== cid) return x;
                const updated = {
                  ...x,
                  lastMessageAt: String(
                    d.createdAt ?? new Date().toISOString(),
                  ),
                  description: String(d.content ?? x.description ?? ""),
                } as ConversationItem;
                // Se o título está vazio/indefinido, usa o conteúdo da primeira mensagem como título provisório
                const currentTitle = (x.title ?? "").trim();
                if (!currentTitle) {
                  updated.title = String(d.content ?? "Conversa");
                }
                return updated;
              });
              next.sort((a, b) => {
                if ((a.pinned ? 1 : 0) !== (b.pinned ? 1 : 0)) {
                  return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
                }
                const at = new Date(a.lastMessageAt ?? a.createdAt ?? 0)
                  .getTime();
                const bt = new Date(b.lastMessageAt ?? b.createdAt ?? 0)
                  .getTime();
                return bt - at;
              });
              return next;
            });
            if (selectedId && cid === selectedId) {
              (async () => {
                const senderRole = String(
                  d.senderRole ?? "user",
                ) as Message["senderRole"];
                const type =
                  String(d["contentType"] ?? d["content_type"] ?? "text") ===
                      "image"
                    ? "image"
                    : "text";
                let attachments: Attachment[] | undefined = undefined;
                const meta = (d["metadata"] ?? {}) as Record<string, unknown>;
                const atts = Array.isArray(meta["attachments"])
                  ? (meta["attachments"] as unknown[]).map((a) =>
                    a as Record<string, unknown>
                  )
                  : [];
                if (type === "image" && atts.length > 0) {
                  const a0 = atts[0];
                  const path = String(a0["path"] ?? "");
                  const filename = typeof a0["filename"] === "string"
                    ? String(a0["filename"])
                    : undefined;
                  const mime = typeof a0["mime"] === "string"
                    ? String(a0["mime"])
                    : undefined;
                  const url = path ? await signUrl(path, cid) : undefined;
                  attachments = [{ path, filename, mime, url }];
                }
                setMessages((arr) => [
                  ...arr,
                  {
                    id: String(d.id ?? crypto.randomUUID()),
                    senderRole,
                    content: String(d.content ?? ""),
                    createdAt: String(d.createdAt ?? new Date().toISOString()),
                    type,
                    attachments,
                  },
                ]);
              })();
            }
          }
          if (parsed.type === "typing") {
            const d = parsed.data as {
              conversationId: string;
              email?: string | null;
              typing: boolean;
            };
            if (!selectedId || d.conversationId !== selectedId) return;
            // Não exibe "Digitando..." para o próprio atendente
            if (d.email && user?.email && d.email === user.email) return;
            const key = d.email ?? "anon";
            setTypingUsers((prev) => {
              const next = { ...prev };
              if (d.typing) next[key] = Date.now();
              else delete next[key];
              return next;
            });
            setTimeout(() => {
              setTypingUsers((prev) => {
                const now = Date.now();
                const n = { ...prev } as Record<string, number>;
                for (const [k, t] of Object.entries(n)) {
                  if (now - (t as number) > 2000) delete n[k];
                }
                return n;
              });
            }, 2100);
          }
          if (parsed.type === "presence.update") {
            const d = parsed.data as {
              conversationId: string;
              users: Array<{ userId?: string | null; email?: string | null }>;
            };
            if (!selectedId || d.conversationId !== selectedId) return;
            setPresentUsers(d.users);
          }
        } catch {
          /* noop */
        }
      };
      es.onerror = () => {
        if (pollRef.current) clearInterval(pollRef.current);
        pollRef.current = setInterval(() => {
          void loadConversations({ silent: true });
          if (selectedId) void loadMessages(selectedId);
        }, 5000) as unknown as number;
      };
      sseRef.current = es;
    } catch {
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = setInterval(() => {
        void loadConversations({ silent: true });
        if (selectedId) void loadMessages(selectedId);
      }, 5000) as unknown as number;
    }
    return () => {
      try {
        sseRef.current?.close();
      } catch {
        /* noop */
      }
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [selectedId]);

  const selected = useMemo(
    () => items.find((i) => i.id === selectedId) ?? null,
    [items, selectedId],
  );

  // Unread indicators
  const lastSeenKey = (id: string) => `admin.chat.lastSeen:${id}`;
  const markSeen = (id: string) => {
    const nowIso = new Date().toISOString();
    try {
      localStorage.setItem(lastSeenKey(id), nowIso);
    } catch {
      /* noop */
    }
    // Atualiza estado local com leitura do servidor (imediata)
    setItems((arr) =>
      arr.map((x) => x.id === id ? { ...x, readAt: nowIso } : x)
    );
  };
  const hasUnread = (it: ConversationItem): boolean => {
    if (!it.lastMessageAt) return false;
    const lm = new Date(it.lastMessageAt).getTime();
    if (it.readAt) {
      const ra = new Date(it.readAt).getTime();
      return lm > ra;
    }
    try {
      const v = localStorage.getItem(lastSeenKey(it.id));
      if (!v) return true;
      return lm > new Date(v).getTime();
    } catch {
      return true;
    }
  };

  const send = async () => {
    if (!selectedId || sending) return;
    const content = text.trim();
    setSending(true);
    try {
      if (files.length > 0) {
        // Envia anexos como agente; usa o texto como legenda (caption) se houver
        for (const f of files) {
          const fd = new FormData();
          fd.set("file", f, f.name);
          fd.set("conversationId", selectedId);
          if (content) fd.set("caption", content);
          fd.set("role", "agent");
          const up = await fetch("/api/chat/upload", {
            method: "POST",
            body: fd,
            credentials: "include",
          });
          if (!up.ok) {
            // se falhar um, continua para o próximo
            continue;
          }
        }
        // Limpa legenda e anexos após o envio
        setText("");
        setFiles([]);
        try {
          if (fileInputRef.current) fileInputRef.current.value = "";
        } catch { /* noop */ }
        await loadMessages(selectedId);
        try {
          textRef.current?.focus();
        } catch { /* noop */ }
      } else {
        if (!content) {
          setSending(false);
          return;
        }
        const res = await fetch(`/api/admin/chat/send`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ conversationId: selectedId, content }),
        });
        if (!res.ok) throw new Error("Falha ao enviar");
        setText("");
        await loadMessages(selectedId);
        try {
          textRef.current?.focus();
        } catch { /* noop */ }
      }
    } catch {
      try {
        setText((t) => (t && t.length > 0 ? t : content));
        textRef.current?.focus();
      } catch { /* noop */ }
    } finally {
      setSending(false);
    }
  };

  // Typing indicator: throttle events to backend
  const typingRef = useRef<{ active: boolean; timer: number | null }>({
    active: false,
    timer: null,
  });
  const sendTyping = (isTyping: boolean) => {
    if (!selectedId) return;
    try {
      fetch("/api/admin/chat/typing", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ conversationId: selectedId, typing: isTyping }),
      });
    } catch {
      /* noop */
    }
  };
  const onType = () => {
    if (!selectedId) return;
    if (!typingRef.current.active) {
      typingRef.current.active = true;
      sendTyping(true);
    }
    if (typingRef.current.timer) clearTimeout(typingRef.current.timer);
    typingRef.current.timer = setTimeout(() => {
      typingRef.current.active = false;
      sendTyping(false);
    }, 1500) as unknown as number;
  };

  // Presence join/leave
  useEffect(() => {
    if (!selectedId) return;
    try {
      fetch("/api/admin/chat/presence", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ conversationId: selectedId, action: "join" }),
      });
    } catch {
      /* noop */
    }
    return () => {
      try {
        fetch("/api/admin/chat/presence", {
          method: "POST",
          headers: { "content-type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ conversationId: selectedId, action: "leave" }),
        });
      } catch {
        /* noop */
      }
    };
  }, [selectedId]);

  // Tags persistentes
  const addTag = async (id: string, tag: string) => {
    const t = tag.trim();
    if (!t) return;
    const conv = items.find((x) => x.id === id);
    const current = conv?.tags ?? [];
    if (current.includes(t)) return;
    const next = [...current, t];
    const ok = await patchConversation(id, { tags: next });
    if (ok) {
      setItems((arr) =>
        arr.map((x) => (x.id === id ? { ...x, tags: next } : x))
      );
    }
  };
  const removeTag = async (id: string, tag: string) => {
    const conv = items.find((x) => x.id === id);
    const next = (conv?.tags ?? []).filter((x) => x !== tag);
    const ok = await patchConversation(id, { tags: next });
    if (ok) {
      setItems((arr) =>
        arr.map((x) => (x.id === id ? { ...x, tags: next } : x))
      );
    }
  };

  // Metrics helpers
  const counts = useMemo(() => {
    const total = items.length;
    const pinned = items.reduce((n, x) => n + (x.pinned ? 1 : 0), 0);
    const open = items.reduce((n, x) => n + (x.status === "open" ? 1 : 0), 0);
    const pending = items.reduce(
      (n, x) => n + (x.status === "pending" ? 1 : 0),
      0,
    );
    const closed = items.reduce(
      (n, x) => n + (x.status === "closed" ? 1 : 0),
      0,
    );
    const avgMinsSinceLast = (() => {
      const now = Date.now();
      const vals = items
        .map((
          x,
        ) => (x.lastMessageAt
          ? (now - new Date(x.lastMessageAt).getTime()) / 60000
          : null)
        )
        .filter((v): v is number => typeof v === "number");
      if (vals.length === 0) return 0;
      return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    })();
    return { total, pinned, open, pending, closed, avgMinsSinceLast };
  }, [items]);

  const selectedAvgResponseMins = useMemo(() => {
    if (!messages || messages.length === 0) return 0;
    const times: number[] = [];
    for (let i = 0; i < messages.length; i++) {
      const m = messages[i];
      if (m.senderRole === "user") {
        const t0 = new Date(m.createdAt).getTime();
        const next = messages.slice(i + 1).find((z) =>
          z.senderRole === "agent"
        );
        if (next) {
          const t1 = new Date(next.createdAt).getTime();
          const diffMins = Math.max(0, Math.round((t1 - t0) / 60000));
          times.push(diffMins);
        }
      }
    }
    if (times.length === 0) return 0;
    return Math.round(times.reduce((a, b) => a + b, 0) / times.length);
  }, [messages]);

  // Bulk actions
  const bulkSelectedIds = useMemo(
    () => Object.entries(bulk).filter(([, v]) => v).map(([k]) => k),
    [bulk],
  );
  const bulkToggle = (id: string) => setBulk((b) => ({ ...b, [id]: !b[id] }));
  const bulkClear = () => setBulk({});
  const bulkPin = async (value: boolean) => {
    await Promise.all(
      bulkSelectedIds.map((id) => patchConversation(id, { pinned: value })),
    );
    setItems((arr) =>
      arr.map((
        x,
      ) => (bulkSelectedIds.includes(x.id) ? { ...x, pinned: value } : x))
    );
    bulkClear();
  };
  const bulkArchive = async () => {
    await Promise.all(
      bulkSelectedIds.map((id) => patchConversation(id, { archived: true })),
    );
    setItems((arr) => arr.filter((x) => !bulkSelectedIds.includes(x.id)));
    bulkClear();
  };
  const bulkUnassign = async () => {
    await Promise.all(
      bulkSelectedIds.map((id) => patchConversation(id, { assigned: "none" })),
    );
    setItems((arr) =>
      arr.map((
        x,
      ) => (bulkSelectedIds.includes(x.id)
        ? { ...x, assignedAgentId: null }
        : x)
      )
    );
    bulkClear();
  };

  // Export helpers
  const download = (filename: string, content: Blob) => {
    const url = URL.createObjectURL(content);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  const exportListCsv = () => {
    const rows = [
      [
        "id",
        "title",
        "status",
        "pinned",
        "archived",
        "lastMessageAt",
        "assignedAgentId",
      ],
      ...items
        .map((x) => [
          x.id,
          x.title ?? "",
          x.status ?? "",
          String(Boolean(x.pinned)),
          String(Boolean(x.archived)),
          x.lastMessageAt ?? "",
          x.assignedAgentId ?? "",
        ])
        .map((arr) => arr.map((v) => String(v).replaceAll('"', '""'))),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v}` + `"`).join(",")).join(
      "\n",
    );
    download(
      `conversas_${Date.now()}.csv`,
      new Blob([csv], { type: "text/csv" }),
    );
  };
  const exportThread = (fmt: "json" | "csv") => {
    if (!selectedId) return;
    setExporting(true);
    try {
      if (fmt === "json") {
        download(
          `conversa_${selectedId}.json`,
          new Blob([JSON.stringify(messages, null, 2)], {
            type: "application/json",
          }),
        );
      } else {
        const rows = [
          ["id", "senderRole", "content", "createdAt"],
          ...messages.map((m) => [
            m.id,
            m.senderRole,
            m.content.replaceAll('"', '""'),
            m.createdAt,
          ]),
        ];
        const csv = rows.map((r) => r.map((v) => `"${v}` + `"`).join(",")).join(
          "\n",
        );
        download(
          `conversa_${selectedId}.csv`,
          new Blob([csv], { type: "text/csv" }),
        );
      }
    } finally {
      setExporting(false);
    }
  };

  const patchConversation = async (
    id: string,
    payload: Record<string, unknown>,
  ) => {
    const res = await fetch(
      `/api/admin/chat/conversations?id=${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      },
    );
    return res.ok;
  };

  const togglePin = async (it: ConversationItem) => {
    const ok = await patchConversation(it.id, { pinned: !it.pinned });
    if (ok) {
      setItems((arr) =>
        arr.map((x) => (x.id === it.id ? { ...x, pinned: !x.pinned } : x))
      );
    }
  };
  const archive = async (it: ConversationItem) => {
    const ok = await patchConversation(it.id, { archived: true });
    if (ok) setItems((arr) => arr.filter((x) => x.id !== it.id));
  };
  const unarchive = async (it: ConversationItem) => {
    const ok = await patchConversation(it.id, { archived: false });
    if (ok) setItems((arr) => arr.filter((x) => x.id !== it.id));
  };
  const updateStatus = async (it: ConversationItem, status: Status) => {
    const ok = await patchConversation(it.id, { status });
    if (ok) {
      setItems((arr) =>
        arr.map((x) => (x.id === it.id ? { ...x, status } : x))
      );
    }
  };
  const rename = async (it: ConversationItem, title: string) => {
    const ok = await patchConversation(it.id, { title });
    if (ok) {
      setItems((arr) => arr.map((x) => (x.id === it.id ? { ...x, title } : x)));
    }
  };
  const assignToMe = async (it: ConversationItem) => {
    const ok = await patchConversation(it.id, { assigned: "me" });
    if (ok) {
      setItems((arr) =>
        arr.map((x) => (x.id === it.id ? { ...x, assignedAgentId: "me" } : x))
      );
    }
  };
  const unassign = async (it: ConversationItem) => {
    const ok = await patchConversation(it.id, { assigned: "none" });
    if (ok) {
      setItems((arr) =>
        arr.map((x) => (x.id === it.id ? { ...x, assignedAgentId: null } : x))
      );
    }
  };

  // Removido polling permanente; fallback já é gerenciado no onerror do SSE

  return (
    <div class="grid h-full min-h-0 w-full grid-cols-12 gap-4">
      {/* Coluna 1: Estatísticas */}
      <aside class="col-span-3 flex h-full min-h-0 flex-col border-r border-base-200">
        <div class="flex items-center justify-between p-3">
          <div class="text-sm font-semibold text-base-content/70">
            Estatísticas
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2 px-3 pb-3 text-xs">
          <div class="rounded-lg border border-base-200 p-2">
            <div class="text-base-content/60">Total</div>
            <div class="text-base-content font-semibold">{counts.total}</div>
          </div>
          <div class="rounded-lg border border-base-200 p-2">
            <div class="text-base-content/60">Fixados</div>
            <div class="text-base-content font-semibold">{counts.pinned}</div>
          </div>
          <div class="rounded-lg border border-base-200 p-2">
            <div class="text-base-content/60">Abertos</div>
            <div class="text-base-content font-semibold">{counts.open}</div>
          </div>
          <div class="rounded-lg border border-base-200 p-2">
            <div class="text-base-content/60">Pendentes</div>
            <div class="text-base-content font-semibold">{counts.pending}</div>
          </div>
          <div class="col-span-2 rounded-lg border border-base-200 p-2">
            <div class="text-base-content/60">Média min. desde última msg</div>
            <div class="text-base-content font-semibold">
              {counts.avgMinsSinceLast}
            </div>
          </div>
        </div>
        {/* Filtros */}
        <div class="px-3 pb-2 mt-3 md:mt-4">
          <div class="mb-2 text-sm font-semibold text-base-content/70">
            Filtros
          </div>
          <input
            type="text"
            class="w-full rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm"
            placeholder="Buscar por titulo, e-mail, tags ou data"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const target = e.currentTarget as HTMLInputElement;
                const raw = (target.value || "").trim();
                const looksEmail = /.+@.+\..+/.test(raw);
                setFilters((f) => ({
                  ...f,
                  userEmail: looksEmail ? raw : undefined,
                  q: looksEmail ? undefined : raw || undefined,
                }));
              }
            }}
            onInput={(e) => {
              const v = (e.currentTarget as HTMLInputElement).value;
              if (!v || !v.trim()) {
                setFilters((f) => ({
                  ...f,
                  userEmail: undefined,
                  q: undefined,
                }));
              }
            }}
          />
        </div>
        <div class="px-3 pb-2 flex items-center gap-2 text-xs text-base-content/70">
          <label class="flex items-center gap-1">
            <input
              type="checkbox"
              checked={filters.archived}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  archived: e.currentTarget.checked,
                }))}
            />{" "}
            Arquivados
          </label>
          <label class="flex items-center gap-1">
            <input
              type="checkbox"
              checked={Boolean(filters.pinned)}
              onChange={(e) =>
                setFilters((f) => ({ ...f, pinned: e.currentTarget.checked }))}
            />{" "}
            Fixados
          </label>
          <select
            class="ml-auto rounded-md border border-base-300 bg-base-100 px-2 py-1"
            value={filters.status}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                status: (e.currentTarget.value as "all" | Status),
              }))}
          >
            <option value="all">Todos</option>
            <option value="open">Abertos</option>
            <option value="pending">Pendentes</option>
            <option value="closed">Fechados</option>
          </select>
        </div>
        <div class="px-3 pb-2 flex items-center gap-2 text-xs text-base-content/70">
          <span>Responsável:</span>
          <select
            class="rounded-md border border-base-300 bg-base-100 px-2 py-1"
            value={filters.assigned}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                assigned: (e.currentTarget.value as "all" | "me" | "none"),
              }))}
          >
            <option value="all">Todos</option>
            <option value="me">Eu</option>
            <option value="none">Ninguém</option>
          </select>
        </div>
        {/* Ferramentas (lista e por conversa selecionada) */}
        <div class="px-3 pb-3 mt-4 md:mt-6">
          <div class="mb-2 text-sm font-semibold text-base-content/70">
            Ferramentas
          </div>
          {/* Ferramentas gerais da lista */}
          <div class="mb-2 flex items-center gap-2 text-xs">
            <button
              type="button"
              class={`rounded-md border border-base-300 px-2 py-1 hover:bg-base-200 ${
                selectMode ? "text-black" : ""
              }`}
              style={selectMode
                ? {
                  backgroundImage:
                    "linear-gradient(135deg, #FFDA1F 0%, #FFDA1F 100%)",
                }
                : undefined}
              onClick={() => setSelectMode((v) => !v)}
              title="Selecionar"
            >
              Selecionar
            </button>
            <button
              type="button"
              class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
              onClick={() => exportListCsv()}
              disabled={exporting}
            >
              Exportar lista (CSV)
            </button>
            <button
              type="button"
              class="ml-auto rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
              onClick={() => setLimit((n) => n + 30)}
            >
              Carregar mais
            </button>
          </div>
          {/* Sem rótulo quando nenhuma conversa selecionada */}
          {selected && (
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
                onClick={() => exportThread("json")}
                disabled={exporting}
              >
                Exportar JSON
              </button>
              <button
                type="button"
                class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
                onClick={() => exportThread("csv")}
                disabled={exporting}
              >
                Exportar CSV
              </button>
              <button
                type="button"
                class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
                onClick={() =>
                  void updateStatus(
                    selected,
                    selected.status === "closed" ? "open" : "closed",
                  )}
              >
                {selected.status === "closed" ? "Abrir" : "Fechar"}
              </button>
              {!selected.assignedAgentId && (
                <button
                  type="button"
                  class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
                  onClick={() => void assignToMe(selected)}
                >
                  Atribuir a mim
                </button>
              )}
              {selected.assignedAgentId && (
                <button
                  type="button"
                  class="rounded-md border border-base-300 px-2 py-1 hover:bg-base-200"
                  onClick={() => void unassign(selected)}
                >
                  Remover atribuição
                </button>
              )}
            </div>
          )}
        </div>
      </aside>
      {/* Coluna 2: Conversas e filtros */}
      <aside class="col-span-4 flex h-full min-h-0 flex-col border-r border-base-200">
        <div class="sticky top-0 z-10 flex items-center justify-between border-b border-base-200 bg-base-100 p-3">
          <div class="text-sm font-semibold text-base-content/70">
            Conversas
          </div>
          <button
            type="button"
            class="h-9 w-9 rounded-lg text-base-content/70 hover:bg-base-200"
            title="Recarregar"
            onClick={() => void loadConversations({ silent: true })}
          >
            <span
              class={`fa-solid fa-rotate-right ${refreshing ? "fa-spin" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Bulk actions bar (sem contador; contador foi movido ao footer) */}
        {bulkSelectedIds.length > 0 && (
          <div class="mx-3 mb-2 rounded-lg border border-base-200 bg-base-100 p-2 text-xs">
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="rounded-md px-2 py-1 hover:bg-base-200"
                onClick={() => void bulkPin(true)}
              >
                Fixar
              </button>
              <button
                type="button"
                class="rounded-md px-2 py-1 hover:bg-base-200"
                onClick={() => void bulkPin(false)}
              >
                Desafixar
              </button>
              <button
                type="button"
                class="rounded-md px-2 py-1 hover:bg-base-200"
                onClick={() => void bulkArchive()}
              >
                Arquivar
              </button>
              <button
                type="button"
                class="rounded-md px-2 py-1 hover:bg-base-200"
                onClick={() => void bulkUnassign()}
              >
                Remover atribuição
              </button>
              <button
                type="button"
                class="ml-auto rounded-md px-2 py-1 hover:bg-base-200"
                onClick={() => bulkClear()}
              >
                Limpar
              </button>
            </div>
          </div>
        )}
        <div class="flex-1 min-h-0 overflow-auto px-3 pb-3">
          {/* indicador de atualização agora é apenas o ícone girando no cabeçalho */}
          {!loading && items.length === 0 && (
            <div class="px-2 py-2 text-sm">Nenhuma conversa</div>
          )}

          <ul class="space-y-2">
            {items.map((it) => (
              <li>
                <div class="flex items-stretch gap-2">
                  {selectMode && (
                    <div class="flex items-center pl-1">
                      <input
                        type="checkbox"
                        checked={Boolean(bulk[it.id])}
                        onChange={() => bulkToggle(it.id)}
                        onClick={(e) => e.stopPropagation()}
                        onMouseDown={(e) => e.stopPropagation()}
                        aria-label="Selecionar"
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    class={`flex-1 rounded-lg px-3 py-2 text-left hover:bg-base-200/60 ${
                      selectedId === it.id ? "bg-base-200/60" : ""
                    }`}
                    onClick={() => {
                      setSelectedId(it.id);
                      markSeen(it.id);
                      try {
                        fetch("/api/admin/chat/reads", {
                          method: "POST",
                          headers: { "content-type": "application/json" },
                          credentials: "include",
                          body: JSON.stringify({ conversationId: it.id }),
                        });
                      } catch {
                        /* noop */
                      }
                    }}
                  >
                    <div class="flex items-center justify-between">
                      <div class="flex items-center gap-2">
                        {hasUnread(it) && (
                          <span class="h-2 w-2 rounded-full bg-sky-500" />
                        )}
                        {it.pinned && (
                          <span
                            class="fa-solid fa-thumbtack text-base-content/60"
                            aria-hidden="true"
                          />
                        )}
                        <div
                          class="line-clamp-1 text-[15px] font-medium"
                          style={{
                            color: "#3B3B3B",
                            fontFamily: "'Roboto', sans-serif",
                          }}
                        >
                          {it.title ?? ""}
                        </div>
                      </div>
                      <div class="ml-2 text-xs text-base-content/60">
                        {it.lastMessageAt
                          ? new Date(it.lastMessageAt).toLocaleString()
                          : (it.createdAt
                            ? new Date(it.createdAt).toLocaleString()
                            : "")}
                      </div>
                    </div>
                    <div
                      class={`mt-1 text-xs ${
                        hasUnread(it)
                          ? "font-semibold text-base-content"
                          : "text-base-content/60"
                      }`}
                      style={{
                        display: "-webkit-box",
                        WebkitLineClamp: 3 as unknown as number,
                        WebkitBoxOrient: "vertical" as unknown as string,
                        overflow: "hidden",
                      }}
                    >
                      {it.description ?? ""}
                    </div>
                  </button>
                </div>
                {selectedId === it.id && (
                  <div class="mt-1 flex items-center gap-2 px-1">
                    <button
                      type="button"
                      class="rounded-md px-2 py-1 text-xs hover:bg-base-200"
                      onClick={() => void togglePin(it)}
                    >
                      {it.pinned ? "Desafixar" : "Fixar"}
                    </button>
                    {!it.archived && (
                      <button
                        type="button"
                        class="rounded-md px-2 py-1 text-xs hover:bg-base-200"
                        onClick={() => void archive(it)}
                      >
                        Arquivar
                      </button>
                    )}
                    {filters.archived && (
                      <button
                        type="button"
                        class="rounded-md px-2 py-1 text-xs hover:bg-base-200"
                        onClick={() => void unarchive(it)}
                      >
                        Desarquivar
                      </button>
                    )}
                    {!it.assignedAgentId && (
                      <button
                        type="button"
                        class="rounded-md px-2 py-1 text-xs hover:bg-base-200"
                        onClick={() => void assignToMe(it)}
                      >
                        Atribuir a mim
                      </button>
                    )}
                    {it.assignedAgentId && (
                      <button
                        type="button"
                        class="rounded-md px-2 py-1 text-xs hover:bg-base-200"
                        onClick={() => void unassign(it)}
                      >
                        Remover atribuição
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
        {/* Footer dinâmico com totalizadores (direita -> label antes do refresh) */}
        <div class="sticky bottom-0 z-10 flex items-center justify-end border-t border-base-200 bg-base-100 p-3 text-xs">
          <div class="text-base-content/70">
            {bulkSelectedIds.length > 0
              ? `Selecionados: ${bulkSelectedIds.length}`
              : `Total: ${items.length}`}
          </div>
        </div>
      </aside>

      {/* Coluna 3: Thread + Reply */}
      <section class="col-span-5 flex min-h-0 min-w-0 flex-col">
        {!selected && (
          <div class="m-auto text-base-content/60">Selecione uma conversa</div>
        )}
        {selected && (
          <>
            {/* Header and details */}
            <div class="flex items-center justify-between border-b border-base-200 px-4 py-2">
              <div class="flex items-center gap-2">
                <input
                  class="rounded-md border border-base-300 bg-base-100 px-2 py-1 text-sm"
                  value={selected.title ?? ""}
                  placeholder="Título"
                  onInput={(e) =>
                    setItems((arr) =>
                      arr.map((x) =>
                        x.id === selected.id
                          ? {
                            ...x,
                            title: (e.currentTarget as HTMLInputElement).value,
                          }
                          : x
                      )
                    )}
                  onBlur={(e) =>
                    void rename(
                      selected,
                      (e.currentTarget as HTMLInputElement).value,
                    )}
                />
                {/* Ações movidas para "Ferramentas" na Coluna 1 */}
              </div>
              <div class="flex items-center gap-3 text-xs">
                <div class="text-base-content/60">
                  Online: {presentUsers.length}
                </div>
                {Object.keys(typingUsers).length > 0 && (
                  <div class="flex items-center gap-1 text-amber-600">
                    <span class="fa-solid fa-keyboard" aria-hidden="true" />
                    <span>Digitando...</span>
                  </div>
                )}
              </div>
              <div class="flex items-center gap-2 text-xs">
                <span class="text-base-content/60">
                  Média resp.: {selectedAvgResponseMins} min
                </span>
              </div>
            </div>
            {/* Messages */}
            <div class="flex-1 min-h-0 overflow-auto px-4 py-3">
              <div class="mx-auto max-w-3xl">
                <div class="flex flex-col gap-3">
                  {messages.map((m) => (
                    <div
                      class={`flex ${
                        m.senderRole === "user"
                          ? "justify-start"
                          : "justify-end"
                      }`}
                    >
                      {m.type === "image" && m.attachments &&
                          m.attachments.length > 0
                        ? (() => {
                          const a = m.attachments![0];
                          const isAgent = m.senderRole !== "user";
                          const bubbleStyle = isAgent
                            ? ({
                              backgroundColor: "#1D293D",
                              color: "#DCFCE7",
                            } as const)
                            : ({
                              backgroundColor: "#E5E7EB",
                              color: "#111827",
                            } as const);
                          const borderColor = isAgent ? "#DCFCE7" : "#111827";
                          return (
                            <div
                              class="w-fit max-w-[50%] rounded-2xl px-3 py-2 text-sm"
                              style={bubbleStyle}
                            >
                              {a.url
                                ? (
                                  <img
                                    src={a.url}
                                    alt={a.filename || "imagem"}
                                    class="rounded-lg block"
                                    style={{
                                      border: `2px solid ${borderColor}`,
                                      width: "100%",
                                      height: "auto",
                                    }}
                                  />
                                )
                                : (
                                  <div
                                    class="w-48 h-32 rounded-lg"
                                    style={{
                                      backgroundColor: isAgent
                                        ? "#0F172A"
                                        : "#E5E7EB",
                                      border: `2px dashed ${borderColor}`,
                                    }}
                                  />
                                )}
                              <div class="mt-1 text-xs opacity-80">
                                {a.filename || m.content || "Arquivo"}
                              </div>
                              {a.url && (
                                <div class="mt-1">
                                  <button
                                    type="button"
                                    class="inline-flex items-center justify-center rounded-md px-2 py-1 text-xs hover:opacity-90"
                                    title="Baixar"
                                    onClick={async () => {
                                      try {
                                        const res = await fetch(a.url!);
                                        if (!res.ok) return;
                                        const blob = await res.blob();
                                        const blobUrl = URL.createObjectURL(
                                          blob,
                                        );
                                        const link = document.createElement(
                                          "a",
                                        );
                                        link.href = blobUrl;
                                        link.download = a.filename ||
                                          "download";
                                        document.body.appendChild(link);
                                        link.click();
                                        link.remove();
                                        setTimeout(
                                          () => URL.revokeObjectURL(blobUrl),
                                          0,
                                        );
                                      } catch { /* noop */ }
                                    }}
                                  >
                                    <span
                                      class="fa-solid fa-download"
                                      aria-hidden="true"
                                    />
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })()
                        : (m.senderRole === "user"
                          ? (
                            <div class="max-w-[85%] rounded-2xl bg-base-200 px-3 py-2 text-sm text-base-content">
                              {m.content}
                            </div>
                          )
                          : (
                            <div
                              class="max-w-[85%] rounded-2xl px-3 py-2 text-sm text-base-100"
                              style={{ backgroundColor: "#1D293D" }}
                            >
                              {m.content}
                            </div>
                          ))}
                    </div>
                  ))}
                  {Object.keys(typingUsers).length > 0 && (
                    <div class="flex justify-start">
                      <div class="max-w-[85%] rounded-2xl bg-base-200 px-3 py-2 text-sm text-base-content">
                        Digitando...
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            {/* Tags */}
            <div class="border-t border-base-200 px-4 py-2 text-xs">
              <div class="mx-auto flex max-w-3xl flex-wrap items-center gap-2">
                <span class="text-base-content/60">Tags:</span>
                {(selected.tags ?? []).map((t) => (
                  <span class="inline-flex items-center gap-1 rounded-md border border-base-300 px-2 py-0.5">
                    <span>{t}</span>
                    <button
                      type="button"
                      class="text-base-content/70 hover:text-base-content"
                      onClick={() => void removeTag(selected.id!, t)}
                    >
                      ×
                    </button>
                  </span>
                ))}
                <input
                  class="ml-2 w-40 rounded-md border border-base-300 bg-base-100 px-2 py-1"
                  placeholder="Adicionar tag e Enter"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const v = (e.currentTarget as HTMLInputElement).value;
                      void addTag(selected.id!, v);
                      (e.currentTarget as HTMLInputElement).value = "";
                    }
                  }}
                />
              </div>
            </div>
            {/* Reply */}
            <div class="border-t border-base-200 px-4 py-3">
              <div class="mx-auto flex max-w-3xl items-end gap-2">
                <button
                  type="button"
                  class="h-10 w-10 rounded-full text-base-content hover:bg-base-200"
                  title="Anexar imagem"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={sending}
                >
                  <span class="fa-solid fa-paperclip" aria-hidden="true" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  class="hidden"
                  onChange={(e) => {
                    const input = e.currentTarget as HTMLInputElement;
                    const list = input.files ? Array.from(input.files) : [];
                    setFiles(list);
                  }}
                />
                <textarea
                  ref={textRef}
                  class="min-h-[46px] w-full resize-none rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm text-base-content placeholder:text-base-content/50 focus:outline-none"
                  placeholder="Responder como agente"
                  value={text}
                  onInput={(e) => {
                    setText((e.currentTarget as HTMLTextAreaElement).value);
                    onType();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void send();
                    }
                  }}
                />
                <button
                  type="button"
                  class="h-10 w-10 rounded-full text-base-content hover:bg-base-200"
                  title="Enviar"
                  onClick={() => void send()}
                  disabled={sending}
                >
                  <span class="fa-solid fa-paper-plane" aria-hidden="true" />
                </button>
              </div>
              {files.length > 0 && (
                <div class="mx-auto mt-2 max-w-3xl px-1 text-left text-xs text-base-content/70">
                  <span class="mr-2 font-semibold">Anexo:</span>
                  {files.map((f) => f.name).join(", ")}
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
