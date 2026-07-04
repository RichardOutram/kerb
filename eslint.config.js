// @ts-check
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import eslintConfigPrettier from "eslint-config-prettier";
import nextConfig from "eslint-config-next";

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/.next/**",
      "**/.open-next/**",
      "**/.wrangler/**",
      "**/node_modules/**",
      "**/worker-configuration.d.ts",
      "**/env.d.ts",
      "**/cloudflare-env.d.ts",
      "**/next-env.d.ts",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  eslintConfigPrettier,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  // Next.js-specific rules (React hooks, a11y, Core Web Vitals) apply only to apps/web.
  ...nextConfig
    .filter((config) => !config.ignores || config.files)
    .map((config) => ({
      ...config,
      files: (config.files ?? ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"]).map(
        (pattern) => `apps/web/${pattern}`,
      ),
      settings: {
        ...config.settings,
        next: { ...config.settings?.next, rootDir: "apps/web" },
      },
    })),
);
