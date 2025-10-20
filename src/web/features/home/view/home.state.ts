import { useMemo } from "../../../../deps.ts";
import {
  createHomeViewModel,
  type CreateHomeViewModelOptions,
  type HomeViewModel,
} from "./home.viewmodel.ts";

export const useHomeState = (
  options: CreateHomeViewModelOptions,
): HomeViewModel => {
  const viewModel = useMemo(
    () => createHomeViewModel(options),
    [options.count],
  );
  return viewModel;
};
