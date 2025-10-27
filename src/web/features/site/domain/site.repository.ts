import type { SiteContent } from "./entities/site.entity.ts";

export interface ISiteRepository {
  getContent(): Promise<SiteContent>;
}
