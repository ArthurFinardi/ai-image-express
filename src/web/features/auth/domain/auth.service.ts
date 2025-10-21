import type { IAuthRepository } from "./auth.repository.ts";
import type { LoginFormConfig } from "./entities/auth.entity.ts";

export class AuthService {
  constructor(private readonly repo: IAuthRepository) {}

  getBrandName(): Promise<string> {
    return this.repo.getBrandName();
  }

  getLoginFormConfig(): Promise<LoginFormConfig> {
    return this.repo.getLoginFormConfig();
  }

  getLinks(): Promise<{ termsHref: string; privacyHref: string }> {
    return this.repo.getLinks();
  }
}
