import { GITHUB_USERNAME } from './appCatalog';

/**
 * GitHub repository coordinates used by the public Contents API to auto-list
 * `*.md` skill files in `/skills`. If the repository name differs from your
 * GitHub Pages host, update `SKILLS_GITHUB_REPO` here.
 */
export const SKILLS_GITHUB_OWNER = GITHUB_USERNAME;
export const SKILLS_GITHUB_REPO = 'jbradburys-pi.github.io';
export const SKILLS_FOLDER_PATH = 'skills';

export interface SkillDocument {
  id: string;
  slug: string;
  filename: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  sections: string[];
  version: string;
  bodyMarkdown: string;
  rawMarkdown: string;
  downloadUrl: string;
  source: 'github' | 'local';
}

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'strong'; value: string }
  | { type: 'em'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; label: string; href: string };

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'code'; language: string; code: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'hr' };

export interface SkillsLoadResult {
  skills: SkillDocument[];
  source: 'github' | 'local' | 'empty';
  error: string | null;
}

interface GitHubContentItem {
  name?: unknown;
  type?: unknown;
  download_url?: unknown;
}

export function buildGitHubSkillsApiUrl(
  owner = SKILLS_GITHUB_OWNER,
  repo = SKILLS_GITHUB_REPO,
  folder = SKILLS_FOLDER_PATH
): string {
  const safeFolder = folder.replace(/^\/+|\/+$/g, '');
  return `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${safeFolder}`;
}

export function buildGitHubSkillsFolderUrl(
  owner = SKILLS_GITHUB_OWNER,
  repo = SKILLS_GITHUB_REPO,
  folder = SKILLS_FOLDER_PATH
): string {
  const safeFolder = folder.replace(/^\/+|\/+$/g, '');
  return `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/tree/main/${safeFolder}`;
}

export function isSafeMarkdownFilename(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed || !trimmed.toLowerCase().endsWith('.md')) return false;
  if (trimmed.includes('..') || trimmed.includes('/') || trimmed.includes('\\')) return false;
  return true;
}

export function isSafeExternalUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('#') || trimmed.startsWith('./') || trimmed.startsWith('/')) {
    return !/\s/.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
}

function stripSkillExtension(filename: string): string {
  return filename.replace(/\.skill\.md$/i, '').replace(/\.md$/i, '').trim();
}

function isKebabSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.trim());
}

export function buildSkillSlug(rawName: string, filename: string): string {
  const candidate = rawName.trim() || stripSkillExtension(filename);
  return candidate
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'skill';
}

export function humanizeFilename(filename: string): string {
  const base = stripSkillExtension(filename).replace(/[-_]+/g, ' ').trim();
  if (!base) return 'Untitled Skill';
  return base.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

function unquoteYamlScalar(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function parseInlineArray(raw: string): string[] {
  const inner = raw.trim().slice(1, -1).trim();
  if (!inner) return [];
  return inner
    .split(',')
    .map((part) => unquoteYamlScalar(part))
    .filter(Boolean);
}

/**
 * Lightweight YAML frontmatter extractor supporting scalars, inline arrays
 * (`tags: [a, b]`), bullet lists, and folded/literal multiline strings.
 */
export function parseFrontmatter(rawMarkdown: string): {
  frontmatter: Record<string, string | string[]>;
  body: string;
} {
  const normalized = rawMarkdown.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---(?:\n+([\s\S]*))?$/);
  if (!match) {
    return { frontmatter: {}, body: normalized };
  }

  const block = match[1];
  const body = match[2] ?? '';
  const lines = block.split('\n');
  const frontmatter: Record<string, string | string[]> = {};

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith('#')) {
      i += 1;
      continue;
    }

    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!kv) {
      i += 1;
      continue;
    }

    const key = kv[1].toLowerCase();
    const rawValue = kv[2].trim();

    if (rawValue === '>' || rawValue === '|') {
      const multiline: string[] = [];
      i += 1;
      while (i < lines.length && (/^\s+/.test(lines[i]) || lines[i].trim() === '')) {
        multiline.push(lines[i].trim());
        i += 1;
      }
      frontmatter[key] =
        rawValue === '>'
          ? multiline.filter(Boolean).join(' ')
          : multiline.join('\n').trim();
      continue;
    }

    if (rawValue.startsWith('[') && rawValue.endsWith(']')) {
      frontmatter[key] = parseInlineArray(rawValue);
      i += 1;
      continue;
    }

    if (!rawValue) {
      const listItems: string[] = [];
      let j = i + 1;
      while (j < lines.length) {
        const nextLine = lines[j];
        const listMatch = nextLine.match(/^\s*-\s+(.*)$/);
        if (listMatch) {
          const item = unquoteYamlScalar(listMatch[1]);
          if (item) listItems.push(item);
          j += 1;
        } else if (nextLine.trim() === '') {
          j += 1;
        } else {
          break;
        }
      }
      if (listItems.length > 0) {
        frontmatter[key] = listItems;
        i = j;
        continue;
      }
      frontmatter[key] = '';
      i += 1;
      continue;
    }

    frontmatter[key] = unquoteYamlScalar(rawValue);
    i += 1;
  }

  return { frontmatter, body };
}

