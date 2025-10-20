import LoginModalIsland, {
  type LoginModalProps,
} from "../../../../islands/auth/LoginModal.client.tsx";

/**
 * Modal de login (versão island): renderiza o island client-side diretamente
 * para garantir a hidratação do Fresh.
 */
export const LoginModal = (props: LoginModalProps) => (
  <LoginModalIsland {...props} />
);

export type { LoginModalProps };
