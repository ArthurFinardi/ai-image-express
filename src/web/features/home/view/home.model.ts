import type { HomeGreeting } from "../domain/entities/home.entity.ts";

export type HomeSection = "dashboard" | "orders" | "chat" | "settings";

export interface HomeFormLinks {
  createAccount: string;
  forgotPassword: string;
}

export interface HomeViewModel {
  projectName: string;
  greeting: HomeGreeting;
  formTitle: string;
  submitLabel: string;
  formLinks: HomeFormLinks;
  section?: HomeSection;
}
