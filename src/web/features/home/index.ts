import { createHomeRepository } from "./data/home.repository.ts";
import { HomeService } from "./domain/services/home.service.impl.ts";
import { HomePage } from "./presenter/page/home.page.tsx";
import { createHomeViewModel } from "./presenter/viewmodel/home.viewmodel.ts";
export type { HomeViewModel } from "./presenter/model/home.model.ts";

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
