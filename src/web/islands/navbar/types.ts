export type NavbarActionVariant = "outline" | "icon" | "link";

export interface NavbarAction {
  label: string;
  href: string;
  variant: NavbarActionVariant;
  iconClass?: string;
  ariaLabel?: string;
}

export interface ResponsiveNavbarProps {
  brandName: string;
  brandHref: string;
  brandLogoSrc: string;
  brandLogoAlt: string;
  brandLogoSize?: number;
  primaryAction: NavbarAction;
  secondaryActions: NavbarAction[];
}
