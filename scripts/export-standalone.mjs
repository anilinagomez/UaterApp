// Builds ./uater: a standalone, GitHub-ready copy of the app with no Figma dependency.
// Run: node scripts/export-standalone.mjs   (then: cd uater && npm install && npm run build)
import { cpSync, rmSync, mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const out = new URL("../uater/", import.meta.url).pathname;
const root = new URL("../", import.meta.url).pathname;
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

cpSync(join(root, "src"), join(out, "src"), { recursive: true });
cpSync(join(root, "scripts/fetch-real-data.mjs"), join(out, "scripts/fetch-real-data.mjs"), { recursive: true });
cpSync(join(root, "docs"), join(out, "docs"), { recursive: true });
mkdirSync(join(out, "public"), { recursive: true });
if (existsSync(join(root, "public/favicon.png"))) cpSync(join(root, "public/favicon.png"), join(out, "public/favicon.png"));

const w = (f, s) => { mkdirSync(join(out, f, ".."), { recursive: true }); writeFileSync(join(out, f), s); };

w("package.json", JSON.stringify({
  name: "uater", version: "1.0.0", private: true, type: "module", description: "Uater: an Ipswich River and Parker River watershed experience.",
  scripts: { dev: "vite", build: "vite build", preview: "vite preview", typecheck: "tsc --noEmit", "fetch:data": "node scripts/fetch-real-data.mjs" },
  engines: { node: ">=20" },
  dependencies: { react: "^19.0.0", "react-dom": "^19.0.0" },
  devDependencies: { "@tailwindcss/vite": "^4.0.0", "@types/node": "^22.0.0", "@types/react": "^19.0.0", "@types/react-dom": "^19.0.0", "@vitejs/plugin-react": "^6.0.0", tailwindcss: "^4.0.0", typescript: "^5.7.0", vite: "^8.0.5" },
}, null, 2) + "\n");

w("vite.config.js", `import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

// Standalone configuration: no Figma plugins or Figma-hosted files are required.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(here, "./src") } },
  server: { port: 5173 },
  preview: { port: 4173 },
});
`);

w("index.html", `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="description" content="Uater: Ipswich River and Parker River watershed conditions for residents." />
    <meta name="theme-color" content="#E8F7FF" />
    <link rel="icon" href="/favicon.png" />
    <title>Uater</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`);

w("tsconfig.json", JSON.stringify({
  compilerOptions: { target: "ES2020", useDefineForClassFields: true, lib: ["ES2022", "DOM", "DOM.Iterable"], module: "ESNext", skipLibCheck: true, moduleResolution: "bundler", baseUrl: ".", paths: { "@/*": ["./src/*"] }, allowImportingTsExtensions: true, resolveJsonModule: true, isolatedModules: true, noEmit: true, jsx: "react-jsx", types: ["node"], strict: true, noFallthroughCasesInSwitch: true },
  include: ["src"],
}, null, 2) + "\n");

w(".gitignore", `node_modules/
dist/
build/
.vite/
.env
.env.local
.env.*.local
.DS_Store
Thumbs.db
*.log
*.tsbuildinfo
.vscode/*
!.vscode/extensions.json
`);

w(".env.example", `# Copy to .env to override. None of these public endpoints need an API key.
# Never commit real keys or credentials.

# USGS Water Services (streamflow and groundwater levels)
VITE_USGS_BASE_URL=https://waterservices.usgs.gov/nwis

# NOAA NCEI daily summaries (precipitation, GHCN-Daily)
VITE_NCEI_BASE_URL=https://www.ncei.noaa.gov/access/services/data/v1
`);

w(".nvmrc", "22\n");
w("README.md", readFileSync(join(root, "docs/EXPORT-README.md"), "utf8"));
console.log("Exported to", out);
