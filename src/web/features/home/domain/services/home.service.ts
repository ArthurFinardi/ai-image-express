import type { HomeGreeting } from "../entities/home.entity.ts";

export interface IHomeService {
  getGreeting(): Promise<HomeGreeting>;
}
