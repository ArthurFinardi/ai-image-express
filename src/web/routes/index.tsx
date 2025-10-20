import { SiteView } from "../features/site/site.ts";

/**
 * Landing page pública acessível em `/`.
 */
export default function IndexRoute() {
  return <SiteView />;
}
