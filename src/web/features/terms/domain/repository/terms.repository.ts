import type { TermsDocument } from "../entities/terms.entity.ts";

export interface ITermsRepository {
  readTermsOfUse(): Promise<TermsDocument>;
  readPrivacyPolicy(): Promise<TermsDocument>;
}
