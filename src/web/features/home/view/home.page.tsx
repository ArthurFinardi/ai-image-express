import type { HomeViewModel } from "./home.model.ts";
import Sidebar, {
  type SidebarItem,
} from "../../../islands/layout/Sidebar.client.tsx";
import { HomeDashboardPanel } from "./components/home.panel.dashboard.tsx";
import { MarketingFooter } from "../../../shared/components/MarketingFooter.tsx";
import { HomeOrdersPanel } from "./components/home.panel.orders.tsx";
import { HomeChatPanel } from "./components/home.panel.chat.tsx";
import { HomeSettingsPanel } from "./components/home.panel.settings.tsx";
import ProductDetailsPanel from "../../../islands/products/ProductDetailsPanel.client.tsx";
import ProductsTablePanel from "../../../islands/products/ProductsTablePanel.client.tsx";
import { HomeColumn, HomeColumns } from "./components/home.columns.tsx";
import { UsersPage } from "../../users/index.ts";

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
            {
              /**
               * Largura do container central parametrizada por seção.
               * Padrão: max-w-7xl (dashboard/chat/orders/settings)
               * Products: largura total (12/12) para evitar margens laterais excessivas.
               */
            }
            <div
              class={`mx-auto ${
                (section === "products" ||
                    section === "dashboard" ||
                    section === "orders" ||
                    section === "settings" ||
                    section === "chat" ||
                    section === "users")
                  ? "w-full"
                  : "max-w-7xl"
              } flex flex-col min-h-0 h-full`}
            >
              {section === "chat" && (
                <h1 class="mb-4 text-2xl font-bold text-base-content">
                  Atendimentos
                </h1>
              )}
              {section === "dashboard" && (
                <h1 class="mb-4 text-2xl font-bold text-base-content">
                  Dashboard
                </h1>
              )}
              {section === "products" && (
                <h1 class="mb-4 text-2xl font-bold text-base-content">
                  Produtos
                </h1>
              )}
              {/* Título de Produtos será renderizado dentro da Coluna 1 */}
              {section === "orders" && (
                <h1 class="mb-4 text-2xl font-bold text-base-content">
                  Pedidos
                </h1>
              )}
              {section === "settings" && (
                <h1 class="mb-4 text-2xl font-bold text-base-content">
                  Configurações
                </h1>
              )}
              {section === "users" && (
                <h1 class="mb-4 text-2xl font-bold text-base-content">
                  Usuários
                </h1>
              )}
              {section === "dashboard" && (
                <div class="flex-1 min-h-0">
                  <HomeColumns>
                    <HomeColumn span={4}>
                      <HomeDashboardPanel />
                    </HomeColumn>
                    <HomeColumn span={8}>
                      <section class="h-full rounded-2xl border border-base-200 bg-base-100 p-5 shadow-sm">
                        <h2 class="mb-2 text-sm font-semibold text-base-content/70">
                          Atividade recente
                        </h2>
                        <div class="rounded-xl border border-dashed border-base-200 p-6 text-base-content/60">
                          Em breve você verá sua atividade recente aqui.
                        </div>
                      </section>
                    </HomeColumn>
                  </HomeColumns>
                </div>
              )}
              {section === "products" && productsVm && (
                <div class="flex-1 min-h-0">
                  <div class="grid h-full w-full min-h-0 grid-cols-12 gap-4">
                    <div class="col-span-12 md:col-span-4 min-w-0 min-h-0 flex flex-col">
                      <ProductDetailsPanel
                        initialProduct={productsVm.selected ?? null}
                      />
                    </div>
                    <div class="col-span-12 md:col-span-8 min-w-0 min-h-0 flex flex-col">
                      <ProductsTablePanel
                        items={productsVm.items ?? []}
                        selectedId={productsVm.selected?.id}
                      />
                    </div>
                  </div>
                </div>
              )}
              {section === "orders" && (
                <HomeColumns>
                  <HomeColumn span={4}>
                    <HomeOrdersPanel />
                  </HomeColumn>
                  <HomeColumn span={8}>
                    <div class="h-full" />
                  </HomeColumn>
                </HomeColumns>
              )}
              {section === "chat" && (
                <div class="flex-1 min-h-0">
                  <HomeChatPanel />
                </div>
              )}
              {section === "users" && (
                <div class="flex-1 min-h-0">
                  <UsersPage />
                </div>
              )}
              {section === "settings" && (
                <HomeColumns>
                  <HomeColumn span={4}>
                    <HomeSettingsPanel />
                  </HomeColumn>
                  <HomeColumn span={8}>
                    <div class="h-full" />
                  </HomeColumn>
                </HomeColumns>
              )}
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
