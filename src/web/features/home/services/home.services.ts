import type { HomeGreeting } from "../models/home.models.ts";

export const loadHomeGreeting = (): HomeGreeting => ({
  message: "Entre com suas credenciais para continuar.",
});
