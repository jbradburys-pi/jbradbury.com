import type { AppFormValues, PortfolioApp } from '../types';

export const GITHUB_USERNAME = 'jbradburys-pi';
export const GITHUB_PROFILE_URL = 'https://github.com/jbradburys-pi';
export const GITHUB_PAGES_HOST = 'jbradburys-pi.github.io';
export const DOMAIN_NAME = 'jbradbury.com';
export const CONTACT_EMAIL = 'jbradburys@gmail.com';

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

export function filterApps(apps: PortfolioApp[], query: string): PortfolioApp[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return apps;
  return apps.filter((app) => {
    const haystack = `${app.name} ${app.description} ${app.link}`.toLowerCase();
    return haystack.includes(needle);
  });
}

export function validateAppInput(values: AppFormValues): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  if (!values.name.trim()) {
    errors.name = 'App name is required.';
  }
  if (!values.description.trim()) {
    errors.description = 'Short description is required.';
  }
  if (!values.link.trim()) {
    errors.link = 'App or GitHub link is required.';
  } else if (!isValidAppUrl(values.link)) {
    errors.link = 'Enter a valid https:// or http:// link.';
  }
  if (values.imageUrl.trim() && !isValidAppUrl(values.imageUrl)) {
    errors.imageUrl = 'Enter a valid https://, http://, or relative image path.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function buildPortfolioApp(values: AppFormValues): PortfolioApp {
  const app: PortfolioApp = {
    name: values.name.trim(),
    description: values.description.trim(),
    link: values.link.trim(),
  };
  if (values.imageUrl.trim()) {
    app.imageUrl = values.imageUrl.trim();
  }
  return app;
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
      !rec.description.trim() ||
      typeof rec.link !== 'string' ||
      !isValidAppUrl(rec.link)
    ) {
      continue;
    }
    const entry: PortfolioApp = {
      name: rec.name.trim(),
      description: rec.description.trim(),
      link: rec.link.trim(),
    };
    if (typeof rec.imageUrl === 'string' && isValidAppUrl(rec.imageUrl)) {
      entry.imageUrl = rec.imageUrl.trim();
    }
    result.push(entry);
  }
  return result;
}

export function formatAppsJsFile(apps: PortfolioApp[]): string {
  const body = JSON.stringify(apps, null, 2);
  return `/**
 * Single source of truth for the apps shown on jbradbury.com.
 * Add entries to this array and commit to GitHub to publish them instantly.
 */
export const apps = ${body};
`;
}

export function getLinkLabel(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('github.com')) return 'View on GitHub';
    return 'Open App';
  } catch {
    return 'Open App';
  }
}

export function getLinkHost(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'AP';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}
