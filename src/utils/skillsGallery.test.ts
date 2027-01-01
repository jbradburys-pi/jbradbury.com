import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGitHubSkillsApiUrl,
  countSkillsByCategory,
  filterSkills,
  getSkillCategories,
  isSafeExternalUrl,
  isSafeMarkdownFilename,
  loadSkillsGallery,
  normalizeSkillsIndex,
  parseFrontmatter,
  parseMarkdownBlocks,
  parseSkillMarkdown,
  stripDuplicateTitleHeading,
  tokenizeInlineMarkdown,
} from './skillsGallery';

test('parseFrontmatter extracts scalars, inline arrays, bullet lists, and folded multiline strings', () => {
  const raw = `---
name: "Arcade Physics Tuner"
description: >
  Balances thrust curves
  and bounce feel.
category: Game Dev
tags:
  - canvas
  - physics
aliases: [arcade, vector]
version: 1.2.0
---

# Ignored Heading

Body content here.`;

  const { frontmatter, body } = parseFrontmatter(raw);
  assert.equal(frontmatter.name, 'Arcade Physics Tuner');
  assert.equal(frontmatter.description, 'Balances thrust curves and bounce feel.');
  assert.equal(frontmatter.category, 'Game Dev');
  assert.deepEqual(frontmatter.tags, ['canvas', 'physics']);
  assert.deepEqual(frontmatter.aliases, ['arcade', 'vector']);
  assert.equal(frontmatter.version, '1.2.0');
  assert.ok(body.startsWith('# Ignored Heading'));
});

test('parseSkillMarkdown supports title alias and falls back cleanly without frontmatter', () => {
  const withTitle = parseSkillMarkdown(
    'shader-helper.md',
    `---
title: Shader Helper
tags: [glsl, retro]
---

Helps tune subtle scanlines.`
  );
  assert.equal(withTitle.name, 'Shader Helper');
  assert.equal(withTitle.description, 'Helps tune subtle scanlines.');
  assert.equal(withTitle.category, 'Skill');
  assert.deepEqual(withTitle.tags, ['glsl', 'retro']);

  const plain = parseSkillMarkdown(
    'my-custom-persona.md',
    `# Custom Persona

Writes crisp arcade design notes for indie games.

## Notes
- Keep it concise`
  );
  assert.equal(plain.id, 'my-custom-persona.md');
  assert.equal(plain.name, 'Custom Persona');
  assert.equal(plain.description, 'Writes crisp arcade design notes for indie games.');
  assert.equal(plain.category, 'Skill');
  assert.equal(plain.version, '');

  const bare = parseSkillMarkdown('quick-note.md', 'Just a short line.');
  assert.equal(bare.name, 'Quick Note');
  assert.equal(bare.description, 'Just a short line.');
});

test('parseMarkdownBlocks and tokenizeInlineMarkdown handle rich content safely', () => {
  const blocks = parseMarkdownBlocks(`# Title

Paragraph with **bold**, *italic*, \`code\`, [Docs](https://example.com), and [Bad](javascript:alert(1)).

- One
- Two

1. First
2. Second

> Remember safety

| Key | Val |
| --- | --- |
| A | 1 |

\`\`\`ts
const x = 42;
\`\`\`

---`);

  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[1].type, 'paragraph');
  assert.equal(blocks[2].type, 'list');
  assert.equal(blocks[3].type, 'list');
  assert.equal(blocks[4].type, 'blockquote');
  assert.equal(blocks[5].type, 'table');
  assert.equal(blocks[6].type, 'code');
  assert.equal(blocks[7].type, 'hr');

  const inline = tokenizeInlineMarkdown(
    'Use `dt`, **safe** *math*, [Docs](https://example.com), and [XSS](javascript:alert(1)).'
  );
  assert.ok(inline.some((t) => t.type === 'code' && t.value === 'dt'));
  assert.ok(inline.some((t) => t.type === 'strong' && t.value === 'safe'));
  assert.ok(inline.some((t) => t.type === 'em' && t.value === 'math'));
  assert.ok(inline.some((t) => t.type === 'link' && t.href === 'https://example.com'));
  assert.equal(
    inline.some((t) => t.type === 'link' && t.href.includes('javascript:')),
    false
  );
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('https://github.com/jbradburys-pi'), true);
});

