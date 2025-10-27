import type { IAuthRepository } from "../../domain/repository/auth.repository.ts";
import type {
  AuthCredentials,
  AuthEmail,
  LoginFormConfig,
  OtpCode,
  SessionResult,
} from "../../domain/entities/auth.entity.ts";
import {
  type ISupabaseAuthClient,
  SupabaseAuthClient,
} from "../../../../../core/infra/auth/supabase.auth.client.ts";

export class AuthRepository implements IAuthRepository {
  constructor(
    private readonly client: ISupabaseAuthClient = new SupabaseAuthClient(),
  ) {}

  getBrandName(): Promise<string> {
    return Promise.resolve("Image Express AI");
  }

  getLoginFormConfig(): Promise<LoginFormConfig> {
    return Promise.resolve({
      title: "Entrar ou cadastrar",
      subtitle:
        "Voce vai poder aproveitar respostas inteligentes e, alem disso, carregar imagens, arquivos e muito mais.",
      submitLabel: "Continuar",
      emailPlaceholder: "Digite seu e-mail",
    });
  }

  getLinks(): Promise<{ termsHref: string; privacyHref: string }> {
    return Promise.resolve({
      termsHref: "/terms-of-use",
      privacyHref: "/privacy-policy",
    });
  }

  async checkEmailExists(email: AuthEmail): Promise<boolean> {
    return await this.client.adminGetUserByEmail(email);
  }

  async signIn(credentials: AuthCredentials): Promise<SessionResult> {
    return await this.client.signIn(credentials.email, credentials.password);
  }

  async signUp(
    credentials: AuthCredentials,
  ): Promise<SessionResult | { next: "otp" }> {
    return await this.client.signUp(credentials.email, credentials.password);
  }

  async verifyOtp(email: AuthEmail, code: OtpCode): Promise<SessionResult> {
    return await this.client.verifyOtp(email, code);
  }

  async signOut(): Promise<void> {
    await this.client.signOut();
  }
}

export const createAuthRepository = (
  client?: ISupabaseAuthClient,
): IAuthRepository => new AuthRepository(client);
