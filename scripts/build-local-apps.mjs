import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const VALID_SLUG_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;
const DEFAULT_CATEGORY = 'Self-Hosted';
const IGNORED_STATIC_ENTRIES = new Set(['node_modules', '.git', '.DS_Store']);

/**
 * Checks whether a directory name under `apps/` is a safe URL/path slug.
 */
export function isValidSlug(name) {
  return (
    typeof name === 'string' &&
    VALID_SLUG_RE.test(name) &&
    !name.includes('..') &&
    !name.startsWith('.')
  );
}

/**
 * Converts a folder slug or package name into a readable display title.
 */
export function humanizeSlug(slug) {
  const cleaned = String(slug ?? '')
    .replace(/^@[^/]+\//, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return 'Untitled App';
  return cleaned.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

/**
 * Reads and parses a JSON file, returning null if missing or invalid.
 */
function readJsonFileSafe(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch (error) {
    console.warn(`[local-apps] Warning: failed to parse ${filePath}: ${error.message}`);
    return null;
  }
}

/**
 * Lists valid subdirectory slugs under `appsDir`.
 */
export function discoverLocalAppSlugs(appsDir) {
  if (!fs.existsSync(appsDir)) return [];

  const entries = fs.readdirSync(appsDir, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory() && isValidSlug(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
}

/**
 * Builds a manifest entry object for a single app folder.
 */
export function buildManifestEntry(slug, appDir) {
  const appMeta = readJsonFileSafe(path.join(appDir, 'app.json'));
  const pkgMeta = readJsonFileSafe(path.join(appDir, 'package.json'));

  const metaTitle = typeof appMeta?.title === 'string' ? appMeta.title.trim() : '';
  const pkgName = typeof pkgMeta?.name === 'string' ? pkgMeta.name.trim() : '';
  const title = metaTitle || humanizeSlug(slug) || (pkgName ? humanizeSlug(pkgName) : slug);

  const metaDescription =
    typeof appMeta?.description === 'string' ? appMeta.description.trim() : '';
  const pkgDescription =
    typeof pkgMeta?.description === 'string' ? pkgMeta.description.trim() : '';
  const description = metaDescription || pkgDescription || '';

  const metaCategory = typeof appMeta?.category === 'string' ? appMeta.category.trim() : '';
  const category = metaCategory || DEFAULT_CATEGORY;

  return {
    id: slug,
    title,
    description,
    category,
    url: `./apps/${slug}/`,
    source: 'local',
  };
}

/**
 * Scans `appsDir` and writes `manifestPath` (always `[]` if `apps/` is missing or empty).
 */
export function generateLocalAppsManifest(options = {}) {
  const rootDir = options.rootDir ?? process.cwd();
  const appsDir = options.appsDir ?? path.join(rootDir, 'apps');
  const manifestPath = options.manifestPath ?? path.join(rootDir, 'public', 'data', 'local-apps.json');

  const slugs = discoverLocalAppSlugs(appsDir);
  const manifest = slugs
    .map((slug) => buildManifestEntry(slug, path.join(appsDir, slug)))
    .sort((a, b) => {
      const byTitle = a.title.localeCompare(b.title, 'en', { sensitivity: 'base' });
      return byTitle !== 0 ? byTitle : a.id.localeCompare(b.id, 'en', { sensitivity: 'base' });
    });

  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  console.log(`[local-apps] Wrote ${manifest.length} app(s) to ${manifestPath}`);
  return manifest;
}

function getCommandName(base) {
  return process.platform === 'win32' ? `${base}.cmd` : base;
}

function hasLockfile(appDir) {
  return (
    fs.existsSync(path.join(appDir, 'package-lock.json')) ||
    fs.existsSync(path.join(appDir, 'npm-shrinkwrap.json'))
  );
}

/**
 * Copies static app files from `srcDir` to `destDir`, skipping ignored metadata/VCS folders.
 */
export function copyStaticAppFiles(srcDir, destDir) {
  fs.rmSync(destDir, { recursive: true, force: true });
  fs.mkdirSync(destDir, { recursive: true });

  fs.cpSync(srcDir, destDir, {
    recursive: true,
    force: true,
    filter: (sourcePath) => {
      const rel = path.relative(srcDir, sourcePath);
      if (!rel) return true;
      const topLevel = rel.split(path.sep)[0];
      return !IGNORED_STATIC_ENTRIES.has(topLevel);
    },
  });
}

function runCommand(cmd, args, cwd) {
  execFileSync(getCommandName(cmd), args, {
    cwd,
    stdio: 'inherit',
    env: {
      ...process.env,
      // Ensure local app builds never depend on a Gemini API key.
      GEMINI_API_KEY: '',
    },
  });
}

/**
 * Builds (when `package.json` is present) and copies each discovered local app into `dist/apps/<slug>/`.
 */
export function buildAndCopyLocalApps(options = {}) {
  const rootDir = options.rootDir ?? process.cwd();
  const appsDir = options.appsDir ?? path.join(rootDir, 'apps');
  const distAppsDir = options.distAppsDir ?? path.join(rootDir, 'dist', 'apps');
  const runner = options.runner ?? runCommand;

  const slugs = discoverLocalAppSlugs(appsDir);
  if (slugs.length === 0) {
    console.log('[local-apps] No local apps found to build or copy.');
    return [];
  }

  fs.mkdirSync(distAppsDir, { recursive: true });
  const copied = [];

  for (const slug of slugs) {
    const appDir = path.join(appsDir, slug);
    const pkgPath = path.join(appDir, 'package.json');
    const targetDir = path.join(distAppsDir, slug);

    if (fs.existsSync(pkgPath)) {
      console.log(`[local-apps] Building packaged app "${slug}"...`);

      const installArgs = hasLockfile(appDir) ? ['ci'] : ['install'];
try {
  runner('npm', installArgs, appDir);
} catch {
  console.warn(`[local-apps] Retrying dependency install for "${slug}" with --legacy-peer-deps...`);
  runner('npm', [...installArgs, '--legacy-peer-deps'], appDir);
}


      const pkg = readJsonFileSafe(pkgPath);
      const buildScript = typeof pkg?.scripts?.build === 'string' ? pkg.scripts.build : '';

      if (buildScript && /\bvite\b/.test(buildScript)) {
        runner('npm', ['run', 'build', '--', '--base=./'], appDir);
      } else if (buildScript) {
        runner('npm', ['run', 'build'], appDir);
      } else {
        runner('npx', ['--no-install', 'vite', 'build', '--base=./'], appDir);
      }

      const appDistDir = path.join(appDir, 'dist');
      if (!fs.existsSync(appDistDir)) {
        throw new Error(
          `[local-apps] Build for "${slug}" did not produce a dist/ directory at ${appDistDir}`
        );
      }

      fs.rmSync(targetDir, { recursive: true, force: true });
      fs.cpSync(appDistDir, targetDir, { recursive: true, force: true });
      console.log(`[local-apps] Copied built output for "${slug}" -> ${targetDir}`);
    } else {
      console.log(`[local-apps] Copying static app "${slug}" -> ${targetDir}`);
      copyStaticAppFiles(appDir, targetDir);
    }

    copied.push(slug);
  }

  return copied;
}

function main(argv) {
  const mode = argv[2] ?? '--all';

  if (mode === '--manifest' || mode === 'manifest') {
    generateLocalAppsManifest();
    return;
  }

  if (mode === '--copy' || mode === 'copy') {
    buildAndCopyLocalApps();
    return;
  }

  if (mode === '--all' || mode === 'all') {
    generateLocalAppsManifest();
    if (fs.existsSync(path.join(process.cwd(), 'dist'))) {
      buildAndCopyLocalApps();
    }
    return;
  }

  console.error(`[local-apps] Unknown mode "${mode}". Use --manifest, --copy, or --all.`);
  process.exitCode = 1;
}

const isEntrypoint =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  main(process.argv);
}
