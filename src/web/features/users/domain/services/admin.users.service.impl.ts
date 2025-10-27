import type { UserEntity } from "../entities/user.entity.ts";
import type { IAdminUsersRepository } from "../repository/admin.users.repository.ts";
import type { IAdminUsersService } from "./admin.users.service.ts";

export class AdminUsersService implements IAdminUsersService {
  constructor(private readonly repo: IAdminUsersRepository) {}

  list(params: { q?: string; limit?: number }): Promise<UserEntity[]> {
    return this.repo.list(params);
  }

  getById(id: string): Promise<UserEntity | null> {
    return this.repo.getById(id);
  }

  async update(
    id: string,
    payload: Partial<UserEntity> & { roles?: string[] },
  ): Promise<void> {
    await this.repo.update(id, payload);
  }
}
