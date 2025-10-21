import { type Result, result } from "../../../../core/helpers/index.ts";
import termsDoc from "../../../static/terms/terms.json" with { type: "json" };
import privacyDoc from "../../../static/terms/police.json" with {
  type: "json",
};

export interface TermsSection {
  heading: string;
  content: string;
}

export interface TermsDocument {
  title: string;
  sections: TermsSection[];
}

export interface ITermsDatasource {
  readTermsOfUse(): Promise<Result<TermsDocument, Error>>;
  readPrivacyPolicy(): Promise<Result<TermsDocument, Error>>;
}

export class TermsDatasource implements ITermsDatasource {
  async readTermsOfUse(): Promise<Result<TermsDocument, Error>> {
    try {
      return result.Success<TermsDocument, Error>(termsDoc as TermsDocument)
        .unwrap();
    } catch (error) {
      return result.Error<TermsDocument, Error>(
        error instanceof Error ? error : new Error(String(error)),
      ).unwrap();
    }
  }

  async readPrivacyPolicy(): Promise<Result<TermsDocument, Error>> {
    try {
      return result
        .Success<TermsDocument, Error>(privacyDoc as TermsDocument)
        .unwrap();
    } catch (error) {
      return result.Error<TermsDocument, Error>(
        error instanceof Error ? error : new Error(String(error)),
      ).unwrap();
    }
  }
}
