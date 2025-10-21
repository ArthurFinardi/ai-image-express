export interface LoginFormConfig {
  title: string;
  subtitle: string;
  submitLabel: string;
  emailPlaceholder: string;
}

// Tipos de domínio para autenticação (web)
export type AuthEmail = string;

export interface AuthCredentials {
  email: AuthEmail;
  password: string;
}

export type OtpCode = string; // 6 dígitos

export interface SessionUser {
  id: string;
  email?: string | null;
}

export interface SessionResult {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  user: SessionUser | null;
}
