import { useEffect, useState } from "preact/hooks";

export interface SidebarItem {
  iconClass: string;
  label: string;
  href: string;
}

export interface SidebarProps {
  items: SidebarItem[];
  initialCollapsed?: boolean;
}

/**
 * Island de Sidebar colapsável para o dashboard autenticado.
 * - Fundo branco (bg-base-100), bordas suaves, usa Font Awesome para ícones.
 */
export default function Sidebar(
  { items, initialCollapsed = false }: SidebarProps,
) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);

  useEffect(() => {
    try {
      const stored = globalThis.localStorage.getItem("dash.sidebar.collapsed");
      if (stored != null) setCollapsed(stored === "1");
    } catch {}
  }, []);

  useEffect(() => {
    try {
      globalThis.localStorage.setItem(
        "dash.sidebar.collapsed",
        collapsed ? "1" : "0",
      );
    } catch {}
  }, [collapsed]);

  const widthClass = collapsed ? "w-16" : "w-64";

  return (
    <aside
      class={`h-screen ${widthClass} overflow-hidden border-r border-base-200 bg-base-100 transition-[width] duration-200`}
      aria-label="Menu lateral"
    >
      <div class="flex h-16 items-center justify-between px-3">
        {!collapsed
          ? <span class="text-base font-semibold text-base-content">Menu</span>
          : <span class="sr-only">Menu</span>}
        <button
          type="button"
          class="flex h-9 w-9 items-center justify-center rounded-lg text-base-content/70 hover:bg-base-200"
          aria-label={collapsed ? "Expandir menu" : "Encolher menu"}
          onClick={() => setCollapsed((v) => !v)}
        >
          <span class="fa-solid fa-bars" aria-hidden="true" />
        </button>
      </div>
      <nav class="mt-2 flex flex-col gap-1 px-2">
        {items.map((it) => (
          <a
            key={it.href + it.label}
            href={it.href}
            class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-base-content hover:bg-base-200"
            title={it.label}
          >
            <span class={`${it.iconClass} text-lg`} aria-hidden="true" />
            {!collapsed && <span class="truncate">{it.label}</span>}
          </a>
        ))}
      </nav>
    </aside>
  );
}
