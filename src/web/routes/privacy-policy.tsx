import { TermsDatasource } from "../features/site/terms/terms.datasource.ts";
import { TermsService } from "../features/site/terms/terms.service.ts";
import { ResponsiveNavbar } from "../islands/navbar/index.ts";
import { MarketingFooter } from "../islands/footer/index.ts";
import { LoginModal } from "../features/auth/view/components/login.modal.tsx";
import { loadLoginViewModel } from "../features/auth/services/auth.services.ts";

export default async function PrivacyPolicyRoute() {
  const service = new TermsService(new TermsDatasource());
  const vmOutcome = await service.getPrivacyPolicy();
  const fallback = {
    title: "Política de Privacidade",
    sections: [] as { heading: string; content: string }[],
    brandName: "Image Express AI",
    termsHref: "/terms-of-use",
    privacyHref: "/privacy-policy",
  };
  const vm = vmOutcome.ok ? vmOutcome.value : fallback;
  const loginModal = loadLoginViewModel();

  return (
    <div class="min-h-screen bg-white text-left text-[#333333]">
      <div class="sticky top-0 z-40 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <ResponsiveNavbar
          brandName={vm.brandName}
          brandHref="/site"
          brandLogoSrc="/images/icon.png"
          brandLogoAlt="IExpress AI"
          primaryAction={{
            label: "Entrar",
            variant: "link",
            href: "/login",
            mode: "modal",
          }}
          secondaryActions={[]}
        />
      </div>
      <main class="mx-auto w-full max-w-4xl px-6 py-10">
        <h1
          class="mb-8"
          style={{
            fontFamily: "'Roboto', sans-serif",
            fontWeight: 800,
            fontSize: "80px",
            lineHeight: 1.1,
            color: "#4A5565",
          }}
        >
          {vm.title}
        </h1>

        <article class="space-y-8">
          {vm.sections.map((s) => (
            <section>
              <h2
                class="mb-2"
                style={{
                  fontFamily: "'Roboto', sans-serif",
                  fontWeight: 500,
                  fontSize: "18px",
                  color: "#6A7282",
                }}
              >
                {s.heading}
              </h2>
              <p
                style={{
                  fontFamily: "'Roboto', sans-serif",
                  fontWeight: 400,
                  fontSize: "20px",
                  color: "#333333",
                }}
              >
                {s.content}
              </p>
            </section>
          ))}
        </article>
      </main>
      <LoginModal
        form={loginModal.form}
        termsHref={loginModal.termsHref}
        privacyHref={loginModal.privacyHref}
      />
      <MarketingFooter termsHref={vm.termsHref} privacyHref={vm.privacyHref} />
    </div>
  );
}
