import { type ComponentChildren, JSX } from "../../../deps.ts";

export interface PageContainerProps extends JSX.HTMLAttributes<HTMLElement> {
  children: ComponentChildren;
}

/**
 * Contêiner padrão para páginas, centralizando conteúdo
 * vertical e horizontalmente. Útil para páginas de login/onboarding.
 *
 * Exemplo:
 * ```tsx
 * <PageContainer class="bg-base-200">
 *   <MySection />
 * </PageContainer>
 * ```
 */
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
