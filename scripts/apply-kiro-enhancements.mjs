import fs from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";

import packageOverrides from "../src/kiro-package-overrides.json" with { type: "json" };
import webviewOverrides from "../src/webview-overrides.json" with { type: "json" };
import {
  backupsRoot,
  ensureDir,
  readJsonFile,
  repoRoot,
  resolveKiroAppRoot,
  setValueAtPath,
  timestampForFileName,
  writeJsonFile
} from "./lib.mjs";

function hasFlag(flag) {
  return process.argv.includes(flag);
}

function isKiroRunning() {
  if (process.platform === "darwin" || process.platform === "linux") {
    const patterns =
      process.platform === "darwin"
        ? ["/Applications/Kiro.app/Contents/MacOS/Kiro", "/Applications/Kiro.app/Contents/MacOS/Electron"]
        : ["kiro", "Kiro"];

    return patterns.some((pattern) => {
      const result = spawnSync("pgrep", ["-f", pattern], {
        stdio: "pipe"
      });
      return result.status === 0;
    });
  }

  if (process.platform === "win32") {
    const result = spawnSync("tasklist", ["/FI", "IMAGENAME eq Kiro.exe"], {
      stdio: "pipe",
      encoding: "utf8"
    });
    return result.status === 0 && result.stdout.includes("Kiro.exe");
  }

  return false;
}

function runningAppHint() {
  if (process.platform === "darwin") {
    return "检测到 Kiro 仍在运行。请先完全退出 Kiro，再重新执行 `npm run patch:app`，否则系统可能拒绝写入正在使用的前端 bundle 文件。";
  }

  if (process.platform === "win32") {
    return "检测到 Kiro 仍在运行。请先完全退出 Kiro，再重新执行 `npm run patch:app`，否则 Windows 可能锁定正在使用的前端 bundle 文件。";
  }

  return "检测到 Kiro 仍在运行。请先完全退出 Kiro，再重新执行 `npm run patch:app`，否则系统可能拒绝写入正在使用的前端 bundle 文件。";
}

async function backupFile(sourcePath, appRoot, backupDir) {
  const relativePath = path.relative(appRoot, sourcePath);
  const backupPath = path.join(backupDir, relativePath);
  await ensureDir(path.dirname(backupPath));
  await fs.copyFile(sourcePath, backupPath);
}

async function patchPackageJson(appRoot, backupDir, dryRun) {
  const packageJsonPath = path.join(appRoot, "extensions", "kiro.kiro-agent", "package.json");
  const packageJson = await readJsonFile(packageJsonPath);
  let touched = 0;

  for (const override of packageOverrides) {
    const current = override.path.reduce((acc, segment) => acc?.[segment], packageJson);
    if (current !== override.value) {
      setValueAtPath(packageJson, override.path, override.value);
      touched += 1;
    }
  }

  if (touched > 0 && !dryRun) {
    await backupFile(packageJsonPath, appRoot, backupDir);
    await writeJsonFile(packageJsonPath, packageJson, { pretty: false });
  }

  return {
    file: packageJsonPath,
    changes: touched
  };
}

async function patchWebviews(appRoot, backupDir, dryRun) {
  const results = [];

  for (const entry of webviewOverrides) {
    const absolutePath = path.join(appRoot, entry.relativePath);
    let content = await fs.readFile(absolutePath, "utf8");
    let touched = 0;

    for (const replacement of entry.replacements) {
      if (!content.includes(replacement.from)) {
        continue;
      }

      content = content.split(replacement.from).join(replacement.to);
      touched += 1;
    }

    if (touched > 0 && !dryRun) {
      await backupFile(absolutePath, appRoot, backupDir);
      await fs.writeFile(absolutePath, content, "utf8");
    }

    results.push({
      file: absolutePath,
      changes: touched
    });
  }

  return results;
}

const dryRun = hasFlag("--dry-run");
const appRoot = await resolveKiroAppRoot();
const backupDir = path.join(backupsRoot, `kiro-app-${timestampForFileName()}`);

if (!dryRun && isKiroRunning()) {
  throw new Error(runningAppHint());
}

if (!dryRun) {
  await ensureDir(backupDir);
}

const packageResult = await patchPackageJson(appRoot, backupDir, dryRun);
const webviewResults = await patchWebviews(appRoot, backupDir, dryRun);

const report = {
  mode: dryRun ? "dry-run" : "apply",
  appRoot,
  backupDir: dryRun ? null : backupDir,
  packageJson: packageResult,
  webviews: webviewResults
};

await ensureDir(path.join(repoRoot, "build"));
await writeJsonFile(path.join(repoRoot, "build", "enhancement-report.json"), report);

console.log(JSON.stringify(report, null, 2));
