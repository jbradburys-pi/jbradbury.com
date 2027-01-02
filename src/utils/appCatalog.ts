import {
  APP_CATEGORIES,
  type AppFormValues,
  type FilterCategory,
  type PortfolioApp,
} from '../types';

export const GITHUB_USERNAME = 'jbradburys-pi';
export const GITHUB_PROFILE_URL = 'https://github.com/jbradburys-pi';
export const GITHUB_PAGES_HOST = 'jbradburys-pi.github.io';
export const DOMAIN_NAME = 'jbradbury.com';

export const FILTER_CATEGORIES: FilterCategory[] = ['All', ...APP_CATEGORIES];

export function isValidAppUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('./') || trimmed.startsWith('/')) {
    return !/\s/.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isPublishedApp(app: PortfolioApp): boolean {
  return app.status.trim().toLowerCase() === 'published';
}

export const SPOTLIGHT_EXCLUDED_NAMES: readonly string[] = ['frostpine dash'];

export function getSpotlightApps(apps: PortfolioApp[]): PortfolioApp[] {
  return apps.filter(isPublishedApp);
}

export function getFeaturedSpotlightApps(
  apps: PortfolioApp[],
  excludedNames: readonly string[] = SPOTLIGHT_EXCLUDED_NAMES
): PortfolioApp[] {
  const excluded = new Set(excludedNames.map((name) => name.trim().toLowerCase()));
  return getSpotlightApps(apps).filter(
    (app) => !excluded.has(app.name.trim().toLowerCase())
  );
}

export function filterApps(
  apps: PortfolioApp[],
  category: FilterCategory,
  query: string
): PortfolioApp[] {
  const needle = query.trim().toLowerCase();

  return apps.filter((app) => {
    const matchesCategory =
      category === 'All' ||
      app.category.trim().toLowerCase() === category.toLowerCase();

    if (!matchesCategory) return false;
    if (!needle) return true;

    const haystack = [
      app.name,
      app.category,
      app.status,
      app.description,
      app.link,
      ...app.tags,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(needle);
  });
}

export function countByCategory(
  apps: PortfolioApp[],
  category: FilterCategory
): number {
  if (category === 'All') return apps.length;
  return apps.filter(
    (app) => app.category.trim().toLowerCase() === category.toLowerCase()
  ).length;
}

export function parseTagsText(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(',')) {
    const clean = part.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }
  return result;
}

export function validateAppInput(values: AppFormValues): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (!values.name.trim()) {
    errors.name = 'App name is required.';
  }
  if (!values.category.trim()) {
    errors.category = 'Category is required.';
  }
  if (!values.status.trim()) {
    errors.status = 'Status is required.';
  }
  if (!values.description.trim()) {
    errors.description = 'Description is required.';
  }
  if (values.link.trim() && !isValidAppUrl(values.link)) {
    errors.link = 'Enter a valid https:// or http:// URL (or leave blank).';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function buildPortfolioApp(values: AppFormValues): PortfolioApp {
  return {
    name: values.name.trim(),
    category: values.category.trim(),
    status: values.status.trim(),
    tags: parseTagsText(values.tagsText),
    description: values.description.trim(),
    link: values.link.trim(),
  };
}

export function normalizeApps(raw: unknown): PortfolioApp[] {
  if (!Array.isArray(raw)) return [];
  const result: PortfolioApp[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (
      typeof rec.name !== 'string' ||
      !rec.name.trim() ||
      typeof rec.description !== 'string' ||
      !rec.description.trim()
    ) {
      continue;
    }

    const rawLink = typeof rec.link === 'string' ? rec.link.trim() : '';
    if (rawLink && !isValidAppUrl(rawLink)) {
      continue;
    }

    const tags = Array.isArray(rec.tags)
      ? rec.tags
          .filter((tag): tag is string => typeof tag === 'string' && tag.trim().length > 0)
          .map((tag) => tag.trim())
      : typeof rec.tags === 'string'
      ? parseTagsText(rec.tags)
      : [];

    result.push({
      name: rec.name.trim(),
      category:
        typeof rec.category === 'string' && rec.category.trim()
          ? rec.category.trim()
          : 'AI & Creative Tools',
      status:
        typeof rec.status === 'string' && rec.status.trim()
          ? rec.status.trim()
          : 'Prototype',
      tags,
      description: rec.description.trim(),
      link: rawLink,
    });
  }

  return result;
}

export function formatAppsJsFile(apps: PortfolioApp[]): string {
  const body = JSON.stringify(apps, null, 2);
  return `/**
 * Single source of truth for the apps shown on jbradbury.com.
 * Add, edit, or reorder entries here and push to GitHub to update the site.
 */
export const apps = ${body};
`;
}

export function getCatalogSignature(apps: PortfolioApp[]): string {
  const input = JSON.stringify(apps);
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) + hash + input.charCodeAt(i)) >>> 0;
  }
  return `${apps.length}-${hash.toString(16)}`;
}

/**
 * Generates a stable, index-independent identifier derived from project data
 * so DOM exploration targets do not remap when lists are filtered or searched.
 */
export function getAppStableId(
  app: Pick<PortfolioApp, 'name' | 'category' | 'link'>
): string {
  const rawSlug = app.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const slug = rawSlug || 'app';
  const signature = `${app.name.trim().toLowerCase()}|${app.category.trim().toLowerCase()}|${app.link.trim().toLowerCase()}`;
  let hash = 5381;
  for (let i = 0; i < signature.length; i += 1) {
    hash = ((hash << 5) + hash + signature.charCodeAt(i)) >>> 0;
  }
  return `${slug}-${hash.toString(36)}`;
}

export function getLinkLabel(url: string): string {
  if (!url.trim()) return 'GitHub Profile';
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('github.com')) {
      const segments = parsed.pathname.split('/').filter(Boolean);
      return segments.length >= 2 ? 'View Repo' : 'GitHub Profile';
    }
    return 'Launch App';
  } catch {
    return 'Launch App';
  }
}

export function getLinkHost(url: string): string {
  if (!url.trim()) return '';
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export type AppVisualTheme =
  | 'orbital'
  | 'skirmishSpace'
  | 'skirmishCavern'
  | 'frostpine'
  | 'aiLab'
  | 'default';

export function getAppVisualTheme(app: PortfolioApp): AppVisualTheme {
  const name = app.name.toLowerCase();
  const category = app.category.toLowerCase();
  if (name.includes('cavern thrust') || (name.includes('skirmish') && name.includes('cavern'))) {
    return 'skirmishCavern';
  }
  if (name.includes('skirmish space') || name.includes('space arcade')) {
    return 'skirmishSpace';
  }
  if (
    name.includes('orbital') ||
    name.includes('vector') ||
    name.includes('tether') ||
    name.includes('first stage')
  ) {
    return 'orbital';
  }
  if (name.includes('frostpine') || category.includes('watercolour') || category.includes('winter')) {
    return 'frostpine';
  }
  if (category.includes('ai') || category.includes('creative')) return 'aiLab';
  return 'default';
}
