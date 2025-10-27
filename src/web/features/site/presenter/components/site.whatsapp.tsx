import { type SiteFeature } from "../model/site.model.ts";

interface Props {
  feature: SiteFeature;
}

export const SiteWhatsappHero = ({ feature }: Props) => (
  <section class="w-full bg-base-100 py-10">
    <div class="mx-auto flex max-w-5xl flex-col items-center gap-4 px-6 text-center">
      <img
        src={feature.image}
        alt={feature.title}
        class="h-40 w-auto object-contain"
      />
      <h3 class="text-xl font-semibold">{feature.title}</h3>
      <p class="text-base text-base-content/80">{feature.description}</p>
    </div>
  </section>
);
