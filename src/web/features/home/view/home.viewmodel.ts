import { APP_TITLE } from "../../../shared/configs/configs.ts";
import { loadHomeGreeting } from "../services/home.services.ts";
import type { HomeGreeting } from "../models/home.models.ts";

export interface HomeFormLinks {
  createAccount: string;
  forgotPassword: string;
}

export interface HomeViewModel {
  projectName: string;
  greeting: HomeGreeting;
  formTitle: string;
  submitLabel: string;
  formLinks: HomeFormLinks;
}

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
export const createHomeViewModel = (): HomeViewModel => ({
  projectName: APP_TITLE,
  greeting: loadHomeGreeting(),
  formTitle: "Acesse sua conta",
  submitLabel: "Entrar",
  formLinks: DEFAULT_FORM_LINKS,
});
