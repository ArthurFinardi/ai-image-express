import {
  type AppError,
  createAppError,
  jsonHelper,
  type Result,
  result,
} from "../../../../core/index.ts";
import { Customer } from "../../domain/entities/index.ts";

export interface CustomerRecord {
  id: string;
  external_ref: string;
  name: string;
  email: string;
  phone: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Modelo de persistencia para clientes.
 */
export class CustomerModel {
  private constructor(private readonly record: CustomerRecord) {}

  /**
   * Cria modelo a partir da entidade de dominio.
   * Exemplo de uso:
   * ```ts
   * const model = CustomerModel.fromEntity(customer);
   * ```
   */
  static fromEntity(entity: Customer): Result<CustomerModel, AppError> {
    const snapshot = entity.toSnapshot();
    return result.Success<CustomerModel, AppError>(
      new CustomerModel({
        id: snapshot.id,
        external_ref: snapshot.externalRef,
        name: snapshot.name,
        email: snapshot.email,
        phone: snapshot.phone,
        active: snapshot.active,
        created_at: snapshot.createdAt,
        updated_at: snapshot.updatedAt,
      }),
    ).unwrap();
  }

  /**
   * Cria modelo a partir do registro do banco.
   * Exemplo de uso:
   * ```ts
   * const modelOutcome = CustomerModel.fromRecord(record);
   * ```
   */
  static fromRecord(record: CustomerRecord): Result<CustomerModel, AppError> {
    const restored = result.from(
      Customer.restore({
        id: record.id,
        externalRef: record.external_ref,
        name: record.name,
        email: record.email,
        phone: record.phone,
        active: record.active,
        createdAt: record.created_at,
        updatedAt: record.updated_at,
      }),
    );
    if (restored.isError()) {
      return result.Error<CustomerModel, AppError>(restored.ErrorValue())
        .unwrap();
    }

    return result.Success<CustomerModel, AppError>(
      new CustomerModel({ ...record }),
    ).unwrap();
  }

  /**
   * Converte JSON em modelo.
   * Exemplo de uso:
   * ```ts
   * const model = CustomerModel.fromJson(jsonString);
   * ```
   */
  static fromJson(json: string): Result<CustomerModel, AppError> {
    const parsed = result.from(jsonHelper.fromJson<CustomerRecord>(json));
    if (parsed.isError()) {
      return result.Error<CustomerModel, AppError>(
        createAppError(
          "CUSTOMER_MODEL_INVALID_JSON",
          parsed.ErrorValue().message,
        ),
      ).unwrap();
    }
    return CustomerModel.fromRecord(parsed.SuccessValue());
  }

  /**
   * Converte modelo em entidade de dominio.
   */
  toEntity(): Result<Customer, AppError> {
    return Customer.restore({
      id: this.record.id,
      externalRef: this.record.external_ref,
      name: this.record.name,
      email: this.record.email,
      phone: this.record.phone,
      active: this.record.active,
      createdAt: this.record.created_at,
      updatedAt: this.record.updated_at,
    });
  }

  /**
   * Serializa o modelo em JSON.
   */
  toJson(): Result<string, AppError> {
    const serialized = result.from(jsonHelper.toJson(this.record));
    if (serialized.isError()) {
      return result.Error<string, AppError>(
        createAppError(
          "CUSTOMER_MODEL_SERIALIZATION_FAILED",
          serialized.ErrorValue().message,
        ),
      ).unwrap();
    }

    return result.Success<string, AppError>(serialized.SuccessValue()).unwrap();
  }

  /**
   * Retorna representacao bruta para o datasource.
   */
  toRecord(): CustomerRecord {
    return { ...this.record };
  }
}
