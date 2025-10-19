import { useHomeState } from "./home.state.ts";
import { PageContainer } from "../../../shared/components/components.tsx";

export const HomeView = () => {
  const { greeting } = useHomeState();

  return (
    <PageContainer>
      <h1 class="text-3xl font-semibold text-gray-900">
        {greeting.message}
      </h1>
      <p class="text-gray-600 mt-3">
        Estrutura inicial pronta. Agora você pode construir sua aplicação web em
        Fresh usando a arquitetura modular.
      </p>
    </PageContainer>
  );
};
