import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";

const root = process.cwd();
const outDir = path.join(root, "site");

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

await esbuild.build({
  entryPoints: [path.join(root, "demo", "main.tsx")],
  bundle: true,
  format: "esm",
  target: "es2022",
  jsx: "automatic",
  minify: true,
  outfile: path.join(outDir, "app.js"),
  define: {
    "process.env.NODE_ENV": "\"production\"",
  },
});

fs.copyFileSync(
  path.join(root, "demo", "index.html"),
  path.join(outDir, "index.html"),
);
fs.writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");

console.log(
  JSON.stringify(
    {
      siteDir: outDir,
      jsBytes: fs.statSync(path.join(outDir, "app.js")).size,
      cssBytes: fs.statSync(path.join(outDir, "app.css")).size,
    },
    null,
    2,
  ),
);
