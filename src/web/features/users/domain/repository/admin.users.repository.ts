import type { UserEntity } from "../entities/user.entity.ts";

export interface IAdminUsersRepository {
  list(params: { q?: string; limit?: number }): Promise<UserEntity[]>;
  getById(id: string): Promise<UserEntity | null>;
  update(
    id: string,
    payload: Partial<UserEntity> & { roles?: string[] },
  ): Promise<void>;
}
