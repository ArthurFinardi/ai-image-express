import type { TermsDocument } from "../entities/terms.entity.ts";
import type { ITermsRepository } from "../repository/terms.repository.ts";
import type { ITermsService } from "./terms.service.ts";

export class TermsService implements ITermsService {
  constructor(private readonly repo: ITermsRepository) {}

  readTermsOfUse(): Promise<TermsDocument> {
    return this.repo.readTermsOfUse();
  }

  readPrivacyPolicy(): Promise<TermsDocument> {
    return this.repo.readPrivacyPolicy();
  }
}
