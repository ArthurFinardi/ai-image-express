import type { HomeGreeting } from "../domain/entities/home.entity.ts";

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
}
