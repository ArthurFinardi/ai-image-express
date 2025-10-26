import type { HomeViewModel } from "./home.model.ts";
import Sidebar, {
  type SidebarItem,
} from "../../../islands/layout/Sidebar.client.tsx";
import { HomeDashboardPanel } from "./components/home.panel.dashboard.tsx";
import { MarketingFooter } from "../../../shared/components/MarketingFooter.tsx";
import { HomeOrdersPanel } from "./components/home.panel.orders.tsx";
import { HomeChatPanel } from "./components/home.panel.chat.tsx";
import { HomeSettingsPanel } from "./components/home.panel.settings.tsx";
import { ProductsPanel } from "../../products/view/components/products.panel.tsx";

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
      label: "Mensagens",
      href: "/home?section=chat",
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
        {/* Sidebar (island) */}
        <Sidebar items={items} initialCollapsed={false} />

        {/* Conteúdo principal */}
        <div class="flex h-screen min-w-0 flex-1 flex-col">
          {/* Navbar */}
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

          {/* Área do dashboard */}
          <main class="flex-1 bg-base-100 p-6 pb-10 flex flex-col min-h-0">
            <div class="mx-auto max-w-7xl flex flex-col min-h-0 h-full">
              {section === "products" && (
                <h1 class="mb-4 text-2xl font-bold text-base-content">
                  Produtos
                </h1>
              )}
              {section === "chat" && (
                <h1 class="mb-4 text-2xl font-bold text-base-content">
                  Atendimentos
                </h1>
              )}
              {section === "dashboard" && (
                <div class="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                  <HomeDashboardPanel />
                  <section class="rounded-2xl border border-base-200 bg-base-100 p-5 shadow-sm md:col-span-2 xl:col-span-2">
                    <h2 class="mb-2 text-sm font-semibold text-base-content/70">
                      Atividade recente
                    </h2>
                    <div class="rounded-xl border border-dashed border-base-200 p-6 text-base-content/60">
                      Em breve você verá sua atividade recente aqui.
                    </div>
                  </section>
                </div>
              )}
              {section === "products" && productsVm && (
                <ProductsPanel {...productsVm} />
              )}
              {section === "orders" && <HomeOrdersPanel />}
              {section === "chat" && (
                <div class="flex-1 min-h-0">
                  <HomeChatPanel />
                </div>
              )}
              {section === "settings" && <HomeSettingsPanel />}
            </div>
          </main>
          {/* Rodapé padrão (mesmo do /chat) */}
          <MarketingFooter
            termsHref="/terms-of-use"
            privacyHref="/privacy-policy"
          />
        </div>
      </div>
    </div>
  );
};
