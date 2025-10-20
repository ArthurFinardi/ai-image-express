import { useMemo } from "../../../../deps.ts";
import { createLoginViewModel } from "./login.viewmodel.ts";

/**
 * Hook com memoizacao para consumir os dados da tela de login.
 */
export const useLoginState = () => useMemo(() => createLoginViewModel(), []);
