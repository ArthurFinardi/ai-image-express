import type { Handlers, PageProps } from "$fresh/server.ts";
import { loadHomeFeature } from "../features/home/index.ts";
import type { HomeViewModel } from "../features/home/view/home.model.ts";
import { HomePage } from "../features/home/index.ts";

export const handler: Handlers<HomeViewModel> = {
  async GET(_req, ctx) {
    const { vm } = await loadHomeFeature();
    return ctx.render(vm);
  },
};

export default function HomeRoute(props: PageProps<HomeViewModel>) {
  return <HomePage {...props.data} />;
}
