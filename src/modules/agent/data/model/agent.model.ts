import {
  type AppError,
  createAppError,
  jsonHelper,
  type Result,
  result,
} from "../../../../core/index.ts";
import { Agent } from "../../domain/entities/index.ts";

export interface AgentRecord {
  id: string;
  name: string;
  prompt: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Modelo de persistencia para agente.
 */
export class AgentModel {
  private constructor(private readonly record: AgentRecord) {}

  /**
   * Converte entidade em modelo.
   * Exemplo de uso:
   * ```ts
   * const model = AgentModel.fromEntity(agent);
   * ```
   */
  static fromEntity(agent: Agent): Result<AgentModel, AppError> {
    const snapshot = agent.toSnapshot();
    return result.Success<AgentModel, AppError>(
      new AgentModel({
        id: snapshot.id,
        name: snapshot.name,
        prompt: snapshot.prompt,
        active: snapshot.active,
        created_at: snapshot.createdAt,
        updated_at: snapshot.updatedAt,
      }),
    ).unwrap();
  }

  /**
   * Converte registro em modelo validado.
   * Exemplo de uso:
   * ```ts
   * const model = AgentModel.fromRecord(record);
   * ```
   */
  static fromRecord(record: AgentRecord): Result<AgentModel, AppError> {
    const restored = result.from(
      Agent.restore({
        id: record.id,
        name: record.name,
        prompt: record.prompt,
        active: record.active,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
      }),
    );

    if (restored.isError()) {
      return result.Error<AgentModel, AppError>(restored.ErrorValue()).unwrap();
    }

    return result.Success<AgentModel, AppError>(
      new AgentModel({ ...record }),
    ).unwrap();
  }

  /**
   * Cria modelo a partir de JSON.
   */
  static fromJson(json: string): Result<AgentModel, AppError> {
    const parsed = result.from(jsonHelper.fromJson<AgentRecord>(json));
    if (parsed.isError()) {
      return result.Error<AgentModel, AppError>(
        createAppError(
          "AGENT_MODEL_INVALID_JSON",
          parsed.ErrorValue().message,
        ),
      ).unwrap();
    }

    return AgentModel.fromRecord(parsed.SuccessValue());
  }

  /**
   * Converte modelo em entidade de dominio.
   */
  toEntity(): Result<Agent, AppError> {
    return Agent.restore({
      id: this.record.id,
      name: this.record.name,
      prompt: this.record.prompt,
      active: this.record.active,
      createdAt: this.record.created_at,
      updatedAt: this.record.updated_at,
    });
  }

  /**
   * Serializa modelo para JSON.
   */
  toJson(): Result<string, AppError> {
    const serialized = result.from(jsonHelper.toJson(this.record));
    if (serialized.isError()) {
      return result.Error<string, AppError>(
        createAppError(
          "AGENT_MODEL_SERIALIZATION_FAILED",
          serialized.ErrorValue().message,
        ),
      ).unwrap();
    }
    return result.Success<string, AppError>(serialized.SuccessValue()).unwrap();
  }

  /**
   * Retorna representacao bruta para persistencia.
   */
  toRecord(): AgentRecord {
    return { ...this.record };
  }
}
