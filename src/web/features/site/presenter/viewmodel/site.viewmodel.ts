import type { SiteViewModel } from "../model/site.model.ts";
import { SiteService } from "../../domain/site.service.ts";
import type { SiteContent } from "../../domain/entities/site.entity.ts";

export const createSiteViewModel = async (
  service: SiteService,
): Promise<SiteViewModel> => {
  const content: SiteContent = await service.getContent();
  return content as SiteViewModel;
};
