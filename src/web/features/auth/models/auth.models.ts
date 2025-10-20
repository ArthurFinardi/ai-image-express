export interface LoginFormConfig {
  title: string;
  subtitle: string;
  submitLabel: string;
  emailPlaceholder: string;
  passwordPlaceholder: string;
  forgotPasswordLabel: string;
  forgotPasswordHref: string;
  signupLabel: string;
  signupHref: string;
}

export interface LoginPageViewModel {
  brandName: string;
  form: LoginFormConfig;
  footerText: string;
}
