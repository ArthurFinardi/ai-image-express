import { PageContainer } from "../../../shared/components/components.tsx";
import { HomeIncrementer } from "./components/home.incrementer.tsx";
import { useHomeState } from "./home.state.ts";

interface HomeViewProps {
  count: number;
}

export const HomeView = ({ count }: HomeViewProps) => {
  const { greeting, counter } = useHomeState({ count });

  return (
    <PageContainer>
      <h1 class="text-3xl font-semibold text-gray-900">
        {greeting.message}
      </h1>
      <HomeIncrementer counter={counter} />
      <p class="text-gray-600 mt-3">
        Estrutura inicial pronta. Agora você pode construir sua aplicação web em
        Fresh usando a arquitetura modular.
      </p>
    </PageContainer>
  );
};
