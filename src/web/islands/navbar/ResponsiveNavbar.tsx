import ResponsiveNavbarClient from "./ResponsiveNavbar.client.tsx";
import type { ResponsiveNavbarProps } from "./types.ts";

/**
 * Wrapper server-side que delega para o island com estado.
 */
export const ResponsiveNavbar = (props: ResponsiveNavbarProps) => (
  <ResponsiveNavbarClient {...props} />
);

export type { ResponsiveNavbarProps };
