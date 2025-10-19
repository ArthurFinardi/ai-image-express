import type { SupabaseClientProvider } from "../../../core/index.ts";
import { UserDatasource, UserRepository } from "../data/index.ts";
import {
  type IUserRepository,
  type UserService,
  UserServiceImpl,
} from "../domain/index.ts";
import { type IUserViewModel, UserViewModel } from "./user.viewmodel.ts";
import { createUserApi } from "./user.api.ts";

export interface UserModuleBindings {
  datasource: UserDatasource;
  repository: IUserRepository;
  service: UserService;
  viewModel: IUserViewModel;
  api: ReturnType<typeof createUserApi>;
}

export const createUserModule = (
  provider: SupabaseClientProvider,
): UserModuleBindings => {
  const datasource = new UserDatasource(provider);
  const repository: IUserRepository = new UserRepository(datasource);
  const service: UserService = new UserServiceImpl(repository);
  const viewModel: IUserViewModel = new UserViewModel(service);
  const api = createUserApi(viewModel);

  return {
    datasource,
    repository,
    service,
    viewModel,
    api,
  };
};

export { createUserApi } from "./user.api.ts";
export { UserViewModel } from "./user.viewmodel.ts";
export type { IUserViewModel } from "./user.viewmodel.ts";
