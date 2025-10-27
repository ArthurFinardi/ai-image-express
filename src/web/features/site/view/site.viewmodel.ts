import type { SiteViewModel } from "./site.model.ts";
import { SiteService } from "../domain/site.service.ts";
import type { SiteContent } from "../domain/entities/site.entity.ts";

/**
 * Mapeia o conteúdo de domínio (SiteContent) para o ViewModel serializável.
 */
export const createSiteViewModel = async (
  service: SiteService,
): Promise<SiteViewModel> => {
  const content: SiteContent = await service.getContent();
  // O modelo de view é idêntico ao conteúdo para este caso.
  return content as SiteViewModel;
};
