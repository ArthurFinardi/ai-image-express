import type { IAuthRepository } from "../repository/auth.repository.ts";
import type {
  AuthCredentials,
  AuthEmail,
  LoginFormConfig,
  OtpCode,
  SessionResult,
} from "../entities/auth.entity.ts";
import type { IAuthService } from "./auth.service.ts";

export class AuthService implements IAuthService {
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

  // --- Regras do fluxo de autenticação ---

  checkEmailFormat(email: AuthEmail): AuthEmail {
    const normalized = email.trim().toLowerCase();
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regex.test(normalized)) {
      throw new Error("E-mail inválido");
    }
    return normalized;
  }

  checkPasswordStrength(password: string): void {
    const strongEnough = password.length >= 8 && /[A-Za-z]/.test(password) &&
      /\d/.test(password);
    if (!strongEnough) {
      throw new Error("Senha deve ter 8+ caracteres, com letras e números");
    }
  }

  checkOtp(code: OtpCode): OtpCode {
    const trimmed = code.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      throw new Error("Código OTP inválido");
    }
    return trimmed;
  }

  async checkEmailExists(rawEmail: AuthEmail): Promise<boolean> {
    const email = this.checkEmailFormat(rawEmail);
    return await this.repo.checkEmailExists(email);
  }

  async signIn(payload: AuthCredentials): Promise<SessionResult> {
    const email = this.checkEmailFormat(payload.email);
    if (!payload.password) throw new Error("Senha obrigatória");
    return await this.repo.signIn({ email, password: payload.password });
  }

  async signUp(
    payload: AuthCredentials,
  ): Promise<SessionResult | { next: "otp" }> {
    const email = this.checkEmailFormat(payload.email);
    this.checkPasswordStrength(payload.password);
    return await this.repo.signUp({ email, password: payload.password });
  }

  async verifyOtp(
    rawEmail: AuthEmail,
    rawCode: OtpCode,
  ): Promise<SessionResult> {
    const email = this.checkEmailFormat(rawEmail);
    const code = this.checkOtp(rawCode);
    return await this.repo.verifyOtp(email, code);
  }

  async signOut(): Promise<void> {
    await this.repo.signOut();
  }
}
