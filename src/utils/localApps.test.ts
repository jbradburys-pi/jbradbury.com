import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_LOCAL_APP_CATEGORY,
  isSafeLocalAppUrl,
  loadLocalApps,
  normalizeLocalAppEntry,
  parseLocalAppsManifest,
} from './localApps';

test('isSafeLocalAppUrl accepts safe relative and http(s) URLs', () => {
  assert.equal(isSafeLocalAppUrl('./apps/my-game/'), true);
  assert.equal(isSafeLocalAppUrl('./apps/demo/index.html'), true);
  assert.equal(isSafeLocalAppUrl('https://example.com/app'), true);
  assert.equal(isSafeLocalAppUrl('http://localhost:8080/game/'), true);
});

test('isSafeLocalAppUrl rejects unsafe or traversal URLs', () => {
  assert.equal(isSafeLocalAppUrl(''), false);
  assert.equal(isSafeLocalAppUrl('   '), false);
  assert.equal(isSafeLocalAppUrl('./'), false);
  assert.equal(isSafeLocalAppUrl('./apps/../secret/'), false);
  assert.equal(isSafeLocalAppUrl('./apps/my game/'), false);
  assert.equal(isSafeLocalAppUrl('//evil.example/app'), false);
  assert.equal(isSafeLocalAppUrl('/root-relative/'), false);
  assert.equal(isSafeLocalAppUrl('javascript:alert(1)'), false);
  assert.equal(isSafeLocalAppUrl('data:text/html,<script>alert(1)</script>'), false);
});

test('normalizeLocalAppEntry fills defaults and enforces source: "local"', () => {
  const normalized = normalizeLocalAppEntry({
    id: '  lunar-lander  ',
    title: '  Lunar Lander  ',
    description: '  Retro landing sim. ',
    category: '  ',
    url: ' ./apps/lunar-lander/ ',
    source: 'external',
  });

  assert.deepEqual(normalized, {
    id: 'lunar-lander',
    title: 'Lunar Lander',
    description: 'Retro landing sim.',
    category: DEFAULT_LOCAL_APP_CATEGORY,
    url: './apps/lunar-lander/',
    source: 'local',
  });

  const withTags = normalizeLocalAppEntry({
    id: 'carrier-strike',
    title: 'MACH ONE',
    description: 'Flight shooter.',
    category: 'Arcade',
    tags: [' 8-bit ', 'Arcade', 'arcade', '', 42],
    url: './apps/carrier-strike/',
  });

  assert.deepEqual(withTags?.tags, ['8-bit', 'Arcade']);
});

test('normalizeLocalAppEntry rejects invalid entries', () => {
  assert.equal(normalizeLocalAppEntry(null), null);
  assert.equal(normalizeLocalAppEntry([]), null);
  assert.equal(normalizeLocalAppEntry({ id: 'a', title: 'A' }), null);
  assert.equal(normalizeLocalAppEntry({ id: '', title: 'A', url: './apps/a/' }), null);
  assert.equal(
    normalizeLocalAppEntry({ id: 'xss', title: 'Bad', url: 'javascript:void(0)' }),
    null
  );
});

test('parseLocalAppsManifest filters invalid rows and deduplicates by id', () => {
  const parsed = parseLocalAppsManifest([
    { id: 'one', title: 'One', description: 'First', category: 'Games', url: './apps/one/' },
    { id: 'one', title: 'Duplicate', url: './apps/one-dup/' },
    { id: 'bad', title: 'Bad', url: './apps/../escape/' },
    'not-an-object',
    { id: 'two', title: 'Two', description: '', category: 'Tools', url: './apps/two/' },
  ]);

  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].title, 'One');
  assert.equal(parsed[1].title, 'Two');
  assert.equal(parsed[0].source, 'local');
  assert.equal(parsed[1].source, 'local');
});

test('parseLocalAppsManifest returns empty array for non-array JSON', () => {
  assert.deepEqual(parseLocalAppsManifest({}), []);
  assert.deepEqual(parseLocalAppsManifest('oops'), []);
  assert.deepEqual(parseLocalAppsManifest(null), []);
});

test('loadLocalApps handles empty manifest, valid manifest, HTTP errors, and network failures', async () => {
  const emptyFetch = (async () =>
    new Response(JSON.stringify([]), { status: 200 })) as typeof fetch;
  assert.deepEqual(await loadLocalApps('./data/local-apps.json', emptyFetch), []);

  const validFetch = (async () =>
    new Response(
      JSON.stringify([
        {
          id: 'pong',
          title: 'Vector Pong',
          description: 'Classic paddle duel.',
          category: 'Arcade',
          url: './apps/pong/',
          source: 'local',
        },
      ]),
      { status: 200 }
    )) as typeof fetch;
  const loaded = await loadLocalApps('./data/local-apps.json', validFetch);
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].url, './apps/pong/');

  const missingFetch = (async () =>
    new Response('Not found', { status: 404 })) as typeof fetch;
  assert.deepEqual(await loadLocalApps('./data/local-apps.json', missingFetch), []);

  const throwingFetch = (async () => {
    throw new Error('offline');
  }) as typeof fetch;
  assert.deepEqual(await loadLocalApps('./data/local-apps.json', throwingFetch), []);
});