function extractFirstHeading(body: string): string {
  const lines = body.split('\n');
  let inFence = false;
  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = line.match(/^#\s+(.+)$/);
    if (match) return match[1].trim();
  }
  return '';
}

function extractFirstParagraph(body: string): string {
  const lines = body.split('\n');
  let inFence = false;
  const paragraphLines: string[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (/^```/.test(trimmed)) {
      inFence = !inFence;
      if (paragraphLines.length > 0) break;
      continue;
    }
    if (inFence) continue;

    if (!trimmed) {
      if (paragraphLines.length > 0) break;
      continue;
    }

    if (
      /^#{1,6}\s+/.test(trimmed) ||
      /^[-*+]\s+/.test(trimmed) ||
      /^\d+\.\s+/.test(trimmed) ||
      /^>/.test(trimmed) ||
      /^\|/.test(trimmed) ||
      /^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)
    ) {
      if (paragraphLines.length > 0) break;
      continue;
    }

    paragraphLines.push(trimmed);
  }

  return paragraphLines
    .join(' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[`*_]/g, '')
    .trim();
}

function normalizeTags(value: string | string[] | undefined): string[] {
  const rawList = Array.isArray(value)
    ? value
    : typeof value === 'string'
    ? value.split(',')
    : [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of rawList) {
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }
  return result;
}

function getScalar(value: string | string[] | undefined): string {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.join(', ').trim();
  return '';
}

function extractSectionHeadings(body: string): string[] {
  const lines = body.split('\n');
  const sections: string[] = [];
  let inFence = false;
  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = line.match(/^##\s+(.+)$/);
    if (match) {
      const heading = match[1].trim();
      if (heading && !sections.includes(heading)) {
        sections.push(heading);
      }
    }
  }
  return sections;
}

/**
 * Strips a leading `# Title` line when it repeats the drawer's display title.
 */
