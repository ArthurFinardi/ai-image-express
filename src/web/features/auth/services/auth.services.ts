import type { LoginPageViewModel } from "../models/auth.models.ts";

/**
 * Dados mockados para a tela de login.
 * Substitua por integracoes reais conforme evoluir.
 */
export const loadLoginViewModel = (): LoginPageViewModel => ({
  brandName: "Image Express AI",
  form: {
    title: "Entrar ou cadastrar",
    subtitle:
      "Voce vai poder aproveitar respostas inteligentes e, alem disso, carregar imagens, arquivos e muito mais.",
    submitLabel: "Continuar",
    emailPlaceholder: "Digite seu e-mail",
  },
  termsHref: "/terms-of-use",
  privacyHref: "/privacy-policy",
});
