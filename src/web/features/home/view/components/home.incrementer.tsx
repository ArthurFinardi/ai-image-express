import type { HomeCounterView } from "../home.viewmodel.ts";

interface HomeIncrementerProps {
  counter: HomeCounterView;
}

export const HomeIncrementer = ({ counter }: HomeIncrementerProps) => (
  <section class="flex flex-col items-center gap-3">
    <span class="text-xl font-medium text-gray-800">
      Contador: {counter.value}
    </span>
    <div class="flex gap-4">
      <a
        href={counter.decrementHref}
        class="rounded-md border border-gray-300 px-4 py-2 text-lg font-semibold text-gray-700 transition hover:bg-gray-100"
      >
        -
      </a>
      <a
        href={counter.incrementHref}
        class="rounded-md border border-gray-900 bg-gray-900 px-4 py-2 text-lg font-semibold text-white transition hover:bg-gray-800"
      >
        +
      </a>
    </div>
  </section>
);
