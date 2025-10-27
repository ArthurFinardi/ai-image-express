import type { DashboardOverview } from "../entities/dashboard.entity.ts";

export interface IAdminDashboardService {
  getOverview(params: {
    period?: string | null;
    roles: string[];
    origin?: string; // protocol+host (para chamadas internas)
    cookie?: string | null; // cookies da sessão para chamadas internas
  }): Promise<DashboardOverview>;
}
