import type { LoginFormConfig } from "../../domain/entities/auth.entity.ts";

const gradientStyle = {
  backgroundImage:
    "linear-gradient(135deg, #FFFFFF 0%, #BEDBFF 35%, #7BF1A8 65%, #FFDA1F 100%)",
};

interface LoginFormProps {
  form: LoginFormConfig;
}

export const LoginFormCard = ({ form }: LoginFormProps) => (
  <form class="space-y-6">
    <label class="form-control w-full">
      <span class="label-text text-base-content/80">E-mail</span>
      <input
        type="email"
        name="email"
        placeholder={form.emailPlaceholder}
        class="input input-bordered w-full"
        required
      />
    </label>
    <button
      type="submit"
      class="btn btn-primary btn-block text-base font-semibold"
    >
      {form.submitLabel}
    </button>
  </form>
);

/**
 * Formulario simplificado de login/cadastro inicial.
 */
export const LoginForm = ({ form }: LoginFormProps) => (
  <section class="flex w-full justify-center px-6 py-16">
    <div
      class="w-full max-w-md rounded-3xl p-[1px] shadow-2xl"
      style={gradientStyle}
    >
      <div
        class="rounded-[calc(1.5rem-4px)] bg-base-100 p-8"
        style={{
          backgroundColor: "var(--color-hero-surface)",
        }}
      >
        <div class="mb-6 space-y-3 text-center">
          <h1 class="text-3xl font-bold text-base-content">{form.title}</h1>
          <p class="text-sm leading-relaxed text-base-content/70">
            {form.subtitle}
          </p>
        </div>
        <LoginFormCard form={form} />
      </div>
    </div>
  </section>
);
