import type { IAuthRepository } from "../domain/auth.repository.ts";
import type {
  AuthCredentials,
  AuthEmail,
  LoginFormConfig,
  OtpCode,
  SessionResult,
} from "../domain/entities/auth.entity.ts";
import {
  type ISupabaseAuthClient,
  SupabaseAuthClient,
} from "./infra/supabase.auth.client.ts";

export class AuthRepository implements IAuthRepository {
  constructor(
    private readonly client: ISupabaseAuthClient = new SupabaseAuthClient(),
  ) {}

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

  async checkEmailExists(email: AuthEmail): Promise<boolean> {
    return this.client.adminGetUserByEmail(email);
  }

  async signIn(credentials: AuthCredentials): Promise<SessionResult> {
    return this.client.signIn(credentials.email, credentials.password);
  }

  async signUp(
    credentials: AuthCredentials,
  ): Promise<SessionResult | { next: "otp" }> {
    return this.client.signUp(credentials.email, credentials.password);
  }

  async verifyOtp(email: AuthEmail, code: OtpCode): Promise<SessionResult> {
    return this.client.verifyOtp(email, code);
  }

  async signOut(): Promise<void> {
    await this.client.signOut();
  }
}

export const createAuthRepository = (
  client?: ISupabaseAuthClient,
): IAuthRepository => new AuthRepository(client);
