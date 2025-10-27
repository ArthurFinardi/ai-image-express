import type { ChatViewModel } from "../model/chat.model.ts";
import type { IChatService } from "../../domain/services/chat.service.ts";

/**
 * Monta o ViewModel do chat a partir do serviço de domínio.
 */
export const createChatViewModel = async (
  service: IChatService,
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
