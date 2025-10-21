import { loadPrivacyPolicyFeature } from "../features/terms/index.ts";

export default async function PrivacyPolicyRoute() {
  const { vm, TermsPage } = await loadPrivacyPolicyFeature();
  return <TermsPage {...vm} />;
}
