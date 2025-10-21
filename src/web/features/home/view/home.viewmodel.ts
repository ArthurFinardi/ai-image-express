import { APP_TITLE } from "../../../shared/configs/configs.ts";
import { HomeService } from "../domain/home.service.ts";
import type { HomeGreeting } from "../domain/entities/home.entity.ts";
import type { HomeFormLinks, HomeViewModel } from "./home.model.ts";

const DEFAULT_FORM_LINKS: HomeFormLinks = {
  createAccount: "/signup",
  forgotPassword: "/forgot-password",
};

/**
 * Constrói o modelo de dados utilizado pela HomeView.
 *
 * Exemplo:
 * ```ts
 * const vm = createHomeViewModel();
 * alert(vm.projectName);
 * ```
 */
export const createHomeViewModel = async (
  service: HomeService,
): Promise<HomeViewModel> => {
  const greeting: HomeGreeting = await service.getGreeting();
  return {
    projectName: APP_TITLE,
    greeting,
    formTitle: "Acesse sua conta",
    submitLabel: "Entrar",
    formLinks: DEFAULT_FORM_LINKS,
  };
};
