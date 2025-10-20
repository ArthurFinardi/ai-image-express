export interface SiteHero {
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryActionLabel: string;
  secondaryActionHref: string;
  highlightCode: string[];
}

export interface SiteFeature {
  id: string;
  title: string;
  description: string;
  image: string;
}

export interface SiteCallout {
  eyebrow: string;
  title: string;
  description: string;
}

export interface SiteTestimonial {
  quote: string;
  author: string;
  role: string;
}

export interface SiteCommunityLink {
  label: string;
  href: string;
}

export interface SiteViewModel {
  hero: SiteHero;
  features: SiteFeature[];
  callout: SiteCallout;
  testimonial: SiteTestimonial;
  communityLinks: SiteCommunityLink[];
  whatsappHero: SiteFeature;
}
