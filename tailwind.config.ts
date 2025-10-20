import type { Config } from "tailwindcss";
import daisyui from "daisyui";

export default {
  content: [
    "./src/web/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [daisyui],
  daisyui: {
    themes: ["light", "dark", "corporate"],
  },
} satisfies Config;
