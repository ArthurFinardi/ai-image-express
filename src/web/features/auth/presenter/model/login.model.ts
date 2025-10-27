import type { LoginFormConfig } from "../../domain/entities/auth.entity.ts";

export interface LoginViewModel {
  brandName: string;
  form: LoginFormConfig;
  termsHref: string;
  privacyHref: string;
}
