import type { TermsDocument } from "./entities/terms.entity.ts";
import type { ITermsRepository } from "./terms.repository.ts";

export class TermsService {
  constructor(private readonly repo: ITermsRepository) {}

  readTermsOfUse(): Promise<TermsDocument> {
    return this.repo.readTermsOfUse();
  }

  readPrivacyPolicy(): Promise<TermsDocument> {
    return this.repo.readPrivacyPolicy();
  }
}
