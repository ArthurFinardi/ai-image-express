import { useMemo } from "../../../../deps.ts";
import { createChatViewModel } from "./chat.viewmodel.ts";

/**
 * Hook para consumir dados da tela de chat com memoizacao.
 */
export const useChatState = () => useMemo(() => createChatViewModel(), []);
