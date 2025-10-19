import type { SupabaseClientProvider } from "../../../core/index.ts";
import { AgentDatasource, AgentRepository } from "../data/index.ts";
import {
  type AgentService,
  AgentServiceImpl,
  type IAgentRepository,
} from "../domain/index.ts";
import { AgentViewModel, type IAgentViewModel } from "./agent.viewmodel.ts";
import { createAgentApi } from "./agent.api.ts";

export interface AgentModuleBindings {
  datasource: AgentDatasource;
  repository: IAgentRepository;
  service: AgentService;
  viewModel: IAgentViewModel;
  api: ReturnType<typeof createAgentApi>;
}

export const createAgentModule = (
  provider: SupabaseClientProvider,
): AgentModuleBindings => {
  const datasource = new AgentDatasource(provider);
  const repository: IAgentRepository = new AgentRepository(datasource);
  const service: AgentService = new AgentServiceImpl(repository);
  const viewModel: IAgentViewModel = new AgentViewModel(service);
  const api = createAgentApi(viewModel);

  return {
    datasource,
    repository,
    service,
    viewModel,
    api,
  };
};

export { createAgentApi } from "./agent.api.ts";
export { AgentViewModel } from "./agent.viewmodel.ts";
export type { IAgentViewModel } from "./agent.viewmodel.ts";
