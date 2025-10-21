import type { LoginFormConfig } from "./entities/auth.entity.ts";

export interface IAuthRepository {
  getBrandName(): Promise<string>;
  getLoginFormConfig(): Promise<LoginFormConfig>;
  getLinks(): Promise<{ termsHref: string; privacyHref: string }>;
}
