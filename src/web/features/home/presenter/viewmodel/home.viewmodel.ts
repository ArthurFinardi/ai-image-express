import { APP_TITLE } from "../../../../shared/configs/configs.ts";
import type { IHomeService } from "../../domain/services/home.service.ts";
import type { HomeGreeting } from "../../domain/entities/home.entity.ts";
import type { HomeFormLinks, HomeViewModel } from "../model/home.model.ts";

const DEFAULT_FORM_LINKS: HomeFormLinks = {
  createAccount: "/signup",
  forgotPassword: "/forgot-password",
};

export const createHomeViewModel = async (
  service: IHomeService,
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
