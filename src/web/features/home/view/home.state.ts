import { useMemo } from "preact/hooks";
import { createHomeViewModel } from "./home.viewmodel.ts";

export const useHomeState = () => {
  const viewModel = useMemo(() => createHomeViewModel(), []);
  return {
    greeting: viewModel.greeting,
  };
};
