import { type SiteFeature } from "../../models/site.models.ts";

interface SiteFeaturesGridProps {
  features: SiteFeature[];
}

/**
 * Grid de features com ícones e descrições.
 */
export const SiteFeaturesGrid = ({ features }: SiteFeaturesGridProps) => (
  <section class="w-full bg-base-100 py-20">
    <div class="mx-auto max-w-5xl px-6">
      <div class="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <article
            key={feature.id}
            class="card h-full border border-base-300 bg-base-100 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div class="card-body space-y-4 px-4 pb-6 pt-6 text-center">
              <div class="flex w-full justify-center">
                <img
                  src={feature.image}
                  alt={feature.title}
                  class="h-60 w-60 object-contain"
                />
              </div>
              <h3 class="text-xl font-semibold text-base-content">
                {feature.title}
              </h3>
              <p class="text-base text-base-content/80">
                {feature.description}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  </section>
);
