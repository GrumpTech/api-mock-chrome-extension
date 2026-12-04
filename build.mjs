import { build } from "esbuild";
import { cpSync, rmSync, mkdirSync } from "node:fs";

const options = {
  entryPoints: { background: "src/background.ts", panel: "src/panel.ts" },
  outdir: "dist",
  bundle: true,
  format: "iife",
  target: "chrome114",
  sourcemap: false,
  minify: true,
  logLevel: "info",
};

const copyPublic = () => cpSync("public", "dist", { recursive: true });

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
copyPublic();

await build(options);