test('filtering, filename sanitization, and index normalization work accurately', () => {
  assert.equal(isSafeMarkdownFilename('persona.md'), true);
  assert.equal(isSafeMarkdownFilename('notes.txt'), false);
  assert.equal(isSafeMarkdownFilename('../secret.md'), false);
  assert.equal(isSafeMarkdownFilename('sub/file.md'), false);

  assert.deepEqual(
    normalizeSkillsIndex(['a.md', '../evil.md', 'README.txt', 'a.md', 'b.md']),
    ['a.md', 'b.md']
  );

  const skills = [
    parseSkillMarkdown(
      'alpha.md',
      `---
name: Alpha Tuner
category: Game Dev
tags: [physics]
description: Tunes ships
---`
    ),
    parseSkillMarkdown(
      'beta.md',
      `---
name: Beta Synth
category: Audio
tags: [sid, chiptune]
description: Composes music
---`
    ),
  ];

  assert.deepEqual(getSkillCategories(skills), ['All', 'Audio', 'Game Dev']);
  assert.equal(countSkillsByCategory(skills, 'Audio'), 1);
  assert.equal(filterSkills(skills, 'All', 'sid').length, 1);
  assert.equal(filterSkills(skills, 'Game Dev', 'alpha').length, 1);
  assert.equal(filterSkills(skills, 'Game Dev', 'sid').length, 0);
});

test('loadSkillsGallery loads from GitHub API and falls back to local ./skills/index.json', async () => {
  const apiUrl = buildGitHubSkillsApiUrl('owner', 'repo', 'skills');
  assert.equal(apiUrl, 'https://api.github.com/repos/owner/repo/contents/skills');

  const githubMockFetch = async (input: RequestInfo | URL): Promise<Response> => {
    const url = String(input);
    if (url === apiUrl) {
      return new Response(
        JSON.stringify([
          { name: 'ignore.txt', type: 'file', download_url: 'https://raw.githubusercontent.com/x/ignore.txt' },
          { name: 'dir', type: 'dir', download_url: null },
          { name: 'hero-skill.md', type: 'file', download_url: 'https://raw.githubusercontent.com/x/hero-skill.md' },
        ]),
        { status: 200 }
      );
    }
    if (url === 'https://raw.githubusercontent.com/x/hero-skill.md') {
      return new Response('---\nname: Hero Skill\ncategory: AI\n---\nPrompt body', { status: 200 });
    }
    return new Response('Not found', { status: 404 });
  };

  const ghResult = await loadSkillsGallery(githubMockFetch as typeof fetch, {
    owner: 'owner',
    repo: 'repo',
    folder: 'skills',
  });
  assert.equal(ghResult.source, 'github');
  assert.equal(ghResult.skills.length, 1);
  assert.equal(ghResult.skills[0].name, 'Hero Skill');

  const fallbackMockFetch = async (input: RequestInfo | URL): Promise<Response> => {
    const url = String(input);
    if (url === apiUrl) {
      return new Response('Rate limited', { status: 403 });
    }
    if (url === './skills/index.json') {
      return new Response(JSON.stringify(['local-one.md']), { status: 200 });
    }
    if (url === './skills/local-one.md') {
      return new Response('# Local One\n\nOffline skill description.', { status: 200 });
    }
    return new Response('Not found', { status: 404 });
  };

  const localResult = await loadSkillsGallery(fallbackMockFetch as typeof fetch, {
    owner: 'owner',
    repo: 'repo',
    folder: 'skills',
  });
  assert.equal(localResult.source, 'local');
  assert.equal(localResult.skills.length, 1);
  assert.equal(localResult.skills[0].name, 'Local One');
});

test('parseSkillMarkdown natively handles Google *.SKILL.md format with @slug and sections', () => {
  const raw = `---
name: nightcafe-art-critique
description: Critique AI artwork or compare two generated images for NightCafe workflows.
---
# NightCafe Art Critique

Provide concise, actionable text critiques for AI artworks.

## When to Use

  - The user asks for a critique on an AI image.
  - The user attaches images with \`@nightcafe-art-critique\`.

## Steps

1.  **Scope guard:** Only enforce the 3-bullet layout during critiques.
2.  **Text-only enforcement:** Never call image generation tools.

## Gotchas

  - Do NOT generate an image.
`;

  assert.equal(isSafeMarkdownFilename('nightcafe-art-critique.SKILL.md'), true);
  const skill = parseSkillMarkdown('nightcafe-art-critique.SKILL.md', raw);

  assert.equal(skill.name, 'NightCafe Art Critique');
  assert.equal(skill.slug, 'nightcafe-art-critique');
  assert.equal(skill.category, 'Skill');
  assert.deepEqual(skill.sections, ['When to Use', 'Steps', 'Gotchas']);

  const deduped = stripDuplicateTitleHeading(skill.bodyMarkdown, skill.name);
  assert.equal(deduped.startsWith('# NightCafe Art Critique'), false);
  assert.ok(deduped.startsWith('Provide concise, actionable text critiques'));

  assert.equal(filterSkills([skill], 'All', '@nightcafe-art-critique').length, 1);
  assert.equal(filterSkills([skill], 'All', 'gotchas').length, 1);

  const blocks = parseMarkdownBlocks(deduped);
  const lists = blocks.filter((b) => b.type === 'list');
  assert.equal(lists.length, 3);
  assert.equal(lists[0].ordered, false);
  assert.equal(lists[1].ordered, true);
  assert.equal(lists[2].ordered, false);
  assert.equal(lists[1].items[0], '**Scope guard:** Only enforce the 3-bullet layout during critiques.');
});

