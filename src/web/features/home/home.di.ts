import { createHomeViewModel } from "./view/home.viewmodel.ts";

export const registerHomeDependencies = () => ({
  homeViewModel: createHomeViewModel(),
});