export function stripDuplicateTitleHeading(body: string, displayName: string): string {
  const normalized = body.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trimStart();
  const match = normalized.match(/^#\s+([^\n]+)(?:\n+|$)/);
  if (!match) return body.trim();
  const heading = match[1].trim();
  if (heading.toLowerCase() === displayName.trim().toLowerCase()) {
    return normalized.slice(match[0].length).trim();
  }
  return body.trim();
}

export function parseSkillMarkdown(
  filename: string,
  rawMarkdown: string,
  downloadUrl = '',
  source: 'github' | 'local' = 'local'
): SkillDocument {
  const { frontmatter, body } = parseFrontmatter(rawMarkdown);
  const rawFrontName = getScalar(frontmatter.name);
  const frontTitle = getScalar(frontmatter.title);
  const firstHeading = extractFirstHeading(body);

  // Google SKILL.md files use a kebab-case `name:` slug with the human title in `# Heading`.
  const name =
    frontTitle ||
    (rawFrontName && isKebabSlug(rawFrontName) && firstHeading ? firstHeading : '') ||
    rawFrontName ||
    firstHeading ||
    humanizeFilename(filename);

  const slug = buildSkillSlug(rawFrontName, filename);

  const description =
    getScalar(frontmatter.description) ||
    extractFirstParagraph(body) ||
    `Google SKILL.md file (${filename}).`;

  const category = getScalar(frontmatter.category) || 'Skill';
  const tags = normalizeTags(frontmatter.tags);
  const sections = extractSectionHeadings(body);
  const version = getScalar(frontmatter.version);

  return {
    id: filename.toLowerCase(),
    slug,
    filename,
    name,
    description,
    category,
    tags,
    sections,
    version,
    bodyMarkdown: body.trim(),
    rawMarkdown,
    downloadUrl: downloadUrl || `./${SKILLS_FOLDER_PATH}/${encodeURIComponent(filename)}`,
    source,
  };
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

/**
 * Parses a Markdown body into safe structured blocks for direct React rendering
 * (no dangerouslySetInnerHTML).
 */
export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    const fenceMatch = trimmed.match(/^```([A-Za-z0-9_+-]*)/);
    if (fenceMatch) {
      const language = fenceMatch[1] || '';
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: 'code', language, code: codeLines.join('\n') });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // Heading
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4 | 5 | 6;
      blocks.push({ type: 'heading', level, text: headingMatch[2].trim() });
      i += 1;
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', lines: quoteLines });
      continue;
    }

    // Pipe table (header + separator line)
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(lines[i + 1])
    ) {
      const headers = splitTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // Paragraph
    const pLines: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        /^```/.test(next) ||
        /^#{1,6}\s+/.test(next) ||
        /^[-*+]\s+/.test(next) ||
        /^\d+\.\s+/.test(next) ||
        /^>\s?/.test(next) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(next) ||
        (next.includes('|') &&
          i + 1 < lines.length &&
          /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(lines[i + 1]))
      ) {
        break;
      }
      pLines.push(next);
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: pLines.join(' ') });
  }

  return blocks;
}

/**
 * Tokenizes inline markdown (`code`, **bold**, *italic*, [label](safeUrl)).
 */
