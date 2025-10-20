import { useMemo } from "../../../../deps.ts";
import { createHomeViewModel, type HomeViewModel } from "./home.viewmodel.ts";

export const useHomeState = (): HomeViewModel => {
  const viewModel = useMemo(() => createHomeViewModel(), []);
  return viewModel;
};
