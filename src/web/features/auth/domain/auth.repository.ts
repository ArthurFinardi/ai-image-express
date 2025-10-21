import type {
  AuthCredentials,
  AuthEmail,
  LoginFormConfig,
  OtpCode,
  SessionResult,
  SessionUser,
} from "./entities/auth.entity.ts";

export interface IAuthRepository {
  // Conteúdo estático/branding da página de login
  getBrandName(): Promise<string>;
  getLoginFormConfig(): Promise<LoginFormConfig>;
  getLinks(): Promise<{ termsHref: string; privacyHref: string }>;

  // Operações de autenticação (server-side)
  checkEmailExists(email: AuthEmail): Promise<boolean>;
  signIn(credentials: AuthCredentials): Promise<SessionResult>;
  signUp(
    credentials: AuthCredentials,
  ): Promise<SessionResult | { next: "otp" }>;
  verifyOtp(email: AuthEmail, code: OtpCode): Promise<SessionResult>;
  signOut(): Promise<void>;
}
