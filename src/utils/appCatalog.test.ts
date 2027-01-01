import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPortfolioApp,
  countByCategory,
  filterApps,
  formatAppsJsFile,
  getAppVisualTheme,
  getCatalogSignature,
  getFeaturedSpotlightApps,
  getLinkHost,
  getLinkLabel,
  getSpotlightApps,
  isValidAppUrl,
  normalizeApps,
  parseTagsText,
  validateAppInput,
} from './appCatalog';
import type { PortfolioApp } from '../types';

const fixtures: PortfolioApp[] = [
  {
    name: 'Orbital Tow — Vector Thrust',
    category: 'Arcade & Physics',
    status: 'Published',
    tags: ['Physics', 'Vector'],
    description: 'Tow orbital cargo with retro thrust controls.',
    link: '',
  },
  {
    name: 'Frostpine Dash',
    category: 'Watercolour & Winter',
    status: 'Published',
    tags: ['Winter', 'Watercolour'],
    description: 'Fast dash across misty alpine pines.',
    link: 'https://github.com/jbradburys-pi/frostpine-dash',
  },
  {
    name: 'Prompt Sketch',
    category: 'AI & Creative Tools',
    status: 'Tool',
    tags: ['AI', 'Tools'],
    description: 'Lightweight creative experiment.',
    link: 'https://aistudio.google.com/apps/demo',
  },
];

test('isValidAppUrl validates http(s) and relative paths and blocks unsafe schemes', () => {
  assert.equal(isValidAppUrl('https://github.com/jbradburys-pi'), true);
  assert.equal(isValidAppUrl('./play/index.html'), true);
  assert.equal(isValidAppUrl('javascript:alert(1)'), false);
  assert.equal(isValidAppUrl(''), false);
});

test('getSpotlightApps selects only Published entries', () => {
  const spotlight = getSpotlightApps(fixtures);
  assert.equal(spotlight.length, 2);
  assert.equal(spotlight[0].name, 'Orbital Tow — Vector Thrust');
  assert.equal(spotlight[1].name, 'Frostpine Dash');
});

test('filterApps filters by category and search query including tags', () => {
  assert.equal(filterApps(fixtures, 'All', '').length, 3);
  assert.equal(filterApps(fixtures, 'Arcade & Physics', '').length, 1);
  assert.equal(filterApps(fixtures, 'Watercolour & Winter', '').length, 1);
  assert.equal(filterApps(fixtures, 'AI & Creative Tools', '').length, 1);
  assert.equal(filterApps(fixtures, 'All', 'vector').length, 1);
  assert.equal(filterApps(fixtures, 'Arcade & Physics', 'winter').length, 0);
  assert.equal(countByCategory(fixtures, 'All'), 3);
  assert.equal(countByCategory(fixtures, 'Arcade & Physics'), 1);
});

test('parseTagsText trims and deduplicates tags', () => {
  assert.deepEqual(parseTagsText(' Physics, Vector, physics , , Space '), [
    'Physics',
    'Vector',
    'Space',
  ]);
});

test('validateAppInput and buildPortfolioApp handle optional link cleanly', () => {
  const invalid = validateAppInput({
    name: '',
    category: '',
    status: '',
    tagsText: '',
    description: '',
    link: 'javascript:alert(1)',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.category);
  assert.ok(invalid.errors.status);
  assert.ok(invalid.errors.description);
  assert.ok(invalid.errors.link);

  const validNoLink = validateAppInput({
    name: 'Nova Drift',
    category: 'Arcade & Physics',
    status: 'Published',
    tagsText: 'Arcade, Retro',
    description: 'Pilot through asteroids.',
    link: '',
  });
  assert.equal(validNoLink.valid, true);
  assert.deepEqual(
    buildPortfolioApp({
      name: ' Nova Drift ',
      category: 'Arcade & Physics',
      status: 'Published',
      tagsText: 'Arcade, Retro',
      description: ' Pilot through asteroids. ',
      link: '',
    }),
    {
      name: 'Nova Drift',
      category: 'Arcade & Physics',
      status: 'Published',
      tags: ['Arcade', 'Retro'],
      description: 'Pilot through asteroids.',
      link: '',
    }
  );
});

test('normalizeApps rejects unsafe links and keeps valid 6-field entries', () => {
  const normalized = normalizeApps([
    fixtures[0],
    fixtures[2],
    {
      name: 'Bad Entry',
      category: 'AI & Creative Tools',
      status: 'Prototype',
      tags: ['Test'],
      description: 'Unsafe URL.',
      link: 'javascript:void(0)',
    },
    null,
  ]);
  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].name, 'Orbital Tow — Vector Thrust');
  assert.equal(normalized[1].status, 'Tool');
});

test('formatAppsJsFile, catalog signature, theme mapping, and link labels work as expected', () => {
  const js = formatAppsJsFile(fixtures.slice(0, 1));
  assert.ok(js.includes('export const apps = ['));
  assert.ok(js.includes('"category": "Arcade & Physics"'));
  assert.ok(js.includes('"status": "Published"'));

  const sigA = getCatalogSignature(fixtures.slice(0, 1));
  const sigB = getCatalogSignature(fixtures);
  assert.equal(sigA, getCatalogSignature(fixtures.slice(0, 1)));
  assert.notEqual(sigA, sigB);

  assert.equal(getAppVisualTheme(fixtures[0]), 'orbital');
  assert.equal(getAppVisualTheme(fixtures[1]), 'frostpine');
  assert.equal(getAppVisualTheme(fixtures[2]), 'aiLab');
  assert.equal(
    getAppVisualTheme({
      ...fixtures[0],
      name: 'TETHER — Raspberry Pi 5 Xbox One Salvage Game',
    }),
    'orbital'
  );
  assert.equal(getLinkLabel(''), 'GitHub Profile');
  assert.equal(getLinkLabel('https://github.com/jbradburys-pi'), 'GitHub Profile');
  assert.equal(getLinkLabel('https://github.com/jbradburys-pi/frostpine-dash'), 'View Repo');
  assert.equal(getLinkLabel('https://aistudio.google.com/apps/demo'), 'Launch App');
  assert.equal(getLinkHost('https://www.github.com/jbradburys-pi'), 'github.com');
});

test('getFeaturedSpotlightApps excludes Frostpine Dash and maps Skirmish artwork themes', () => {
  const spaceApp: PortfolioApp = {
    name: 'Skirmish Space Arcade',
    category: 'Arcade & Physics',
    status: 'Published',
    tags: ['HTML5', '2D'],
    description: 'Space combat arcade.',
    link: 'https://skirmish-space-arcade.ai.studio',
  };
  const cavernApp: PortfolioApp = {
    name: 'SKIRMISH: Cavern Thrust',
    category: 'Arcade & Physics',
    status: 'Published',
    tags: ['Vector-Pixel'],
    description: 'Retro cavern thrust arcade.',
    link: 'https://skirmish-cavern-thrust.ai.studio',
  };

  const featured = getFeaturedSpotlightApps([...fixtures, spaceApp, cavernApp]);
  assert.deepEqual(
    featured.map((app) => app.name),
    ['Orbital Tow — Vector Thrust', 'Skirmish Space Arcade', 'SKIRMISH: Cavern Thrust']
  );
  assert.equal(getAppVisualTheme(spaceApp), 'skirmishSpace');
  assert.equal(getAppVisualTheme(cavernApp), 'skirmishCavern');
});
