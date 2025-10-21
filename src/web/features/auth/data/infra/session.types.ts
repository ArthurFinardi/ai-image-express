export const ACCESS_COOKIE = "sb.access";
export const REFRESH_COOKIE = "sb.refresh";

export interface CookieOptions {
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: "Lax" | "Strict" | "None";
  path?: string;
  maxAge?: number; // seconds
}
