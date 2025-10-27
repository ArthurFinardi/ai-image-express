import { createSiteRepository } from "./data/site.repository.ts";
import { SiteService } from "./domain/site.service.ts";
import { createSiteViewModel } from "./presenter/viewmodel/site.viewmodel.ts";
import { SitePage } from "./presenter/page/site.page.tsx";
export type { SiteViewModel } from "./presenter/model/site.model.ts";

export const loadSiteFeature = async () => {
  const repo = createSiteRepository();
  const service = new SiteService(repo);
  const vm = await createSiteViewModel(service);
  return { SitePage, vm };
};

export { SitePage };
