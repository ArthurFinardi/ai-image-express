import { createSiteRepository } from "./data/site.repository.ts";
import { SiteService } from "./domain/site.service.ts";
import { createSiteViewModel } from "./view/site.viewmodel.ts";
import { SitePage } from "./view/site.page.tsx";
export type { SiteViewModel } from "./view/site.model.ts";

export const loadSiteFeature = async () => {
  const repo = createSiteRepository();
  const service = new SiteService(repo);
  const vm = await createSiteViewModel(service);
  return { SitePage, vm };
};

export { SitePage };
