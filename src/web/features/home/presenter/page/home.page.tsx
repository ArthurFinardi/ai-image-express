import type { HomeViewModel } from "../model/home.model.ts";
import Sidebar, {
  type SidebarItem,
} from "../../../../islands/layout/Sidebar.client.tsx";
import HomeShell from "../../../../islands/home/HomeShell.client.tsx";
import { MarketingFooter } from "../../../../shared/components/MarketingFooter.tsx";

export const HomePage = (
  { projectName, section = "dashboard", productsVm }: HomeViewModel,
) => {
  const items: SidebarItem[] = [
    {
      iconClass: "fa-solid fa-gauge-high",
      label: "Dashboard",
      href: "/home?section=dashboard",
    },
    {
      iconClass: "fa-solid fa-box",
      label: "Produtos",
      href: "/home?section=products",
    },
    {
      iconClass: "fa-solid fa-receipt",
      label: "Pedidos",
      href: "/home?section=orders",
    },
    {
      iconClass: "fa-solid fa-comments",
      label: "Atendimentos",
      href: "/home?section=chat",
    },
    {
      iconClass: "fa-solid fa-users",
      label: "Usuários",
      href: "/home?section=users",
    },
    {
      iconClass: "fa-solid fa-gear",
      label: "Configurações",
      href: "/home?section=settings",
    },
    {
      iconClass: "fa-solid fa-right-from-bracket",
      label: "Sair",
      href: "/logout",
    },
  ] as const;

  return (
    <div class="min-h-screen w-full bg-base-100 text-base-content">
      <div class="flex">
        <Sidebar items={items} initialCollapsed={false} />
        <div class="flex h-screen min-w-0 flex-1 flex-col">
          <header class="flex h-16 items-center justify-between border-b border-base-200 bg-base-100 px-4">
            <div class="flex items-center gap-3">
              <span class="text-lg font-semibold">{projectName}</span>
            </div>
            <div class="flex items-center gap-2">
              <a
                href="/logout"
                class="flex h-10 w-10 items-center justify-center rounded-full text-base-content/80 transition hover:bg-base-200 hover:text-base-content"
                aria-label="Sair"
                title="Sair"
              >
                <span
                  class="fa-solid fa-right-from-bracket"
                  aria-hidden="true"
                />
              </a>
            </div>
          </header>
          <main class="flex-1 bg-base-100 p-6 pb-10 flex flex-col min-h-0">
            <HomeShell
              initialSection={section}
              productsVm={productsVm ?? null}
            />
          </main>
          <MarketingFooter
            termsHref="/terms-of-use"
            privacyHref="/privacy-policy"
          />
        </div>
      </div>
    </div>
  );
};
