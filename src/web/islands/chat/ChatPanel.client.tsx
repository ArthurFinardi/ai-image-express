import { useEffect, useRef, useState } from "preact/hooks";
import type { JSX } from "preact";

type Role = "user" | "assistant";
interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  createdAt?: string;
}

export interface ChatPanelProps {
  placeholder: string;
  attachLabel: string;
}

const uid = () => crypto.randomUUID ? crypto.randomUUID() : String(Date.now());

export default function ChatPanel(
  { placeholder, attachLabel }: ChatPanelProps,
) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);

  const scrollToEnd = () => {
    try {
      listRef.current?.scrollTo({
        top: listRef.current.scrollHeight,
        behavior: "smooth",
      });
    } catch {}
  };

  useEffect(() => scrollToEnd(), [messages.length]);

  const send = async () => {
    const content = text.trim();
    if (!content) return;
    setSending(true);
    setText("");
    const userMsg: ChatMessage = { id: uid(), role: "user", content };
    setMessages((arr) => [...arr, userMsg]);
    // placeholder assistant message
    const pendingId = uid();
    setMessages((
      arr,
    ) => [...arr, {
      id: pendingId,
      role: "assistant",
      content: "digitando...",
    }]);
    try {
      const res = await fetch("/api/chat/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ content }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(String(data?.error || "Falha ao enviar"));
      const replyContent = data?.assistant?.content || undefined;
      setMessages((arr) =>
        arr.map((m) =>
          m.id === pendingId ? { ...m, content: replyContent ?? m.content } : m
        )
      );
    } catch (_) {
      // mantém 'digitando...' como stub
    } finally {
      setSending(false);
    }
  };

  const onKeyDown = (e: JSX.TargetedKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void send();
    }
  };

  return (
    <section class="w-full max-w-5xl">
      <div
        ref={listRef}
        class="mb-4 max-h-[50vh] overflow-auto rounded-2xl border border-base-200 bg-base-100 p-4"
      >
        {messages.length === 0 && (
          <p class="text-center text-sm text-base-content/60">
            Comece a conversa digitando uma mensagem abaixo.
          </p>
        )}
        <div class="flex flex-col gap-3">
          {messages.map((m) => (
            <div
              class={`flex ${
                m.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                class={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                  m.role === "user"
                    ? "bg-primary text-primary-content"
                    : "bg-base-200 text-base-content"
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div
        class="rounded-3xl p-1 shadow-2xl"
        style={{
          backgroundImage:
            "linear-gradient(135deg, #FFFFFF 0%, #BEDBFF 35%, #7BF1A8 65%, #FFDA1F 100%)",
        }}
      >
        <div
          class="flex min-h-[8rem] flex-col gap-3 rounded-[calc(1.5rem-4px)] p-5"
          style={{
            backgroundColor: "var(--color-hero-surface)",
          }}
        >
          <div class="flex-1">
            <textarea
              class="h-full min-h-[5rem] w-full resize-none border-none bg-transparent text-base text-base-content placeholder:text-base-content/50 focus:outline-none focus:ring-0"
              placeholder={placeholder}
              value={text}
              onInput={(e) => setText((e.target as HTMLTextAreaElement).value)}
              onKeyDown={onKeyDown}
              disabled={sending}
            />
          </div>
          <div class="flex items-center justify-between">
            <button
              type="button"
              class="flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold"
              style={{
                backgroundColor: "#1D293D",
                color: "#DCFCE7",
                boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
              }}
            >
              <span class="fa-solid fa-paperclip" aria-hidden="true" />
              {attachLabel}
            </button>
            <button
              type="button"
              class="flex h-12 w-12 items-center justify-center rounded-full transition"
              style={{
                backgroundImage:
                  "linear-gradient(135deg, rgba(255, 218, 31, 0.4) 0%, rgba(255, 218, 31, 1) 100%)",
                color: "#333333",
                boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
              }}
              aria-label="Enviar"
              onClick={() => void send()}
              disabled={sending}
            >
              <span
                class="fa fa-arrow-up"
                style={{ color: "#333333" }}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
