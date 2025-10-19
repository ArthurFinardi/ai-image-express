import type { SupabaseClientProvider } from "../../../core/index.ts";
import {
  SystemLogDatasource,
  SystemLogRepository,
} from "../data/index.ts";
import {
  SystemLogServiceImpl,
  type SystemLogService,
} from "../domain/index.ts";
import {
  SystemLogViewModel,
  type ISystemLogViewModel,
} from "./system_log.viewmodel.ts";
import { createSystemLogApi } from "./system_log.api.ts";

export interface SystemLogModuleBindings {
  datasource: SystemLogDatasource;
  repository: SystemLogRepository;
  service: SystemLogService;
  viewModel: ISystemLogViewModel;
  api: ReturnType<typeof createSystemLogApi>;
}

export const createSystemLogModule = (
  provider: SupabaseClientProvider,
): SystemLogModuleBindings => {
  const datasource = new SystemLogDatasource(provider);
  const repository = new SystemLogRepository(datasource);
  const service: SystemLogService = new SystemLogServiceImpl(repository);
  const viewModel: ISystemLogViewModel = new SystemLogViewModel(service);
  const api = createSystemLogApi(viewModel);

  return {
    datasource,
    repository,
    service,
    viewModel,
    api,
  };
};

export { createSystemLogApi } from "./system_log.api.ts";
export { SystemLogViewModel } from "./system_log.viewmodel.ts";
export type { ISystemLogViewModel } from "./system_log.viewmodel.ts";
