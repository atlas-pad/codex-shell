import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";

const root = process.cwd();
const distDir = path.join(root, "dist");

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

const result = await esbuild.build({
  entryPoints: [path.join(root, "src", "index.ts")],
  bundle: true,
  format: "esm",
  target: "es2022",
  jsx: "automatic",
  sourcemap: true,
  write: false,
  outdir: distDir,
  external: ["react", "react-dom", "react/jsx-runtime", "lucide-react"],
});

let jsBytes = 0;
let cssBytes = 0;
for (const file of result.outputFiles) {
  const base = path.basename(file.path);
  if (base === "index.css") {
    fs.writeFileSync(path.join(distDir, "style.css"), file.contents);
    cssBytes = file.contents.length;
  } else if (base === "index.css.map") {
    fs.writeFileSync(path.join(distDir, "style.css.map"), file.contents);
  } else {
    fs.writeFileSync(file.path, file.contents);
    if (base === "index.js") jsBytes = file.contents.length;
  }
}

const tscBin = path.join(
  root,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "tsc.cmd" : "tsc",
);
execFileSync(tscBin, ["-p", path.join(root, "tsconfig.json")], {
  cwd: root,
  stdio: "inherit",
  shell: process.platform === "win32",
});

console.log(
  JSON.stringify(
    {
      package: "codex-shell",
      jsBytes,
      cssBytes,
      typesEntry: fs.existsSync(path.join(distDir, "index.d.ts")),
    },
    null,
    2,
  ),
);
