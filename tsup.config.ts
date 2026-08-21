import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs", "iife"],
  globalName: "rendertable",
  dts: true,
  minify: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
});
