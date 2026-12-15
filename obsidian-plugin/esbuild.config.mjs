import * as esbuild from "esbuild";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootNodeModules = path.join(__dirname, "..", "node_modules");
const pandocCoreAbs = path.join(rootNodeModules, "pandoc-wasm", "src", "core.js");
/** Évite wasm-pack-shim.mjs qui ré-enregistre import('fs') sous Electron (Obsidian). */
const typstWasmCoreAbs = path.join(
  rootNodeModules,
  "@myriaddreamin",
  "typst-ts-web-compiler",
  "pkg",
  "typst_ts_web_compiler.mjs",
);
const setimmediateStubAbs = path.join(__dirname, "src", "setimmediate-stub.ts");
const pdfWorkerAbs = path.join(rootNodeModules, "pdfjs-dist", "build", "pdf.worker.min.mjs");
if (!fs.existsSync(pandocCoreAbs)) {
  throw new Error(`pandoc core introuvable : ${pandocCoreAbs}`);
}
if (!fs.existsSync(typstWasmCoreAbs)) {
  throw new Error(`typst wasm pkg introuvable : ${typstWasmCoreAbs}`);
}
if (!fs.existsSync(pdfWorkerAbs)) {
  throw new Error(`pdfjs worker introuvable : ${pdfWorkerAbs}`);
}

await esbuild.build({
  entryPoints: [path.join(__dirname, "src/main.ts")],
  bundle: true,
  outfile: path.join(__dirname, "main.js"),
  platform: "browser",
  format: "cjs",
  target: "es2022",
  sourcemap: "inline",
  external: ["obsidian"],
  logLevel: "info",
  alias: {
    // JSZip → lie → immediate ; et setimmediate (polyfills avec createElement("script"))
    setimmediate: setimmediateStubAbs,
    immediate: setimmediateStubAbs,
  },
  plugins: [
    {
      name: "resolve-pandoc-core",
      setup(build) {
        build.onResolve({ filter: /^pandoc-wasm\/src\/core\.js$/ }, () => ({
          path: pandocCoreAbs,
        }));
      },
    },
    {
      name: "resolve-typst-wasm-no-node-shim",
      setup(build) {
        build.onResolve({ filter: /^@myriaddreamin\/typst-ts-web-compiler$/ }, () => ({
          path: typstWasmCoreAbs,
        }));
      },
    },
    {
      name: "pdf-worker-as-text",
      setup(build) {
        build.onResolve({ filter: /^pdfjs-dist\/build\/pdf\.worker\.min\.mjs$/ }, () => ({
          path: pdfWorkerAbs,
          namespace: "pdf-worker-text",
        }));
        build.onLoad({ filter: /.*/, namespace: "pdf-worker-text" }, () => ({
          contents: fs.readFileSync(pdfWorkerAbs, "utf8"),
          loader: "text",
        }));
      },
    },
  ],
});

console.log("Build plugin OK (worker PDF embarqué, setimmediate stubbé).");
