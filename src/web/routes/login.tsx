import { loadAuthFeature } from "../features/auth/index.ts";

/**
 * Rota publica de login acessivel em `/login`.
 */
export default async function LoginRoute() {
  const { LoginPage, vm } = await loadAuthFeature();
  return <LoginPage {...vm} />;
}