export function tokenizeInlineMarkdown(input: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern =
    /(`([^`]+)`)|(\[([^\]]+)\]\(([^)\s]+)\))|(\*\*([^*]+)\*\*|__([^_]+)__)|(\*([^*]+)\*|_([^_]+)_)/g;
  let lastIndex = 0;

  for (const match of input.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      tokens.push({ type: 'text', value: input.slice(lastIndex, start) });
    }

    if (match[2] !== undefined) {
      tokens.push({ type: 'code', value: match[2] });
    } else if (match[4] !== undefined && match[5] !== undefined) {
      if (isSafeExternalUrl(match[5])) {
        tokens.push({ type: 'link', label: match[4], href: match[5] });
      } else {
        tokens.push({ type: 'text', value: match[4] });
      }
    } else if (match[7] !== undefined || match[8] !== undefined) {
      tokens.push({ type: 'strong', value: match[7] ?? match[8] ?? '' });
    } else if (match[10] !== undefined || match[11] !== undefined) {
      tokens.push({ type: 'em', value: match[10] ?? match[11] ?? '' });
    }

    lastIndex = start + match[0].length;
  }

  if (lastIndex < input.length) {
    tokens.push({ type: 'text', value: input.slice(lastIndex) });
  }

  return tokens;
}

export function normalizeSkillsIndex(raw: unknown): string[] {
  const candidate = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { files?: unknown }).files)
    ? (raw as { files: unknown[] }).files
    : [];

  const seen = new Set<string>();
  const files: string[] = [];
  for (const entry of candidate) {
    if (typeof entry !== 'string') continue;
    const clean = entry.trim();
    if (!isSafeMarkdownFilename(clean)) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    files.push(clean);
  }
  return files;
}

export function getSkillCategories(skills: SkillDocument[]): string[] {
  const unique = new Set<string>();
  for (const skill of skills) {
    const cat = skill.category.trim();
    if (cat) unique.add(cat);
  }
  return ['All', ...Array.from(unique).sort((a, b) => a.localeCompare(b))];
}

export function countSkillsByCategory(skills: SkillDocument[], category: string): number {
  if (category === 'All') return skills.length;
  return skills.filter(
    (skill) => skill.category.trim().toLowerCase() === category.toLowerCase()
  ).length;
}

export function filterSkills(
  skills: SkillDocument[],
  category: string,
  query: string
): SkillDocument[] {
  const needle = query.trim().toLowerCase();
  return skills.filter((skill) => {
    const matchesCat =
      category === 'All' || skill.category.trim().toLowerCase() === category.toLowerCase();
    if (!matchesCat) return false;
    if (!needle) return true;

    const haystack = [
      skill.name,
      skill.slug,
      `@${skill.slug}`,
      skill.filename,
      skill.category,
      skill.description,
      skill.version,
      ...skill.tags,
      ...skill.sections,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(needle);
  });
}

/**
 * Fetches `*.md` skill files from the public GitHub Contents API, falling back
 * cleanly to `./skills/index.json` when offline, rate-limited, or missing.
 */
export async function loadSkillsGallery(
  fetchImpl: typeof fetch = fetch,
  options: {
    owner?: string;
    repo?: string;
    folder?: string;
    localBaseUrl?: string;
  } = {}
): Promise<SkillsLoadResult> {
  const owner = options.owner ?? SKILLS_GITHUB_OWNER;
  const repo = options.repo ?? SKILLS_GITHUB_REPO;
  const folder = options.folder ?? SKILLS_FOLDER_PATH;
  const localBase = (options.localBaseUrl ?? `./${folder}`).replace(/\/+$/, '');

  // 1. Primary: Public GitHub Contents API
  let githubError: string | null = null;
  try {
    const apiUrl = buildGitHubSkillsApiUrl(owner, repo, folder);
    const response = await fetchImpl(apiUrl, {
      headers: { Accept: 'application/vnd.github+json' },
    });

    if (response.ok) {
      const payload: unknown = await response.json();
      if (Array.isArray(payload)) {
        const mdEntries = (payload as GitHubContentItem[]).filter(
          (item) =>
            (item.type === 'file' || item.type === undefined) &&
            typeof item.name === 'string' &&
            isSafeMarkdownFilename(item.name) &&
            typeof item.download_url === 'string' &&
            isSafeExternalUrl(item.download_url)
        );

        const loaded = await Promise.all(
          mdEntries.map(async (item) => {
            const filename = item.name as string;
            const downloadUrl = item.download_url as string;
            const fileRes = await fetchImpl(downloadUrl);
            if (!fileRes.ok) return null;
            const raw = await fileRes.text();
            return parseSkillMarkdown(filename, raw, downloadUrl, 'github');
          })
        );

        const skills = loaded
          .filter((item): item is SkillDocument => item !== null)
          .sort((a, b) => a.name.localeCompare(b.name));

        if (skills.length > 0) {
          return { skills, source: 'github', error: null };
        }
      }
    } else {
      githubError = `GitHub API returned ${response.status}`;
    }
  } catch (err) {
    githubError = err instanceof Error ? err.message : 'GitHub API unavailable';
  }

  // 2. Fallback: Local ./skills/index.json manifest
  try {
    const indexRes = await fetchImpl(`${localBase}/index.json`);
    if (indexRes.ok) {
      const indexJson: unknown = await indexRes.json();
      const filenames = normalizeSkillsIndex(indexJson);

      const loaded = await Promise.all(
        filenames.map(async (filename) => {
          const url = `${localBase}/${encodeURIComponent(filename)}`;
          const fileRes = await fetchImpl(url);
          if (!fileRes.ok) return null;
          const raw = await fileRes.text();
          return parseSkillMarkdown(filename, raw, url, 'local');
        })
      );

      const skills = loaded
        .filter((item): item is SkillDocument => item !== null)
        .sort((a, b) => a.name.localeCompare(b.name));

      if (skills.length > 0) {
        return { skills, source: 'local', error: null };
      }
    }
  } catch {
    // Fall through to empty result below.
  }

  return {
    skills: [],
    source: 'empty',
    error: githubError ?? 'No skill markdown files found.',
  };
}
