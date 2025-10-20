import type { LoginFormConfig } from "../../../models/auth.models.ts";

const gradientStyle = {
  backgroundImage:
    "linear-gradient(135deg, #FFFFFF 0%, #BEDBFF 35%, #7BF1A8 65%, #FFDA1F 100%)",
};

interface LoginFormProps {
  form: LoginFormConfig;
}

/**
 * Formulario de login com gradient identico ao hero da landing page.
 */
export const LoginForm = ({ form }: LoginFormProps) => (
  <section class="flex w-full justify-center px-6 py-16">
    <div
      class="w-full max-w-md rounded-3xl p-[1px] shadow-2xl"
      style={gradientStyle}
    >
      <div
        class="rounded-[calc(1.5rem-4px)] p-8"
        style={{
          backgroundColor: "var(--color-hero-surface)",
        }}
      >
        <div class="mb-6 space-y-2 text-center">
          <h1 class="text-2xl font-bold text-base-content">{form.title}</h1>
          <p class="text-sm text-base-content/70">{form.subtitle}</p>
        </div>
        <form class="space-y-4">
          <label class="form-control w-full">
            <span class="label-text">E-mail</span>
            <input
              type="email"
              name="email"
              placeholder={form.emailPlaceholder}
              class="input input-bordered w-full"
              required
            />
          </label>
          <label class="form-control w-full">
            <span class="label-text">Senha</span>
            <input
              type="password"
              name="password"
              placeholder={form.passwordPlaceholder}
              class="input input-bordered w-full"
              required
            />
          </label>
          <div class="flex items-center justify-between text-sm">
            <a
              class="link link-hover text-primary"
              href={form.forgotPasswordHref}
            >
              {form.forgotPasswordLabel}
            </a>
            <a class="link link-hover text-primary" href={form.signupHref}>
              {form.signupLabel}
            </a>
          </div>
          <button type="submit" class="btn btn-primary btn-block">
            {form.submitLabel}
          </button>
        </form>
      </div>
    </div>
  </section>
);
