import { useEffect, useState } from "preact/hooks";
import { useAuth } from "../../features/auth/presenter/hooks/useAuth.client.ts";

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
    } catch (_err) {
      // ignore access errors (private mode / SSR)
    }
  }, []);

  useEffect(() => {
    try {
      globalThis.localStorage.setItem(
        "dash.sidebar.collapsed",
        collapsed ? "1" : "0",
      );
    } catch (_err) {
      // ignore write errors
    }
  }, [collapsed]);

  const widthClass = collapsed ? "w-16" : "w-64";

  const { user } = useAuth();
  const roles = (user?.roles ?? []) as string[];
  const needRole: Record<string, string | null> = {
    "/home?section=chat": "service",
    "/home?section=products": "product",
    "/home?section=settings": "configs",
    "/home?section=orders": "orders",
    "/home?section=users": "user",
  };
  const filteredItems = items.filter((it) => {
    const req = needRole[it.href] ?? null;
    return req ? roles.includes(req) : true;
  });
  const initials = (user?.email || "?").slice(0, 2).toUpperCase();

  const navigate = (href: string) => {
    try {
      const url = new URL(href, globalThis.location.origin);
      if (url.pathname === "/home") {
        const section = url.searchParams.get("section") ?? "dashboard";
        globalThis.history.pushState({}, "", `/home?section=${section}`);
        globalThis.dispatchEvent(
          new CustomEvent("home:section", { detail: { section } }),
        );
        return true;
      }
    } catch (_e) { /* noop */ }
    return false;
  };

  return (
    <aside
      class={`relative h-screen ${widthClass} overflow-hidden border-r border-base-200 bg-base-100 transition-[width] duration-200`}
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
          <img src="/images/icon.png" alt="Logo" width={20} height={20} />
        </button>
      </div>
      <nav class="mt-2 flex flex-col gap-1 px-2 pb-16">
        {filteredItems.map((it) => (
          <a
            key={it.href + it.label}
            href={it.href}
            class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-base-content hover:bg-base-200"
            title={it.label}
            onClick={(e) => {
              // Evita refresh completo quando for navegação interna de /home
              if (navigate(it.href)) e.preventDefault();
            }}
          >
            <span class={`${it.iconClass} text-lg`} aria-hidden="true" />
            {!collapsed && <span class="truncate">{it.label}</span>}
          </a>
        ))}
      </nav>
      <div class="absolute bottom-3 left-0 right-0 flex items-center justify-center px-2">
        <a
          href="/home?section=settings"
          class="flex h-11 w-11 items-center justify-center rounded-full"
          style={{
            backgroundColor: "#1D293D",
            color: "#DCFCE7",
            boxShadow: "0 18px 40px -15px rgba(59, 59, 59, 0.3)",
          }}
          title={user?.email ?? "Conta"}
          aria-label="Conta"
          onClick={(e) => {
            if (navigate("/home?section=settings")) e.preventDefault();
          }}
        >
          <span class="text-sm font-semibold">{initials}</span>
        </a>
      </div>
    </aside>
  );
}
