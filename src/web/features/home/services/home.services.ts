import type { HomeGreeting } from "../models/home.models.ts";

/**
 * Simula a obtenção da mensagem de boas-vindas.
 * Em produção, substituir por chamada HTTP ou supabase.
 */
export const loadHomeGreeting = (): HomeGreeting => ({
  message: "Entre com suas credenciais para continuar.",
});
