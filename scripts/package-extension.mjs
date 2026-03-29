import path from "node:path";
import { spawnSync } from "node:child_process";

import { distRoot, ensureDir } from "./lib.mjs";
import { buildLanguagePack } from "./build-language-pack.mjs";

function commandForNpx() {
  return process.platform === "win32" ? "npx.cmd" : "npx";
}

const { outDir, manifest } = await buildLanguagePack();
await ensureDir(distRoot);

const outputFile = path.join(
  distRoot,
  `kiro-language-pack-zh-cn-${manifest.version}.vsix`
);

const result = spawnSync(
  commandForNpx(),
  ["--yes", "@vscode/vsce", "package", "--allow-missing-repository", "--out", outputFile],
  {
    cwd: outDir,
    stdio: "inherit"
  }
);

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

console.log(`已打包 VSIX：${outputFile}`);
