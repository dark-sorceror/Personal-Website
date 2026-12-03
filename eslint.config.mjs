import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
    ...nextVitals,
    ...nextTs,
    {
        // The export ships images unoptimized (next.config.ts), so next/image
        // would add nothing; plain <img> with explicit sizes is deliberate
        rules: { "@next/next/no-img-element": "off" },
    },
    // Override default ignores of eslint-config-next.
    globalIgnores([
        // Default ignores of eslint-config-next:
        ".next/**",
        "out/**",
        "build/**",
        "next-env.d.ts",
        // Past versions' built code, from scripts/history
        ".history-cache/**",
        // The visit counter Worker, a package of its own
        "worker/**",
    ]),
]);

export default eslintConfig;
