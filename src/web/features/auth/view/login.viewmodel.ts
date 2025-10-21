import type { LoginViewModel } from "./login.model.ts";
import { AuthService } from "../domain/auth.service.ts";

/**
 * Carrega os dados usados na tela de login.
 */
export const createLoginViewModel = async (
  service: AuthService,
): Promise<LoginViewModel> => {
  const [brandName, form, links] = await Promise.all([
    service.getBrandName(),
    service.getLoginFormConfig(),
    service.getLinks(),
  ]);
  return {
    brandName,
    form,
    termsHref: links.termsHref,
    privacyHref: links.privacyHref,
  };
};
