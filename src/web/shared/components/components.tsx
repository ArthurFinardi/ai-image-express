import { JSX } from "preact";
import type { ComponentChildren } from "preact";

export interface PageContainerProps extends JSX.HTMLAttributes<HTMLDivElement> {
  children: ComponentChildren;
}

export const PageContainer = (
  { children, class: className = "", ...rest }: PageContainerProps,
) => (
  <main
    class={`min-h-screen bg-white text-gray-900 flex flex-col items-center justify-center gap-4 px-6 ${className}`}
    {...rest}
  >
    {children}
  </main>
);
