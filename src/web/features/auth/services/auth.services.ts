import type { LoginPageViewModel } from "../models/auth.models.ts";

/**
 * Dados mockados para a tela de login.
 * Substitua por integracoes reais conforme evoluir.
 */
export const loadLoginViewModel = (): LoginPageViewModel => ({
  brandName: "Image Express AI",
  form: {
    title: "Acesse sua conta",
    subtitle: "Entre com suas credenciais para continuar",
    submitLabel: "Entrar",
    emailPlaceholder: "Seu e-mail",
    passwordPlaceholder: "Sua senha",
    forgotPasswordLabel: "Esqueci minha senha",
    forgotPasswordHref: "/forgot-password",
    signupLabel: "Criar conta",
    signupHref: "/signup",
  },
  footerText: `© ${
    new Date().getFullYear()
  } Image Express. Todos os direitos reservados.`,
});
