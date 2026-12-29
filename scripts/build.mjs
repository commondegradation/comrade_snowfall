import { build } from "esbuild";

await build({
  entryPoints: ["app.js"],
  bundle: true,
  format: "esm",
  outfile: "dist/app.js",
  external: ["acorn", "three", "three/addons/*"],
  sourcemap: true,
  target: "es2022"
});
