import { type SiteTestimonial } from "../../models/site.models.ts";

interface SiteTestimonialSectionProps {
  testimonial: SiteTestimonial;
}

/**
 * Depoimento de cliente com destaque tipográfico.
 */
export const SiteTestimonialSection = (
  { testimonial }: SiteTestimonialSectionProps,
) => (
  <section class="w-full bg-base-100 py-20">
    <div class="mx-auto max-w-4xl px-6 text-center">
      <blockquote class="text-2xl font-medium text-base-content/90 sm:text-3xl">
        “{testimonial.quote}”
      </blockquote>
      <div class="mt-6 text-base-content/70">
        <p class="font-semibold">{testimonial.author}</p>
        <p>{testimonial.role}</p>
      </div>
    </div>
  </section>
);
