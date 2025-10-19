import { loadHomeGreeting } from "../services/home.services.ts";
import type { HomeGreeting } from "../models/home.models.ts";

export interface HomeViewModel {
  greeting: HomeGreeting;
}

export const createHomeViewModel = (): HomeViewModel => ({
  greeting: loadHomeGreeting(),
});
