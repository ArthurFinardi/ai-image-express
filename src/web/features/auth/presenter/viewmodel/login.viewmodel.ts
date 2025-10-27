import type { LoginViewModel } from "../model/login.model.ts";
import type { IAuthService } from "../../domain/services/auth.service.ts";

/**
 * Carrega os dados usados na tela de login.
 */
export const createLoginViewModel = async (
  service: IAuthService,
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
