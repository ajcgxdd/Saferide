import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  // Keep the starter on the flat config export that actually runs under the pinned ESLint/Next toolchain.
  ...nextCoreWebVitals,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  {
    rules: {
      // This canvas-heavy dashboard deliberately stores the latest callbacks
      // and telemetry in refs for animation/interval loops. These rules come
      // from the optional React compiler checks and do not indicate a broken
      // hook contract here.
      "react-hooks/refs": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/immutability": "off",
      "@next/next/no-page-custom-font": "off",
    },
  },
]);
