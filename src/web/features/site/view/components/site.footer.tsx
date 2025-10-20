import { type SiteCommunityLink } from "../../models/site.models.ts";

interface SiteFooterProps {
  links: SiteCommunityLink[];
}

/**
 * Rodapé com links úteis e texto de direitos autorais.
 */
export const SiteFooter = ({ links }: SiteFooterProps) => (
  <footer class="w-full border-t border-base-300 bg-base-100 py-10">
    <div class="mx-auto flex max-w-6xl flex-col gap-6 px-6 sm:flex-row sm:items-center sm:justify-between">
      <p class="text-sm text-base-content/70">
        © {new Date().getFullYear()}{" "}
        Image Express. Todos os direitos reservados.
      </p>
      <nav class="flex flex-wrap gap-4 text-sm">
        {links.map((link) => (
          <a key={link.href} href={link.href} class="link link-hover">
            {link.label}
          </a>
        ))}
      </nav>
    </div>
  </footer>
);
