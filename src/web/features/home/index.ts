import { createHomeRepository } from "./data/home.repository.ts";
import { HomeService } from "./domain/home.service.ts";
import { HomePage } from "./view/home.page.tsx";
import { createHomeViewModel } from "./view/home.viewmodel.ts";
export type { HomeViewModel } from "./view/home.model.ts";

/**
 * Fábrica de ViewModel + Page para consumo pela rota SSR.
 */
export const loadHomeFeature = async () => {
  const repo = createHomeRepository();
  const service = new HomeService(repo);
  const vm = await createHomeViewModel(service);
  return { HomePage, vm };
};

export { HomePage };
