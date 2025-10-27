import { SiteBanner } from "./components/site.banner.tsx";
import { SiteHeroSection } from "./components/site.hero.tsx";
import { SiteFeaturesGrid } from "./components/site.features.tsx";
import { SiteCalloutSection } from "./components/site.callout.tsx";
import { SiteTestimonialSection } from "./components/site.testimonial.tsx";
import { SiteFooter } from "./components/site.footer.tsx";
import { SiteHeroInfoSection } from "./components/site.hero.info.tsx";
import { SiteWhatsappHero } from "./components/site.whatsapp.tsx";
import { LoginModal } from "../../auth/presenter/components/login.modal.tsx";
import type { SiteViewModel } from "./site.model.ts";

/**
 * Página SSR da Landing Page pública. Recebe o ViewModel serializável.
 */
export const SitePage = ({
  hero,
  features,
  callout,
  testimonial,
  communityLinks,
  whatsappHero,
}: SiteViewModel) => {
  const loginModal = {
    form: {
      title: "Entrar ou cadastrar",
      subtitle:
        "Voce vai poder aproveitar respostas inteligentes e, alem disso, carregar imagens, arquivos e muito mais.",
      submitLabel: "Continuar",
      emailPlaceholder: "Digite seu e-mail",
    },
    termsHref: "/terms-of-use",
    privacyHref: "/privacy-policy",
  } as const;

  return (
    <div
      class="min-h-screen"
      style={{
        backgroundColor: "var(--color-background)",
        color: "var(--color-text-primary)",
      }}
    >
      <SiteBanner />
      <div class="flex min-h-screen flex-col">
        <SiteHeroSection hero={hero} />
        <SiteHeroInfoSection subtitle={hero.subtitle} />
        <SiteWhatsappHero feature={whatsappHero} />
        <SiteFeaturesGrid features={features} />
        <SiteCalloutSection callout={callout} />
        <SiteTestimonialSection testimonial={testimonial} />
      </div>
      <SiteFooter links={communityLinks} />
      <LoginModal
        form={loginModal.form}
        termsHref={loginModal.termsHref}
        privacyHref={loginModal.privacyHref}
      />
    </div>
  );
};
