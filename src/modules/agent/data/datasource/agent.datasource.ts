import {
  type AppError,
  createAppError,
  type Result,
  result,
} from "../../../../core/index.ts";
import type { SupabaseClientProvider } from "../../../../core/index.ts";
import { AgentModel, type AgentRecord } from "../model/index.ts";

export interface IAgentDatasource {
  findById(id: string): Promise<Result<AgentModel, AppError>>;
  findByName(term: string): Promise<Result<AgentModel[], AppError>>;
  list(): Promise<Result<AgentModel[], AppError>>;
  insert(model: AgentModel): Promise<Result<AgentModel, AppError>>;
  update(model: AgentModel): Promise<Result<AgentModel, AppError>>;
}

const TABLE = "agents";

/**
 * Datasource Supabase para agentes.
 */
export class AgentDatasource implements IAgentDatasource {
  constructor(private readonly provider: SupabaseClientProvider) {}

  private get client() {
    return this.provider.getClient();
  }

  async findById(id: string): Promise<Result<AgentModel, AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return result.Error<AgentModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    if (!data) {
      return result.Error<AgentModel, AppError>(
        createAppError("AGENT_NOT_FOUND", "Agente nao encontrado"),
      ).unwrap();
    }

    return AgentModel.fromRecord(data as AgentRecord);
  }

  async findByName(term: string): Promise<Result<AgentModel[], AppError>> {
    const pattern = `%${escapeLikePattern(term)}%`;
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .ilike("name", pattern);

    if (error) {
      return result.Error<AgentModel[], AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return mapRecordsToModels(data as AgentRecord[] | null);
  }

  async list(): Promise<Result<AgentModel[], AppError>> {
    const { data, error } = await this.client
      .from(TABLE)
      .select("*")
      .eq("active", true)
      .order("name", { ascending: true });

    if (error) {
      return result.Error<AgentModel[], AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return mapRecordsToModels(data as AgentRecord[] | null);
  }

  async insert(model: AgentModel): Promise<Result<AgentModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .insert([record])
      .select("*")
      .single();

    if (error) {
      return result.Error<AgentModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return AgentModel.fromRecord(data as AgentRecord);
  }

  async update(model: AgentModel): Promise<Result<AgentModel, AppError>> {
    const record = model.toRecord();
    const { data, error } = await this.client
      .from(TABLE)
      .update({
        name: record.name,
        prompt: record.prompt,
        active: record.active,
        updated_at: record.updated_at,
      })
      .eq("id", record.id)
      .select("*")
      .single();

    if (error) {
      return result.Error<AgentModel, AppError>(mapPostgrestError(error))
        .unwrap();
    }

    return AgentModel.fromRecord(data as AgentRecord);
  }
}

const mapPostgrestError = (
  error: { message: string; details?: string },
): AppError => {
  return createAppError(
    "AGENT_DATASOURCE_ERROR",
    "Erro no datasource",
    {
      details: { message: error.message, details: error.details },
    },
  );
};

const escapeLikePattern = (term: string): string => {
  return term.trim().replaceAll("%", "\\%").replaceAll("_", "\\_");
};

const mapRecordsToModels = (
  rows: AgentRecord[] | null,
): Result<AgentModel[], AppError> => {
  const models: AgentModel[] = [];
  for (const record of rows ?? []) {
    const model = result.from(AgentModel.fromRecord(record));
    if (model.isError()) {
      return result.Error<AgentModel[], AppError>(model.ErrorValue()).unwrap();
    }
    models.push(model.SuccessValue());
  }
  return result.Success<AgentModel[], AppError>(models).unwrap();
};
