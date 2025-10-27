import type { IAuthRepository } from "../repository/auth.repository.ts";
import type {
  AuthCredentials,
  AuthEmail,
  LoginFormConfig,
  OtpCode,
  SessionResult,
} from "../entities/auth.entity.ts";

export interface IAuthService {
  getBrandName(): Promise<string>;
  getLoginFormConfig(): Promise<LoginFormConfig>;
  getLinks(): Promise<{ termsHref: string; privacyHref: string }>;

  checkEmailFormat(email: AuthEmail): AuthEmail;
  checkPasswordStrength(password: string): void;
  checkOtp(code: OtpCode): OtpCode;

  checkEmailExists(rawEmail: AuthEmail): Promise<boolean>;
  signIn(payload: AuthCredentials): Promise<SessionResult>;
  signUp(payload: AuthCredentials): Promise<SessionResult | { next: "otp" }>;
  verifyOtp(rawEmail: AuthEmail, rawCode: OtpCode): Promise<SessionResult>;
  signOut(): Promise<void>;
}

export type AuthServiceDeps = { repo: IAuthRepository };
