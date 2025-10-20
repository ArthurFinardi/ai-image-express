import { useMemo } from "../../../../deps.ts";
import { createHomeViewModel, type HomeViewModel } from "./home.viewmodel.ts";

/**
 * Hook que memoiza o ViewModel da home.
 *
 * Exemplo:
 * ```tsx
 * const { projectName } = useHomeState();
 * ```
 */
export const useHomeState = (): HomeViewModel => {
  const viewModel = useMemo(() => createHomeViewModel(), []);
  return viewModel;
};
