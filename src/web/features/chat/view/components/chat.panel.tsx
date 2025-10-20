interface ChatPanelProps {
  placeholder: string;
  attachLabel: string;
}

/**
 * Painel central com campo de mensagem e botoes de acao.
 */
export const ChatPanel = ({ placeholder, attachLabel }: ChatPanelProps) => (
  <section
    class="w-full max-w-5xl rounded-3xl p-1 shadow-2xl"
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
        >
          <span
            class="fa fa-arrow-up"
            style={{ color: "#333333" }}
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  </section>
);
