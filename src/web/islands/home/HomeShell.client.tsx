import { useEffect, useMemo, useState } from "preact/hooks";
import type { HomeSection } from "../../features/home/presenter/model/home.model.ts";
import DashboardPanel from "./DashboardPanel.client.tsx";
import { HomeOrdersPanel } from "../../features/home/presenter/components/home.panel.orders.tsx";
import { HomeChatPanel } from "../../features/home/presenter/components/home.panel.chat.tsx";
import { HomeSettingsPanel } from "../../features/home/presenter/components/home.panel.settings.tsx";
import ProductDetailsPanel from "../products/ProductDetailsPanel.client.tsx";
import ProductsTablePanel from "../products/ProductsTablePanel.client.tsx";
import {
  HomeColumn,
  HomeColumns,
} from "../../features/home/presenter/components/home.columns.tsx";
import { UsersPage } from "../../features/users/index.ts";

type ProductsVm = {
  items?: Array<
    {
      id: string;
      title: string;
      priceCents: number;
      active: boolean;
      createdAt?: string;
    }
  >;
  selected?: { id: string } | null;
} | null;

interface Props {
  initialSection: HomeSection;
  productsVm?: ProductsVm;
}

export default function HomeShell(
  { initialSection, productsVm = null }: Props,
) {
  const [section, setSection] = useState<HomeSection>(initialSection);

  // popstate support
  useEffect(() => {
    const onPop = () => {
      const url = new URL(globalThis.location.href);
      const s = (url.searchParams.get("section") ?? "dashboard") as HomeSection;
      setSection(s);
    };
    globalThis.addEventListener("popstate", onPop);
    return () => globalThis.removeEventListener("popstate", onPop);
  }, []);

  // custom event from Sidebar
  useEffect(() => {
    const onEvt = (e: Event) => {
      const ce = e as CustomEvent;
      const s = String(ce.detail?.section ?? "dashboard") as HomeSection;
      setSection(s);
    };
    globalThis.addEventListener("home:section", onEvt);
    return () => globalThis.removeEventListener("home:section", onEvt);
  }, []);

  const header = useMemo(() => {
    if (section === "chat") return "Atendimentos";
    if (section === "dashboard") return "Dashboard";
    if (section === "products") return "Produtos";
    if (section === "orders") return "Pedidos";
    if (section === "settings") return "Configurações";
    if (section === "users") return "Usuários";
    return "";
  }, [section]);

  return (
    <div
      class={`mx-auto ${
        (section === "products" || section === "dashboard" ||
            section === "orders" || section === "settings" ||
            section === "chat" || section === "users")
          ? "w-full"
          : "max-w-7xl"
      } flex flex-col min-h-0 h-full`}
    >
      {header && (
        <h1 class="mb-4 text-2xl font-bold text-base-content">{header}</h1>
      )}

      {section === "dashboard" && (
        <div class="flex-1 min-h-0">
          <HomeColumns>
            <HomeColumn span={12}>
              <DashboardPanel />
            </HomeColumn>
          </HomeColumns>
        </div>
      )}

      {section === "products" && (
        <div class="flex-1 min-h-0">
          <div class="grid h-full w-full min-h-0 grid-cols-12 gap-4">
            <div class="col-span-12 md:col-span-4 min-w-0 min-h-0 flex flex-col">
              <ProductDetailsPanel initialProduct={null} />
            </div>
            <div class="col-span-12 md:col-span-8 min-w-0 min-h-0 flex flex-col">
              <ProductsTablePanel
                items={productsVm?.items ?? []}
                selectedId={productsVm?.selected?.id}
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
  );
}
