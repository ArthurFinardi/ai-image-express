import { loadTermsOfUseFeature } from "../features/terms/index.ts";

export default async function TermsOfUseRoute() {
  const { vm, TermsPage } = await loadTermsOfUseFeature();
  return <TermsPage {...vm} />;
}
