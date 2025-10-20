import { useMemo } from "../../../../deps.ts";
import { createSiteViewModel } from "./site.viewmodel.ts";

/**
 * Hook para consumir o site público com memoização de dados.
 */
export const useSiteState = () => useMemo(() => createSiteViewModel(), []);
