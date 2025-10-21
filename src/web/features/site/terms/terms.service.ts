import { type Result, result } from "../../../../core/helpers/index.ts";
import type { ITermsDatasource, TermsDocument } from "./terms.datasource.ts";

export interface TermsViewModel {
  title: string;
  sections: { heading: string; content: string }[];
  brandName: string;
  termsHref: string;
  privacyHref: string;
}

export class TermsService {
  constructor(private readonly datasource: ITermsDatasource) {}

  async getTermsOfUse(): Promise<Result<TermsViewModel, Error>> {
    const doc = result.from(await this.datasource.readTermsOfUse());
    if (doc.isError()) {
      return result.Error<TermsViewModel, Error>(doc.ErrorValue()).unwrap();
    }
    return result.Success<TermsViewModel, Error>(
      this.#toViewModel(doc.SuccessValue()),
    ).unwrap();
  }

  async getPrivacyPolicy(): Promise<Result<TermsViewModel, Error>> {
    const doc = result.from(await this.datasource.readPrivacyPolicy());
    if (doc.isError()) {
      return result.Error<TermsViewModel, Error>(doc.ErrorValue()).unwrap();
    }
    return result.Success<TermsViewModel, Error>(
      this.#toViewModel(doc.SuccessValue()),
    ).unwrap();
  }

  #toViewModel(doc: TermsDocument): TermsViewModel {
    return {
      title: doc.title,
      sections: doc.sections,
      brandName: "Image Express AI",
      termsHref: "/terms-of-use",
      privacyHref: "/privacy-policy",
    };
  }
}
