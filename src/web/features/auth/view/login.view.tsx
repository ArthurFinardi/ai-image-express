import { useLoginState } from "./login.state.ts";
import { LoginNavbar } from "./components/login.navbar.tsx";
import { LoginForm } from "./components/login.form.tsx";
import { LoginFooter } from "./components/login.footer.tsx";

/**
 * Tela de login exibida em `/login`.
 */
export const LoginView = () => {
  const { brandName, form, footerText } = useLoginState();

  return (
    <div
      class="flex min-h-screen flex-col"
      style={{
        backgroundImage:
          "linear-gradient(135deg, #FFFFFF 0%, #BEDBFF 35%, #7BF1A8 65%, #FFDA1F 100%)",
      }}
    >
      <LoginNavbar brandName={brandName} />
      <main class="flex flex-1 items-center justify-center">
        <LoginForm form={form} />
      </main>
      <LoginFooter text={footerText} />
    </div>
  );
};
