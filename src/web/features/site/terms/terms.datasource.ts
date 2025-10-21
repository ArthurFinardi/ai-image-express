import {
  jsonHelper,
  type Result,
  result,
} from "../../../../core/helpers/index.ts";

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

const TERMS_PATH = "src/web/static/terms/terms.json";
const PRIVACY_PATH = "src/web/static/terms/police.json";

export class TermsDatasource implements ITermsDatasource {
  async #readFile(path: string): Promise<Result<TermsDocument, Error>> {
    try {
      const content = await Deno.readTextFile(path);
      const parsed = result.from(jsonHelper.fromJson<TermsDocument>(content));
      if (parsed.isError()) return result.Error(parsed.ErrorValue()).unwrap();
      return result.Success(parsed.SuccessValue()).unwrap();
    } catch (error) {
      return result
        .Error<TermsDocument, Error>(
          error instanceof Error ? error : new Error(String(error)),
        )
        .unwrap();
    }
  }

  async readTermsOfUse(): Promise<Result<TermsDocument, Error>> {
    return await this.#readFile(TERMS_PATH);
  }

  async readPrivacyPolicy(): Promise<Result<TermsDocument, Error>> {
    return await this.#readFile(PRIVACY_PATH);
  }
}
