import type { HomeGreeting } from "../models/home.models.ts";

export const loadHomeGreeting = (): HomeGreeting => ({
  message: "Hello from Fresh!",
});
