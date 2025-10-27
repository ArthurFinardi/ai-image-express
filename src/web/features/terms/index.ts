import { createTermsRepository } from "./data/terms.repository.ts";
import { TermsService } from "./domain/services/terms.service.impl.ts";
import { TermsPage } from "./presenter/page/terms.page.tsx";
import {
  createPrivacyPolicyViewModel,
  createTermsOfUseViewModel,
} from "./presenter/viewmodel/terms.viewmodel.ts";
export type { TermsViewModel } from "./presenter/model/terms.model.ts";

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
