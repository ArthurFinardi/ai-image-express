import { type ComponentChildren, JSX } from "../../../deps.ts";

export interface PageContainerProps extends JSX.HTMLAttributes<HTMLElement> {
  children: ComponentChildren;
}

export const PageContainer = (
  { children, class: className = "", ...rest }: PageContainerProps,
): JSX.Element => (
  <main
    class={`min-h-screen flex flex-col items-center justify-center gap-10 px-6 py-12 ${className}`}
    {...rest}
  >
    {children}
  </main>
);
