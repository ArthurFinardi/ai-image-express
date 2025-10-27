import ResponsiveNavbar from "../../../../islands/navbar/ResponsiveNavbar.client.tsx";
import { MarketingFooter } from "../../../../shared/components/MarketingFooter.tsx";
import { LoginModal } from "../../../auth/presenter/components/login.modal.tsx";
import type { TermsViewModel } from "../model/terms.model.ts";

export const TermsPage = (
  { title, sections, brandName, termsHref, privacyHref }: TermsViewModel,
) => (
  <div class="min-h-screen bg-white text-left text-[#333333]">
    <div class="sticky top-0 z-40 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <ResponsiveNavbar
        brandName={brandName}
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
        {title}
      </h1>
      <article class="space-y-8">
        {sections.map((s) => (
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
    <MarketingFooter termsHref={termsHref} privacyHref={privacyHref} />
    <LoginModal
      form={{
        title: "Entrar ou cadastrar",
        subtitle:
          "Voce vai poder aproveitar respostas inteligentes e, alem disso, carregar imagens, arquivos e muito mais.",
        submitLabel: "Continuar",
        emailPlaceholder: "Digite seu e-mail",
      }}
      termsHref={termsHref}
      privacyHref={privacyHref}
    />
  </div>
);
