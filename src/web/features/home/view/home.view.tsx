import { PageContainer } from "../../../shared/components/components.tsx";
import { useHomeState } from "./home.state.ts";

/**
 * Página inicial responsiva com navbar e formulário de autenticação.
 */
export const HomeView = () => {
  const { projectName, greeting, formTitle, submitLabel, formLinks } =
    useHomeState();

  return (
    <PageContainer class="bg-base-200 text-base-content">
      <header class="navbar bg-base-100 shadow-sm rounded-box w-full max-w-3xl">
        <div class="flex-1">
          <span class="text-2xl font-semibold">{projectName}</span>
        </div>
      </header>

      <section class="card w-full max-w-md bg-base-100 shadow-xl">
        <div class="card-body gap-6">
          <header class="space-y-1">
            <h1 class="card-title text-2xl">{formTitle}</h1>
            <p class="text-sm text-base-content/70">
              {greeting.message}
            </p>
          </header>

          <form class="flex flex-col gap-4">
            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">E-mail</span>
              </div>
              <input
                type="email"
                name="email"
                required
                placeholder="seu@email.com"
                class="input input-bordered w-full"
              />
            </label>

            <label class="form-control w-full">
              <div class="label">
                <span class="label-text">Senha</span>
              </div>
              <input
                type="password"
                name="password"
                required
                placeholder="••••••••"
                class="input input-bordered w-full"
              />
            </label>

            <button type="submit" class="btn btn-primary w-full">
              {submitLabel}
            </button>
          </form>

          <div class="flex flex-col gap-2 text-sm">
            <a href={formLinks.createAccount} class="link link-hover">
              Criar conta
            </a>
            <a href={formLinks.forgotPassword} class="link link-hover">
              Recuperar senha
            </a>
          </div>
        </div>
      </section>
    </PageContainer>
  );
};
