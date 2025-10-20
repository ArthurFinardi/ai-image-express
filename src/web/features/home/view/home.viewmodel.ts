import { loadHomeGreeting } from "../services/home.services.ts";
import type { HomeGreeting } from "../models/home.models.ts";

export interface HomeCounterView {
  value: number;
  incrementHref: string;
  decrementHref: string;
}

export interface HomeViewModel {
  greeting: HomeGreeting;
  counter: HomeCounterView;
}

export interface CreateHomeViewModelOptions {
  count: number;
}

const buildCounterView = (count: number): HomeCounterView => ({
  value: count,
  incrementHref: `/?count=${count + 1}`,
  decrementHref: `/?count=${count - 1}`,
});

export const createHomeViewModel = (
  options: CreateHomeViewModelOptions,
): HomeViewModel => {
  const counter = buildCounterView(options.count);
  return {
    greeting: loadHomeGreeting(),
    counter,
  };
};
