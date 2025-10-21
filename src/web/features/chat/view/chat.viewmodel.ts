import type { ChatViewModel } from "./chat.model.ts";
import { ChatService } from "../domain/chat.service.ts";

/**
 * Monta o ViewModel do chat a partir do serviço de domínio.
 */
export const createChatViewModel = async (
  service: ChatService,
): Promise<ChatViewModel> => {
  const { brandName, heroQuestion } = await service.getConfig();
  return {
    brandName,
    heroQuestion,
    termsHref: "/terms-of-use",
    privacyHref: "/privacy-policy",
    attachLabel: "Anexar",
    inputPlaceholder: "Pergunte qualquer coisa",
  };
};
