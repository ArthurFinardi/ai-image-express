import { createAuthRepository } from "./data/repository/auth.repository.ts";
import { AuthService } from "./domain/services/auth.service.impl.ts";
import { createLoginViewModel } from "./presenter/viewmodel/login.viewmodel.ts";
import { LoginPage } from "./presenter/page/login.page.tsx";
export type { LoginViewModel } from "./presenter/model/login.model.ts";

export const loadAuthFeature = async () => {
  const repo = createAuthRepository();
  const service = new AuthService(repo);
  const vm = await createLoginViewModel(service);
  return { LoginPage, vm };
};

export { LoginPage };
