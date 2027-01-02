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
 * Decodes common HTML entities in extracted title/meta text.
 */
function decodeHtmlEntities(value) {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)));
}

/**
 * Extracts <title> and <meta name="description"> from an app's index.html.
 */
export function extractHtmlMetadata(html) {
  if (typeof html !== 'string' || !html) {
    return { title: '', description: '' };
  }

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch
    ? decodeHtmlEntities(titleMatch[1].replace(/\s+/g, ' ').trim())
    : '';

  let description = '';
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of metaTags) {
    const nameMatch = tag.match(/\bname\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const metaName = (nameMatch?.[1] ?? nameMatch?.[2] ?? nameMatch?.[3] ?? '').trim().toLowerCase();
    if (metaName !== 'description') continue;

    const contentMatch = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const rawContent = contentMatch?.[1] ?? contentMatch?.[2] ?? contentMatch?.[3] ?? '';
    const cleaned = decodeHtmlEntities(rawContent.replace(/\s+/g, ' ').trim());
    if (cleaned) {
      description = cleaned;
      break;
    }
  }

  return { title, description };
}

function readHtmlMetaSafe(filePath) {
  if (!fs.existsSync(filePath)) return { title: '', description: '' };
  try {
    return extractHtmlMetadata(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    console.warn(`[local-apps] Warning: failed to read ${filePath}: ${error.message}`);
    return { title: '', description: '' };
  }
}

function normalizeTags(rawTags) {
  if (!Array.isArray(rawTags)) return [];
  const seen = new Set();
  const result = [];
  for (const item of rawTags) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

/**
 * Builds a manifest entry object for a single app folder.
 */
export function buildManifestEntry(slug, appDir) {
  const appMeta = readJsonFileSafe(path.join(appDir, 'app.json'));
  const studioMeta = readJsonFileSafe(path.join(appDir, 'metadata.json'));
  const pkgMeta = readJsonFileSafe(path.join(appDir, 'package.json'));
  const htmlMeta = readHtmlMetaSafe(path.join(appDir, 'index.html'));

  const appTitle = typeof appMeta?.title === 'string' ? appMeta.title.trim() : '';
  const studioName = typeof studioMeta?.name === 'string' ? studioMeta.name.trim() : '';
  const title = appTitle || studioName || htmlMeta.title || humanizeSlug(slug);

  const appDescription =
    typeof appMeta?.description === 'string' ? appMeta.description.trim() : '';
  const studioDescription =
    typeof studioMeta?.description === 'string' ? studioMeta.description.trim() : '';
  const pkgDescription =
    typeof pkgMeta?.description === 'string' ? pkgMeta.description.trim() : '';
  const description =
    appDescription || studioDescription || pkgDescription || htmlMeta.description || '';

  const appCategory = typeof appMeta?.category === 'string' ? appMeta.category.trim() : '';
  const studioCategory =
    typeof studioMeta?.category === 'string' ? studioMeta.category.trim() : '';
  const category = appCategory || studioCategory || DEFAULT_CATEGORY;

  const appTags = normalizeTags(appMeta?.tags);
  const studioTags = normalizeTags(studioMeta?.tags);
  const tags = appTags.length > 0 ? appTags : studioTags;

  const entry = {
    id: slug,
    title,
    description,
    category,
    url: `./apps/${slug}/`,
    source: 'local',
  };

  if (tags.length > 0) {
    entry.tags = tags;
  }

  return entry;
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
