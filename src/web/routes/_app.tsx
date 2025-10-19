import type { AppProps } from "../../deps.ts";
import { App } from "../app/App.tsx";

export default function RootLayout({ Component }: AppProps) {
  return (
    <App>
      <Component />
    </App>
  );
}
