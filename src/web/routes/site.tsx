import { loadSiteFeature } from "../features/site/index.ts";

/**
 * Landing page publica acessivel em `/site`.
 */
export default async function SiteRoute() {
  const { SitePage, vm } = await loadSiteFeature();
  return <SitePage {...vm} />;
}
