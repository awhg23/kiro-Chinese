import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const repoRoot = path.resolve(__dirname, "..");
export const buildRoot = path.join(repoRoot, "build");
export const distRoot = path.join(repoRoot, "dist");
export const backupsRoot = path.join(repoRoot, "backups");

export async function pathExists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

export async function ensureDir(targetPath) {
  await fs.mkdir(targetPath, { recursive: true });
}

export async function readJsonFile(targetPath) {
  return JSON.parse(await fs.readFile(targetPath, "utf8"));
}

export async function writeJsonFile(targetPath, value, options = {}) {
  const { pretty = true } = options;
  await ensureDir(path.dirname(targetPath));
  const text = pretty
    ? `${JSON.stringify(value, null, 2)}\n`
    : JSON.stringify(value);
  await fs.writeFile(targetPath, text, "utf8");
}

export function setValueAtPath(root, segments, value) {
  let current = root;
  for (let index = 0; index < segments.length - 1; index += 1) {
    current = current[segments[index]];
  }
  current[segments.at(-1)] = value;
}

export function getCommonKiroRoots() {
  const home = os.homedir();
  return [
    process.env.KIRO_APP_ROOT,
    "/Applications/Kiro.app/Contents/Resources/app",
    path.join(home, "Applications", "Kiro.app", "Contents", "Resources", "app"),
    "/opt/Kiro/resources/app",
    "/usr/share/kiro/resources/app",
    path.join(home, "AppData", "Local", "Programs", "Kiro", "resources", "app")
  ].filter(Boolean);
}

export async function resolveKiroAppRoot() {
  for (const candidate of getCommonKiroRoots()) {
    if (await pathExists(path.join(candidate, "product.json"))) {
      return candidate;
    }
  }

  throw new Error(
    [
      "未找到 Kiro 安装目录。",
      "请通过环境变量 KIRO_APP_ROOT 指向 Kiro 的 resources/app 目录后重试。",
      "例如：KIRO_APP_ROOT=/Applications/Kiro.app/Contents/Resources/app"
    ].join(" ")
  );
}

export async function readKiroContext(appRoot) {
  const product = await readJsonFile(path.join(appRoot, "product.json"));
  const appPackage = await readJsonFile(path.join(appRoot, "package.json"));
  const extensionsRoot = path.join(appRoot, "extensions");
  const extensionDirs = await fs.readdir(extensionsRoot, { withFileTypes: true });
  const builtInExtensionIds = [];

  for (const entry of extensionDirs) {
    if (!entry.isDirectory()) {
      continue;
    }

    const packageJsonPath = path.join(extensionsRoot, entry.name, "package.json");
    if (!(await pathExists(packageJsonPath))) {
      continue;
    }

    const extensionPackage = await readJsonFile(packageJsonPath);
    if (extensionPackage.publisher && extensionPackage.name) {
      builtInExtensionIds.push(`${extensionPackage.publisher}.${extensionPackage.name}`);
    }
  }

  return {
    product,
    appPackage,
    builtInExtensionIds
  };
}

export function timestampForFileName(date = new Date()) {
  return date.toISOString().replace(/[:.]/g, "-");
}
