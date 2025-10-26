import { useEffect, useRef, useState } from "preact/hooks";
import type { JSX } from "preact";

export interface ChatPanelProps {
  placeholder: string;
  attachLabel: string;
}

export default function ChatPanel(
  { placeholder, attachLabel }: ChatPanelProps,
) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const textAreaRef = useRef<HTMLTextAreaElement | null>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const onStarted = () => setActive(true);
    const onReset = () => {
      setActive(false);
      try {
        setText("");
        setFiles([]);
        if (fileInputRef.current) fileInputRef.current.value = "";
      } catch {
        /* noop */
      }
    };
    globalThis.addEventListener("chat:started", onStarted);
    globalThis.addEventListener("chat:reset", onReset);
    return () => {
      globalThis.removeEventListener("chat:started", onStarted);
      globalThis.removeEventListener("chat:reset", onReset);
    };
  }, []);

  const send = () => {
    if (sending) return; // evita envios concorrentes
    const content = text.trim();
    const hasAttachment = files.length > 0;
    if (!content && !hasAttachment) return;
    setSending(true);
    setText("");
    // Cria conteúdo quando houver apenas anexo(s)
    const effectiveContent = content ||
      (hasAttachment
        ? `Enviou ${files.length} arquivo${files.length > 1 ? "s" : ""}: ${
          files.map((f) => f.name).join(", ")
        }`
        : "");
    // Dispara evento para o corpo do chat cuidar do envio e exibição
    try {
      globalThis.dispatchEvent(
        new CustomEvent("chat:send", {
          detail: { content: effectiveContent, files },
        }),
      );
    } catch {
      /* noop */
    }
    // limpa anexos após enviar
    setFiles([]);
    try {
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch {
      /* noop */
    }
    {
      setSending(false);
      // mantém o foco para permitir digitar a próxima mensagem
      try {
        textAreaRef.current?.focus();
      } catch {
        /* noop */
      }
    }
  };

  const onKeyDown = (e: JSX.TargetedKeyboardEvent<HTMLTextAreaElement>) => {
    // Envia com Enter; Shift+Enter quebra linha
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!sending && (text.trim() || files.length > 0)) void send();
    }
  };

  const panelStyle: JSX.CSSProperties | undefined = active
    ? {
      position: "fixed",
      left: "50%",
      transform: "translateX(-50%)",
      bottom: "var(--chat-panel-bottom, 116px)",
      zIndex: 40,
      width: "calc(100% - var(--chat-side-gap, 0px) * 2)",
    }
    : undefined;
  return (
    <section
      class={`w-full max-w-5xl mx-auto ${active ? "" : "mt-10"}`}
      style={panelStyle}
    >
      {/* Corpo do chat é renderizado por ChatMessages (separado) */}
      <div
        class="rounded-3xl p-1 shadow-2xl"
        style={{
          backgroundImage:
            "linear-gradient(135deg, #FFFFFF 0%, #BEDBFF 35%, #7BF1A8 65%, #FFDA1F 100%)",
        }}
      >
        <div
          class={`flex flex-col ${
            active ? "gap-1" : "gap-3"
          } rounded-[calc(1.5rem-4px)] p-5`}
          style={{
            backgroundColor: "var(--color-hero-surface)",
            minHeight: active ? "4rem" : "8rem",
            paddingTop: active ? "0.5rem" : undefined,
            paddingBottom: active ? "0.5rem" : undefined,
            paddingLeft: active ? "0.75rem" : undefined,
            paddingRight: active ? "0.75rem" : undefined,
          }}
        >
          <div class="flex-1">
            <textarea
              ref={textAreaRef}
              class="h-full w-full resize-none border-none bg-transparent text-base text-base-content placeholder:text-base-content/50 focus:outline-none focus:ring-0"
              placeholder={placeholder}
              value={text}
              onInput={(e) => {
                const v = (e.target as HTMLTextAreaElement).value;
                setText(v);
                // Sinaliza digitação para listeners (ChatMessages irá enviar ao backend com throttle)
                try {
                  globalThis.dispatchEvent(new CustomEvent("chat:typing"));
                } catch {
                  /* noop */
                }
              }}
              onKeyDown={onKeyDown}
              style={{ minHeight: active ? "2.5rem" : "5rem" }}
            />
            {files.length > 0 && (
              <div class="mt-2 text-left text-xs text-base-content/70">
                <span class="mr-2 font-semibold">Anexos:</span>
                {files.map((f) => f.name).join(", ")}
              </div>
            )}
          </div>
          <div class="flex items-center justify-between pt-1">
            <button
              type="button"
              class="flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold"
              style={{
                backgroundColor: "#1D293D",
                color: "#DCFCE7",
                boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              <span class="fa-solid fa-paperclip" aria-hidden="true" />
              {attachLabel}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              class="hidden"
              onChange={(e) => {
                const input = e.currentTarget as HTMLInputElement;
                const list = input.files ? Array.from(input.files) : [];
                setFiles(list);
              }}
            />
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
