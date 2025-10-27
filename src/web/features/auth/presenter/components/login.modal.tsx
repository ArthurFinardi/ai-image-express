import AuthFlowModalIsland, {
  type AuthFlowModalProps as LoginModalProps,
} from "../../../../islands/auth/AuthFlowModal.client.tsx";

/**
 * Modal de login (versão island): renderiza o island client-side diretamente
 * para garantir a hidratação do Fresh.
 */
export const LoginModal = (props: LoginModalProps) => (
  <AuthFlowModalIsland {...props} />
);

export type { LoginModalProps };
