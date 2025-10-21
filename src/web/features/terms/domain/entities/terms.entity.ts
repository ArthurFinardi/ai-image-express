export interface TermsSection {
  heading: string;
  content: string;
}

export interface TermsDocument {
  title: string;
  sections: TermsSection[];
}
