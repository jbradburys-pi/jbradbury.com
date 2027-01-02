export interface LocalAppEntry {
  id: string;
  title: string;
  description: string;
  category: string;
  tags?: string[];
  url: string;
  source: 'local';
}

export const LOCAL_APPS_MANIFEST_URL = './data/local-apps.json';
export const DEFAULT_LOCAL_APP_CATEGORY = 'Self-Hosted';

export function isSafeLocalAppUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;

  // Allow relative URLs scoped beneath the current host (e.g. ./apps/my-game/).
  if (trimmed.startsWith('./')) {
    const rest = trimmed.slice(2);
    if (!rest || rest.includes('\\') || rest.split('/').includes('..')) {
      return false;
    }
    return true;
  }

  // Disallow protocol-relative URLs (//evil.example) and absolute filesystem paths.
  if (trimmed.startsWith('/')) return false;

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeLocalAppEntry(raw: unknown): LocalAppEntry | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const id = typeof record.id === 'string' ? record.id.trim() : '';
  const title = typeof record.title === 'string' ? record.title.trim() : '';
  const url = typeof record.url === 'string' ? record.url.trim() : '';

  if (!id || !title || !isSafeLocalAppUrl(url)) {
    return null;
  }

  const description = typeof record.description === 'string' ? record.description.trim() : '';
  const category =
    typeof record.category === 'string' && record.category.trim()
      ? record.category.trim()
      : DEFAULT_LOCAL_APP_CATEGORY;

  const tags: string[] = [];
  if (Array.isArray(record.tags)) {
    const seenTags = new Set<string>();
    for (const rawTag of record.tags) {
      if (typeof rawTag !== 'string') continue;
      const cleaned = rawTag.trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seenTags.has(key)) continue;
      seenTags.add(key);
      tags.push(cleaned);
    }
  }

  const entry: LocalAppEntry = {
    id,
    title,
    description,
    category,
    url,
    source: 'local',
  };

  if (tags.length > 0) {
    entry.tags = tags;
  }

  return entry;
}

export function parseLocalAppsManifest(raw: unknown): LocalAppEntry[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const seenIds = new Set<string>();
  const entries: LocalAppEntry[] = [];

  for (const item of raw) {
    const entry = normalizeLocalAppEntry(item);
    if (!entry || seenIds.has(entry.id)) continue;
    seenIds.add(entry.id);
    entries.push(entry);
  }

  return entries;
}

export async function loadLocalApps(
  manifestUrl = LOCAL_APPS_MANIFEST_URL,
  fetchImpl: typeof fetch = fetch
): Promise<LocalAppEntry[]> {
  try {
    const response = await fetchImpl(manifestUrl, { cache: 'no-store' });
    if (!response.ok) {
      return [];
    }
    const data: unknown = await response.json();
    return parseLocalAppsManifest(data);
  } catch {
    return [];
  }
}
