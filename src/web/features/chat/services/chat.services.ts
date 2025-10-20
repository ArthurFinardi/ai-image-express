import type { ChatPageViewModel } from "../models/chat.models.ts";

/**
 * Dados mockados para a tela de chat publica.
 */
export const loadChatViewModel = (): ChatPageViewModel => ({
  brandName: "IExpress AI",
  heroQuestion: "Como posso ajudar?",
  termsHref: "#terms",
  privacyHref: "#privacy",
  attachLabel: "Anexar",
  inputPlaceholder: "Pergunte qualquer coisa",
});
