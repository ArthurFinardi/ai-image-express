import { createAuthRepository } from "./data/auth.repository.ts";
import { AuthService } from "./domain/auth.service.ts";
import { createLoginViewModel } from "./view/login.viewmodel.ts";
import { LoginPage } from "./view/login.page.tsx";
export type { LoginViewModel } from "./view/login.model.ts";

export const loadAuthFeature = async () => {
  const repo = createAuthRepository();
  const service = new AuthService(repo);
  const vm = await createLoginViewModel(service);
  return { LoginPage, vm };
};

export { LoginPage };
