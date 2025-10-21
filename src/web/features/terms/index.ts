import { createTermsRepository } from "./data/terms.repository.ts";
import { TermsService } from "./domain/terms.service.ts";
import { TermsPage } from "./view/terms.page.tsx";
import {
  createPrivacyPolicyViewModel,
  createTermsOfUseViewModel,
} from "./view/terms.viewmodel.ts";
export type { TermsViewModel } from "./view/terms.model.ts";

export const loadTermsOfUseFeature = async () => {
  const repo = createTermsRepository();
  const service = new TermsService(repo);
  const vm = await createTermsOfUseViewModel(service);
  return { TermsPage, vm };
};

export const loadPrivacyPolicyFeature = async () => {
  const repo = createTermsRepository();
  const service = new TermsService(repo);
  const vm = await createPrivacyPolicyViewModel(service);
  return { TermsPage, vm };
};

export { TermsPage };
