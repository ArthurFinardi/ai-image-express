export type DashboardOverview = {
  roles: string[];
  orders?: {
    total: number;
    open: number;
    pending: number;
    closed: number;
    revenueCents: number;
    avgTicketCents: number;
  };
  products?: {
    topByRevenue: Array<{
      id: string;
      title: string;
      revenueCents: number;
      totalOrders: number;
    }>;
  };
  customers?: {
    topByOrders: Array<{
      id: string;
      name: string;
      email: string;
      totalOrders: number;
      lastOrderAt: string | null;
    }>;
  };
  service?: {
    openConversations: Array<{
      id: string;
      title: string;
      lastMessageAt?: string | null;
      createdAt?: string | null;
    }>;
  };
  ai?: {
    messages: number;
    conversations: number;
    avgResponseSecs: number;
  };
};
