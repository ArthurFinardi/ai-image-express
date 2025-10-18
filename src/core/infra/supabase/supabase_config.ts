/**
 * Descreve as credenciais e URLs utilizadas para conectar com o Supabase.
 * Exemplo de uso:
 * ```ts
 * const config: SupabaseConfig = {
 *   url: "https://project.supabase.co",
 *   anonKey: "public-anon-key",
 *   serviceRoleKey: "service-role-key",
 * };
 * ```
 */
export interface SupabaseConfig {
  url: string;
  anonKey?: string;
  serviceRoleKey?: string;
}
