export interface LoginFormConfig {
  title: string;
  subtitle: string;
  submitLabel: string;
  emailPlaceholder: string;
}

export interface LoginPageViewModel {
  brandName: string;
  form: LoginFormConfig;
  termsHref: string;
  privacyHref: string;
}
