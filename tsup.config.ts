import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: { index: "src/index.ts" },
    format: ["esm", "cjs"],
    dts: true,
    minify: true,
    sourcemap: true,
    clean: true,
    treeshake: true,
  },
  {
    entry: { index: "src/global.ts" },
    format: ["iife"],
    minify: true,
    sourcemap: true,
    treeshake: true,
  },
]);
