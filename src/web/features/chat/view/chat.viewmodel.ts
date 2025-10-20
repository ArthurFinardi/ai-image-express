import { loadChatViewModel } from "../services/chat.services.ts";
import type { ChatPageViewModel } from "../models/chat.models.ts";

/**
 * Carrega os dados usados na interface de chat publica.
 */
export const createChatViewModel = (): ChatPageViewModel => loadChatViewModel();
