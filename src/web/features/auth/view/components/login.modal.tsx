import type { LoginModalProps } from "../../../../islands/auth/index.ts";
import { LoginModalIsland } from "../../../../islands/auth/index.ts";

/**
 * Modal de login reutilizável que encapsula o island client-side.
 */
export const LoginModal = (props: LoginModalProps) => (
  <LoginModalIsland {...props} />
);

export type { LoginModalProps };
