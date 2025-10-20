import { type SiteCallout } from "../../models/site.models.ts";

interface SiteCalloutSectionProps {
  callout: SiteCallout;
}

/**
 * Seção destacando diferencial do produto.
 */
export const SiteCalloutSection = ({ callout }: SiteCalloutSectionProps) => (
  <section class="w-full bg-secondary/10 py-20">
    <div class="mx-auto max-w-4xl space-y-4 px-6 text-center">
      <p class="text-sm font-semibold uppercase tracking-wide text-secondary">
        {callout.eyebrow}
      </p>
      <h2 class="text-3xl font-bold text-base-content sm:text-4xl">
        {callout.title}
      </h2>
      <p class="text-lg text-base-content/80">
        {callout.description}
      </p>
    </div>
  </section>
);
