import type { IAuthRepository } from "../domain/auth.repository.ts";
import type { LoginFormConfig } from "../domain/entities/auth.entity.ts";

export class AuthRepository implements IAuthRepository {
  async getBrandName(): Promise<string> {
    return "Image Express AI";
  }

  async getLoginFormConfig(): Promise<LoginFormConfig> {
    return {
      title: "Entrar ou cadastrar",
      subtitle:
        "Voce vai poder aproveitar respostas inteligentes e, alem disso, carregar imagens, arquivos e muito mais.",
      submitLabel: "Continuar",
      emailPlaceholder: "Digite seu e-mail",
    };
  }

  async getLinks(): Promise<{ termsHref: string; privacyHref: string }> {
    return { termsHref: "/terms-of-use", privacyHref: "/privacy-policy" };
  }
}

export const createAuthRepository = (): IAuthRepository => new AuthRepository();
