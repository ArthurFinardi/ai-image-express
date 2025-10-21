import { TermsService } from "../domain/terms.service.ts";
import type { TermsViewModel } from "./terms.model.ts";

const BASE_VM: Pick<TermsViewModel, "brandName" | "termsHref" | "privacyHref"> =
  {
    brandName: "Image Express AI",
    termsHref: "/terms-of-use",
    privacyHref: "/privacy-policy",
  };

export const createTermsOfUseViewModel = async (
  service: TermsService,
): Promise<TermsViewModel> => {
  const doc = await service.readTermsOfUse();
  return { ...BASE_VM, title: doc.title, sections: doc.sections };
};

export const createPrivacyPolicyViewModel = async (
  service: TermsService,
): Promise<TermsViewModel> => {
  const doc = await service.readPrivacyPolicy();
  return { ...BASE_VM, title: doc.title, sections: doc.sections };
};
