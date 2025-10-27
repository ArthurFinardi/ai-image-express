import type { HomeGreeting } from "../entities/home.entity.ts";
import type { IHomeRepository } from "../home.repository.ts";
import type { IHomeService } from "./home.service.ts";

export class HomeService implements IHomeService {
  constructor(private readonly repo: IHomeRepository) {}

  async getGreeting(): Promise<HomeGreeting> {
    return await this.repo.getGreeting();
  }
}
