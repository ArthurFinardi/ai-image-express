import type { HomeGreeting } from "../domain/entities/home.entity.ts";
import type { IHomeRepository } from "../domain/home.repository.ts";

/**
 * Implementação padrão do repositório da Home.
 *
 * Observação: por enquanto retorna um valor estático (stub). Quando houver
 * backend/endpoint, adapte este repositório para usar `core/infra/http` ou
 * o client de dados apropriado.
 */
export class HomeRepository implements IHomeRepository {
  getGreeting(): Promise<HomeGreeting> {
    return Promise.resolve({
      message: "Entre com suas credenciais para continuar.",
    });
  }
}

/**
 * Fábrica simples para criar a instância do repositório.
 * Útil para injeção em services/viewmodels.
 */
export const createHomeRepository = (): IHomeRepository => new HomeRepository();
