import { loadSiteViewModel } from "../services/site.services.ts";
import type { SiteViewModel } from "../models/site.models.ts";

/**
 * Carrega os dados do site público.
 * Substitua por lógica mais complexa (cache, API) conforme necessário.
 */
export const createSiteViewModel = (): SiteViewModel => loadSiteViewModel();
