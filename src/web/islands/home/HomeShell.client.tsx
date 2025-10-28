import { useEffect, useMemo, useState } from "preact/hooks";
import type { HomeSection } from "../../features/home/presenter/model/home.model.ts";
import DashboardPanel from "./DashboardPanel.client.tsx";
// import { HomeOrdersPanel } from "../../features/home/presenter/components/home.panel.orders.tsx";
import OrdersPanel from "../orders/OrdersPanel.client.tsx";
import { HomeChatPanel } from "../../features/home/presenter/components/home.panel.chat.tsx";
import { HomeSettingsPanel } from "../../features/home/presenter/components/home.panel.settings.tsx";
import AdminProductsPanel from "../products/AdminProductsPanel.client.tsx";
import {
  HomeColumn,
  HomeColumns,
} from "../../features/home/presenter/components/home.columns.tsx";
import { UsersPage } from "../../features/users/index.ts";
import type { ProductDetail } from "../products/ProductDetailsPanel.client.tsx";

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
  selected?: ProductDetail | null;
} | null;

type OrdersVm = {
  q?: string;
  status?: string;
  fulfillmentStatus?: string;
  page: number;
  pageSize: number;
  counters: Array<{ status: string; total: number }>;
  items: Array<{
    id: string;
    status: string;
    fulfillmentStatus?: string | null;
    amountCents: number;
    notes?: string | null;
    createdAt: string;
    updatedAt: string;
  }>;
  selectedId?: string;
  detail?: {
    order: {
      id: string;
      status: string;
      fulfillmentStatus?: string | null;
      amountCents: number;
      notes?: string | null;
      createdAt: string;
      updatedAt: string;
    };
    items: Array<{
      id: string;
      title: string;
      quantity: number;
      unitPriceCents: number;
      totalPriceCents: number;
      active: boolean;
      createdAt: string;
      updatedAt: string;
    }>;
  } | null;
} | null;

interface Props {
  initialSection: HomeSection;
  productsVm?: ProductsVm;
  ordersVm?: OrdersVm;
}

export default function HomeShell(
  { initialSection, productsVm = null, ordersVm = null }: Props,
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
          <section class="h-full rounded-2xl border border-base-200 bg-base-100 p-0 shadow-sm">
            <div class="flex h-full w-full overflow-hidden">
              <AdminProductsPanel
                initialItems={productsVm?.items ?? []}
                initialSelectedId={productsVm?.selected?.id}
                initialProduct={productsVm?.selected ?? null}
              />
            </div>
          </section>
        </div>
      )}

      {section === "orders" && (
        <div class="flex-1 min-h-0">
          <section class="h-full rounded-2xl border border-base-200 bg-base-100 p-0 shadow-sm">
            <div class="flex h-full w-full overflow-hidden">
              <OrdersPanel
                initialItems={ordersVm?.items ?? []}
                initialCounters={ordersVm?.counters ?? []}
                initialQ={ordersVm?.q ?? ""}
                initialStatus={ordersVm?.status ?? ""}
                initialFulfillmentStatus={ordersVm?.fulfillmentStatus ?? ""}
                initialPage={ordersVm?.page ?? 1}
                initialPageSize={ordersVm?.pageSize ?? 10}
                initialSelectedId={ordersVm?.selectedId}
                initialDetail={ordersVm?.detail ?? null}
              />
            </div>
          </section>
        </div>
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
