import type { TermsDocument } from "../domain/entities/terms.entity.ts";
import type { ITermsRepository } from "../domain/repository/terms.repository.ts";
import termsDoc from "../../../static/terms/terms.json" with { type: "json" };
import privacyDoc from "../../../static/terms/police.json" with {
  type: "json",
};

export class TermsRepository implements ITermsRepository {
  readTermsOfUse(): Promise<TermsDocument> {
    return Promise.resolve(termsDoc as TermsDocument);
  }
  readPrivacyPolicy(): Promise<TermsDocument> {
    return Promise.resolve(privacyDoc as TermsDocument);
  }
}

export const createTermsRepository = (): ITermsRepository =>
  new TermsRepository();
