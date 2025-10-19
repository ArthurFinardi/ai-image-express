import type { AppProps } from "$fresh/server.ts";
import { App } from "../app/App.tsx";

export default function RootLayout({ Component }: AppProps) {
  return (
    <App>
      <Component />
    </App>
  );
}
