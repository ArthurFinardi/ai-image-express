import { useEffect, useRef, useState } from "preact/hooks";
import type { JSX } from "preact";

type Role = "user" | "assistant";
type Attachment = {
  path: string;
  filename?: string;
  mime?: string;
  url?: string;
};
interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  createdAt?: string;
  type?: "text" | "image";
  attachments?: Attachment[];
}

const uid = () => crypto.randomUUID ? crypto.randomUUID() : String(Date.now());

export default function ChatMessages() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const listRef = useRef<HTMLDivElement | null>(null);
  const [_loading, setLoading] = useState(false);
  const convIdRef = useRef<string | null>(null);
  const typingRef = useRef<{ active: boolean; timer: number | null }>({
    active: false,
    timer: null,
  });
  const [agentTyping, setAgentTyping] = useState(false);
  const sseRef = useRef<EventSource | null>(null);

  const scrollToEnd = () => {
    try {
      listRef.current?.scrollTo({
        top: listRef.current.scrollHeight,
        behavior: "smooth",
      });
    } catch {
      /* noop */
    }
  };

  useEffect(() => scrollToEnd(), [messages.length]);

  // Permite resetar a UI do chat (nova conversa)
  useEffect(() => {
    const onReset = () => setMessages([]);
    globalThis.addEventListener("chat:reset", onReset);
    return () => globalThis.removeEventListener("chat:reset", onReset);
  }, []);

  // Abre SSE filtrado pela conversa para receber mensagens do agente e indicador de digitação
  const ensureSse = (id?: string | null) => {
    try {
      if (!id) return;
      if (sseRef.current) {
        try {
          sseRef.current.close();
        } catch { /* noop */ }
      }
      const es = new EventSource(
        `/api/chat/stream?id=${encodeURIComponent(id)}`,
      );
      es.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(ev.data) as {
            type: string;
            data: Record<string, unknown>;
          };
          if (parsed.type === "message.created") {
            const d = parsed.data;
            const role = String(d["senderRole"] ?? d["sender_role"] ?? "user");
            if (role === "agent" || role === "system") {
              const contentType = String(
                d["contentType"] ?? d["content_type"] ?? "text",
              );
              // extração de anexos de metadata
              const meta = (d["metadata"] ?? {}) as Record<string, unknown>;
              const atts =
                Array.isArray((meta as Record<string, unknown>)["attachments"])
                  ? ((meta as Record<string, unknown>)[
                    "attachments"
                  ] as unknown[])
                    .map((a) => a as Record<string, unknown>)
                    .map((a) => ({
                      path: String(a["path"] ?? ""),
                      filename: (typeof a["filename"] === "string")
                        ? String(a["filename"])
                        : undefined,
                      mime: (typeof a["mime"] === "string")
                        ? String(a["mime"])
                        : undefined,
                    }))
                    .filter((a) => a.path)
                  : [];

              const baseMsg: ChatMessage = {
                id: String(d["id"] ?? crypto.randomUUID()),
                role: "assistant",
                content: String(d["content"] ?? ""),
                createdAt: String(
                  d["createdAt"] ?? d["created_at"] ?? new Date().toISOString(),
                ),
                type: contentType === "image" ? "image" : "text",
                attachments: atts,
              };

              if (baseMsg.type === "image" && atts.length > 0) {
                // assinar URLs antes de renderizar
                const convId = convIdRef.current;
                const signOne = async (p: string) => {
                  const res = await fetch(
                    `/api/chat/attachments/${p}?conversationId=${
                      encodeURIComponent(convId ?? "")
                    }`,
                    { credentials: "include" },
                  );
                  const j = await res.json().catch(() => ({}));
                  return j?.url as string | undefined;
                };
                Promise.all(atts.map((a) => signOne(a.path))).then((urls) => {
                  setMessages((arr) => [
                    ...arr,
                    {
                      ...baseMsg,
                      attachments: atts.map((a, i) => ({ ...a, url: urls[i] })),
                    },
                  ]);
                }).catch(() => {
                  setMessages((arr) => [...arr, baseMsg]);
                });
              } else {
                setMessages((arr) => [...arr, baseMsg]);
              }
            }
          }
          if (parsed.type === "typing") {
            const d = parsed.data as {
              typing?: boolean;
              userId?: string | null;
              email?: string | null;
            };
            // No chat público, só exibir "Digitando..." quando for o atendente.
            // Eventos emitidos pelo usuário anônimo não possuem userId/email.
            const isAgent = Boolean(d.userId || d.email);
            if (!isAgent) return; // ignora o próprio "digitando" do cliente
            setAgentTyping(Boolean(d.typing));
            if (d.typing) setTimeout(() => setAgentTyping(false), 2100);
          }
        } catch { /* noop */ }
      };
      es.onerror = () => {
        try {
          es.close();
        } catch { /* noop */ }
      };
      sseRef.current = es;
    } catch { /* noop */ }
  };

  useEffect(() => {
    // Envio de "digitando" do usuário ao backend (admin verá em tempo real)
    const onTyping = () => {
      const id = convIdRef.current;
      if (!id) return; // só após ter conversa
      if (!typingRef.current.active) {
        typingRef.current.active = true;
        try {
          fetch("/api/chat/typing", {
            method: "POST",
            headers: { "content-type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ conversationId: id, typing: true }),
          });
        } catch { /* noop */ }
      }
      if (typingRef.current.timer) clearTimeout(typingRef.current.timer);
      typingRef.current.timer = setTimeout(() => {
        typingRef.current.active = false;
        try {
          fetch("/api/chat/typing", {
            method: "POST",
            headers: { "content-type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ conversationId: id, typing: false }),
          });
        } catch { /* noop */ }
      }, 1500) as unknown as number;
    };
    globalThis.addEventListener("chat:typing", onTyping as EventListener);
    return () =>
      globalThis.removeEventListener("chat:typing", onTyping as EventListener);
  }, []);

  useEffect(() => {
    const onSend = async (e: Event) => {
      const ev = e as CustomEvent<{ content?: string; files?: File[] }>;
      const raw = (ev.detail?.content ?? "").trim();
      const files = ev.detail?.files ?? [];
      const hasAttachment = files.length > 0;
      const content = raw ||
        (hasAttachment
          ? `Enviou ${files.length} arquivo${files.length > 1 ? "s" : ""}: ${
            files.map((f) => f.name).join(", ")
          }`
          : "");
      if (!content && !hasAttachment) return;

      // Se houver anexos, envia pelo endpoint de upload e não cria mensagem textual redundante
      if (hasAttachment) {
        // Garante que o layout do chat seja ativado imediatamente
        if ((messages?.length ?? 0) === 0) {
          try {
            globalThis.dispatchEvent(new CustomEvent("chat:started"));
          } catch { /* noop */ }
        }
        // Garante conversa se necessária enviando 1º upload
        for (const file of files) {
          const previewUrl = URL.createObjectURL(file);
          const fd = new FormData();
          fd.set("file", file, file.name);
          if (convIdRef.current) fd.set("conversationId", convIdRef.current);
          if (raw) fd.set("caption", raw);
          try {
            const res = await fetch("/api/chat/upload", {
              method: "POST",
              body: fd,
              credentials: "include",
            });
            const data = await res.json().catch(
              () => ({} as Record<string, unknown>),
            );
            if (!res.ok) continue;
            const convId = String(
              data["conversationId"] ?? convIdRef.current ?? "",
            );
            if (!convIdRef.current && convId) {
              convIdRef.current = convId;
              ensureSse(convIdRef.current);
            }
            const att = (data["attachment"] ?? {}) as {
              path?: string;
              filename?: string;
              mime?: string;
            };
            if (att?.path) {
              // assina URL para mostrar imediatamente (fallback: preview local)
              let signedUrl: string | undefined = undefined;
              try {
                const r = await fetch(
                  `/api/chat/attachments/${att.path}?conversationId=${
                    encodeURIComponent(convIdRef.current ?? "")
                  }`,
                  { credentials: "include" },
                );
                const j = await r.json().catch(() => ({} as { url?: string }));
                signedUrl = j?.url;
              } catch { /* noop */ }
              setMessages((arr) => [
                ...arr,
                {
                  id: uid(),
                  role: "user",
                  content: raw || att.filename || "Imagem",
                  type: "image",
                  attachments: [{
                    path: att.path!,
                    filename: att.filename,
                    mime: att.mime,
                    url: signedUrl ?? previewUrl,
                  }],
                },
              ]);
            }
          } catch { /* noop */ }
        }
        // Notifica início do chat se era vazio
        setMessages((arr) => {
          if (arr.length === 0) {
            try {
              globalThis.dispatchEvent(new CustomEvent("chat:started"));
            } catch { /* noop */ }
          }
          return arr;
        });
        return;
      }

      // Caso sem anexos: fluxo original de envio de texto
      const userMsg: ChatMessage = { id: uid(), role: "user", content };
      setMessages((arr) => {
        const next = [...arr, userMsg];
        if (arr.length === 0) {
          try {
            globalThis.dispatchEvent(new CustomEvent("chat:started"));
          } catch { /* noop */ }
        }
        return next;
      });

      try {
        const isFresh = (convIdRef.current === null) && (messages.length === 0);
        const res = await fetch("/api/chat/send", {
          method: "POST",
          headers: { "content-type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            content,
            conversationId: convIdRef.current ?? undefined,
            newConversation: isFresh,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(String(data?.error || "Falha ao enviar"));
        // armazena conversationId retornado (para chats anônimos não persistimos cookie)
        if (data?.conversationId && typeof data.conversationId === "string") {
          const wasFresh = isFresh || (convIdRef.current === null);
          convIdRef.current = data.conversationId;
          // inicia SSE assim que a conversa for criada
          ensureSse(convIdRef.current);
          // notifica sidebar de nova conversa criada (atualiza sem full refresh)
          if (wasFresh) {
            try {
              globalThis.dispatchEvent(
                new CustomEvent("chat:new-conversation", {
                  detail: {
                    conversationId: data.conversationId,
                    id: data.conversationId,
                    title: content,
                    timestamp: new Date().toISOString(),
                  },
                }),
              );
            } catch { /* noop */ }
          }
        }
      } catch (_) {
        // falha ao enviar: nenhuma alteração adicional; SSE não será iniciado
      }
    };
    globalThis.addEventListener("chat:send", onSend as EventListener);
    return () =>
      globalThis.removeEventListener("chat:send", onSend as EventListener);
  }, []);

  // Carrega histórico da conversa atual (cookie chat_cid)
  useEffect(() => {
    const fetchHistory = async (id?: string) => {
      setLoading(true);
      try {
        const qp = new URLSearchParams();
        if (id) qp.set("id", id);
        qp.set("limit", "50");
        const res = await fetch(`/api/chat/history?${qp.toString()}`, {
          credentials: "include",
        });
        if (!res.ok) throw new Error("histórico indisponível");
        const data = await res.json();
        if (Array.isArray(data)) {
          const convId = id ?? convIdRef.current ?? "";
          // mapeia e assina anexos quando necessário
          const mapped: ChatMessage[] = await Promise.all(
            data.map(async (m) => {
              const role: Role = m.senderRole === "user" ? "user" : "assistant";
              const type = (m.contentType === "image") ? "image" : "text";
              let attachments: Attachment[] | undefined = undefined;
              const meta = (m.metadata ?? {}) as Record<string, unknown>;
              const atts = Array.isArray(meta["attachments"])
                ? (meta["attachments"] as unknown[]).map((a) =>
                  a as Record<string, unknown>
                )
                : [];
              if (type === "image" && atts.length > 0) {
                const first = atts[0];
                const path = String(first["path"] ?? "");
                const filename = typeof first["filename"] === "string"
                  ? String(first["filename"])
                  : undefined;
                const mime = typeof first["mime"] === "string"
                  ? String(first["mime"])
                  : undefined;
                let url: string | undefined = undefined;
                if (path && convId) {
                  try {
                    const r = await fetch(
                      `/api/chat/attachments/${path}?conversationId=${
                        encodeURIComponent(convId)
                      }`,
                      { credentials: "include" },
                    );
                    const j = await r.json().catch(() => ({}));
                    url = j?.url as string | undefined;
                  } catch { /* noop */ }
                }
                attachments = [{ path, filename, mime, url }];
              }
              return {
                id: String(m.id ?? crypto.randomUUID()),
                role,
                content: String(m.content ?? ""),
                createdAt: String(m.createdAt ?? ""),
                type,
                attachments,
              } as ChatMessage;
            }),
          );
          setMessages(mapped);
          // inicia SSE para acompanhar tipo e novas mensagens do agente
          ensureSse(id);
          if (mapped.length > 0) {
            try {
              globalThis.dispatchEvent(new CustomEvent("chat:started"));
            } catch (_e) { /* noop */ }
          }
        }
      } catch (_) {
        // noop
      } finally {
        setLoading(false);
      }
    };

    // handler para carregar conversa específica
    const onLoad = (e: Event) => {
      const ev = e as CustomEvent<{ conversationId?: string }>;
      convIdRef.current = ev.detail?.conversationId ?? null;
      void fetchHistory(ev.detail?.conversationId);
      ensureSse(ev.detail?.conversationId ?? null);
    };

    // ao montar, tenta carregar a atual
    void fetchHistory();

    globalThis.addEventListener("chat:load", onLoad as EventListener);
    const onReset = () => {
      convIdRef.current = null;
      try {
        sseRef.current?.close();
      } catch { /* noop */ }
      setAgentTyping(false);
    };
    globalThis.addEventListener("chat:reset", onReset);
    return () => {
      globalThis.removeEventListener("chat:load", onLoad as EventListener);
      globalThis.removeEventListener("chat:reset", onReset);
    };
  }, []);

  if (messages.length === 0) return null;

  return (
    <section class="w-full flex-1">
      {/* estilos customizados da barra de rolagem */}
      <style>
        {`
        .chat-scroll { scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.35) transparent; }
        .chat-scroll::-webkit-scrollbar { width: 10px; }
        .chat-scroll::-webkit-scrollbar-track { background: transparent; }
        .chat-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,.35); border-radius: 9999px; }
      `}
      </style>
      {/* container de rolagem ocupando toda a largura da tela para a barra ficar na borda direita */}
      <div
        ref={listRef}
        class="chat-scroll overflow-auto bg-transparent"
        style={{
          height: "var(--chat-viewport, 50vh)",
          marginLeft:
            "calc(50% - 50vw + var(--chat-side-gap, 0px) - var(--chat-left-grow, 0px))",
          marginRight: "calc(50% - 50vw + var(--chat-side-gap, 0px))",
        }}
      >
        {/* conteúdo centralizado com largura máxima */}
        <div class="mx-auto w-full max-w-5xl">
          <div
            class="flex flex-col gap-3"
            style={{ paddingTop: "20px", paddingBottom: "200px" }}
          >
            {messages.map((m) => (
              <div
                class={`flex ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <MessageBubble
                  role={m.role}
                  content={m.content}
                  type={m.type}
                  attachments={m.attachments}
                />
              </div>
            ))}
            {agentTyping && (
              <div class="flex justify-start">
                <MessageBubble role="assistant" content="Digitando..." />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function MessageBubble(
  { role, content, type, attachments }: {
    role: Role;
    content: string;
    type?: "text" | "image";
    attachments?: Attachment[];
  },
) {
  const isUser = role === "user";
  const bubbleStyle: JSX.CSSProperties = isUser
    ? { backgroundColor: "#1D293D", color: "#DCFCE7" }
    : { backgroundColor: "#F3F4F6", color: "#111827" };

  if (type === "image" && attachments && attachments.length > 0) {
    const a = attachments[0];
    const borderColor = isUser ? "#DCFCE7" : "#111827";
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
                backgroundColor: isUser ? "#0F172A" : "#E5E7EB",
                border: `2px dashed ${borderColor}`,
              }}
            />
          )}
        <div class="mt-1 text-xs opacity-80">
          {a.filename || content || "Arquivo"}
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
                  const blobUrl = URL.createObjectURL(blob);
                  const link = document.createElement("a");
                  link.href = blobUrl;
                  link.download = a.filename || "download";
                  document.body.appendChild(link);
                  link.click();
                  link.remove();
                  setTimeout(() => URL.revokeObjectURL(blobUrl), 0);
                } catch { /* noop */ }
              }}
            >
              <span class="fa-solid fa-download" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    );
  }

  if (isUser) {
    return (
      <div
        class="max-w-[85%] rounded-2xl px-3 py-2 text-sm"
        style={bubbleStyle}
      >
        {content}
      </div>
    );
  }
  const nodes = renderMarkdownJSX(content);
  return (
    <div class="max-w-[85%] rounded-2xl px-3 py-2 text-sm" style={bubbleStyle}>
      {nodes.map((n, i) => <span key={i}>{n}</span>)}
    </div>
  );
}

function renderMarkdownJSX(src: string): Array<string | JSX.Element> {
  const out: Array<string | JSX.Element> = [];
  let last = 0;
  const linkRe = /\[([^\]]+)\]\((https?:[^)]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(src)) !== null) {
    if (m.index > last) out.push(...processInline(src.slice(last, m.index)));
    const text = m[1];
    const href = m[2];
    out.push(
      <a href={href} target="_blank" rel="noopener noreferrer">{text}</a>,
    );
    last = m.index + m[0].length;
  }
  if (last < src.length) out.push(...processInline(src.slice(last)));
  return out;
}

function processInline(s: string): Array<string | JSX.Element> {
  const parts: Array<string | JSX.Element> = [];
  const codeRe = /`([^`]+)`/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = codeRe.exec(s)) !== null) {
    if (m.index > last) parts.push(...processEmphasis(s.slice(last, m.index)));
    parts.push(<code>{m[1]}</code>);
    last = m.index + m[0].length;
  }
  if (last < s.length) parts.push(...processEmphasis(s.slice(last)));
  return parts;
}

function processEmphasis(s: string): Array<string | JSX.Element> {
  // bold **text** e itálico *text*
  const out: Array<string | JSX.Element> = [];
  const boldRe = /(\*\*[^*]+\*\*)/g;
  const italicRe = /(\*[^*]+\*)/g;
  const chunks = s.split(boldRe);
  for (const chunk of chunks) {
    if (/^\*\*[^*]+\*\*$/.test(chunk)) {
      out.push(<strong>{chunk.slice(2, -2)}</strong>);
    } else {
      const parts = chunk.split(italicRe);
      for (const p of parts) {
        if (/^\*[^*]+\*$/.test(p)) out.push(<em>{p.slice(1, -1)}</em>);
        else out.push(p);
      }
    }
  }
  return out;
}
