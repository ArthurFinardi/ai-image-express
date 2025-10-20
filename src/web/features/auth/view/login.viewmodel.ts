import { loadLoginViewModel } from "../services/auth.services.ts";
import type { LoginPageViewModel } from "../models/auth.models.ts";

/**
 * Carrega os dados usados na tela de login.
 */
export const createLoginViewModel = (): LoginPageViewModel =>
  loadLoginViewModel();
