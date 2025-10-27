import type { TermsDocument } from "../entities/terms.entity.ts";

export interface ITermsService {
  readTermsOfUse(): Promise<TermsDocument>;
  readPrivacyPolicy(): Promise<TermsDocument>;
}
