import type { SupabaseClient } from "../../../../../deps.ts";
import {
  loadSupabaseConfigFromEnv,
  SupabaseClientFactory,
} from "../../../../../core/infra/supabase/index.ts";

/**
 * Cliente Supabase (Auth) centralizado para uso no SSR.
 * Uso:
 *  - getAnonAuthClient(): sign-in, sign-up, verify-otp
 *  - getAdminAuthClient(): operações administrativas pontuais (ex.: check-email)
 * Nunca importe em islands; apenas em endpoints SSR ou helpers server-side.
 */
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

export interface ISupabaseAuthClient {
  getAnonAuthClient(): SupabaseClient;
  getAdminAuthClient(): SupabaseClient;

  adminGetUserByEmail(email: string): Promise<boolean>;
  signIn(email: string, password: string): Promise<SessionResult>;
  signUp(
    email: string,
    password: string,
  ): Promise<SessionResult | { next: "otp" }>; // quando exigir verificação por e‑mail (link/otp)
  verifyOtp(email: string, token: string): Promise<SessionResult>;
  getUserFromAccessToken(accessToken: string): Promise<SessionUser | null>;
  refreshSession(refreshToken: string): Promise<SessionResult>;
  signOut(): Promise<void>;
}

export class SupabaseAuthClient implements ISupabaseAuthClient {
  private readRedirectTo(): string | undefined {
    try {
      const env = typeof Deno !== "undefined" &&
        typeof Deno.env?.get === "function";
      if (env) {
        return Deno.env.get("SUPABASE_EMAIL_REDIRECT_TO") ?? undefined;
      }
    } catch {
      /* noop */
    }
    return undefined;
  }

  private isLocalRedirect(urlStr: string): boolean {
    try {
      const u = new URL(urlStr);
      const host = u.hostname;
      return host === "localhost" || host.startsWith("127.");
    } catch {
      return false;
    }
  }
  getAnonAuthClient(): SupabaseClient {
    const base = loadSupabaseConfigFromEnv();
    if (!base.anonKey) {
      throw new Error("SUPABASE_ANON_KEY ausente nas variáveis de ambiente");
    }
    const factory = new SupabaseClientFactory({
      url: base.url,
      anonKey: base.anonKey,
    });
    return factory.getClient();
  }

  getAdminAuthClient(): SupabaseClient {
    const base = loadSupabaseConfigFromEnv();
    if (base.serviceRoleKey) {
      const factory = new SupabaseClientFactory({
        url: base.url,
        serviceRoleKey: base.serviceRoleKey,
      });
      return factory.getClient();
    }

    if (base.anonKey) {
      const factory = new SupabaseClientFactory({
        url: base.url,
        anonKey: base.anonKey,
      });
      return factory.getClient();
    }

    throw new Error("Chaves Supabase ausentes (service role ou anon)");
  }

  async adminGetUserByEmail(email: string): Promise<boolean> {
    const client = this.getAdminAuthClient();
    // Não há getUserByEmail no admin API tipado; usar paginação como fallback seguro.
    const target = email.trim().toLowerCase();
    const perPage = 200;
    let page = 1;
    // Limite de páginas para evitar varreduras muito longas (ajustável conforme escala)
    const MAX_PAGES = 10;
    try {
      while (page <= MAX_PAGES) {
        const { data, error } = await client.auth.admin.listUsers({
          page,
          perPage,
        });
        if (error) return false;
        const users = data?.users ?? [];
        const found = users.some((u) =>
          (u.email ?? "").toLowerCase() === target
        );
        if (found) return true;
        if (users.length < perPage) return false; // última página
        page += 1;
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  async signIn(email: string, password: string): Promise<SessionResult> {
    const client = this.getAnonAuthClient();
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.session) {
      throw new Error(error?.message || "Credenciais inválidas");
    }
    const s = data.session;
    return {
      access_token: s.access_token,
      refresh_token: s.refresh_token,
      expires_at: s.expires_at ?? undefined,
      user: s.user ? { id: s.user.id, email: s.user.email } : null,
    };
  }

  async signUp(
    email: string,
    password: string,
  ): Promise<SessionResult | { next: "otp" }> {
    const client = this.getAnonAuthClient();
    const redirectTo = this.readRedirectTo();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      // Compatibilidade: em produção pode usar link; local (localhost/127.*) força OTP
      options: redirectTo && !this.isLocalRedirect(redirectTo)
        ? { emailRedirectTo: redirectTo }
        : undefined,
    });
    if (error) {
      throw new Error(error.message || "Falha ao cadastrar");
    }
    if (!data.session) {
      // fluxo com confirmação por e‑mail (OTP)
      return { next: "otp" };
    }
    const s = data.session;
    return {
      access_token: s.access_token,
      refresh_token: s.refresh_token,
      expires_at: s.expires_at ?? undefined,
      user: s.user ? { id: s.user.id, email: s.user.email } : null,
    };
  }

  async verifyOtp(email: string, token: string): Promise<SessionResult> {
    const client = this.getAnonAuthClient();
    const { data, error } = await client.auth.verifyOtp({
      email,
      token,
      // Para confirmação de cadastro via OTP, o tipo correto é 'signup'.
      type: "signup",
    });
    if (error || !data.session) {
      throw new Error(error?.message || "Código inválido ou expirado");
    }
    const s = data.session;
    return {
      access_token: s.access_token,
      refresh_token: s.refresh_token,
      expires_at: s.expires_at ?? undefined,
      user: s.user ? { id: s.user.id, email: s.user.email } : null,
    };
  }

  async getUserFromAccessToken(
    accessToken: string,
  ): Promise<SessionUser | null> {
    const client = this.getAnonAuthClient();
    const { data, error } = await client.auth.getUser(accessToken);
    if (error || !data.user) return null;
    return { id: data.user.id, email: data.user.email };
  }

  async refreshSession(refreshToken: string): Promise<SessionResult> {
    const client = this.getAnonAuthClient();
    const { data, error } = await client.auth.refreshSession({
      refresh_token: refreshToken,
    });
    if (error || !data.session) {
      throw new Error(error?.message || "Não foi possível renovar a sessão");
    }
    const s = data.session;
    return {
      access_token: s.access_token,
      refresh_token: s.refresh_token,
      expires_at: s.expires_at ?? undefined,
      user: s.user ? { id: s.user.id, email: s.user.email } : null,
    };
  }

  async signOut(): Promise<void> {
    const client = this.getAnonAuthClient();
    try {
      await client.auth.signOut();
    } catch (_) {
      // Em SSR com persistSession: false, signOut pode não ter efeito.
    }
  }
}

// Instância padrão e funções auxiliares para conveniência
export const supabaseAuthClient = new SupabaseAuthClient();
export const getAnonAuthClient = (): SupabaseClient =>
  supabaseAuthClient.getAnonAuthClient();
export const getAdminAuthClient = (): SupabaseClient =>
  supabaseAuthClient.getAdminAuthClient();
