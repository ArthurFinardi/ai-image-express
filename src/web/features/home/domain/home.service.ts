import type { HomeGreeting } from "./entities/home.entity.ts";
import type { IHomeRepository } from "./home.repository.ts";

export class HomeService {
  constructor(private readonly repo: IHomeRepository) {}

  async getGreeting(): Promise<HomeGreeting> {
    return await this.repo.getGreeting();
  }
}
