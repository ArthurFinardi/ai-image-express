import { LoginView } from "../features/auth/auth.ts";

/**
 * Rota publica de login acessivel em `/login`.
 */
export default function LoginRoute() {
  return <LoginView />;
}
