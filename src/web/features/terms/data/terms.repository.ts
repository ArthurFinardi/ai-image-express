import type { TermsDocument } from "../domain/entities/terms.entity.ts";
import type { ITermsRepository } from "../domain/terms.repository.ts";
import termsDoc from "../../../static/terms/terms.json" with { type: "json" };
import privacyDoc from "../../../static/terms/police.json" with {
  type: "json",
};

export class TermsRepository implements ITermsRepository {
  async readTermsOfUse(): Promise<TermsDocument> {
    return termsDoc as TermsDocument;
  }
  async readPrivacyPolicy(): Promise<TermsDocument> {
    return privacyDoc as TermsDocument;
  }
}

export const createTermsRepository = (): ITermsRepository =>
  new TermsRepository();
