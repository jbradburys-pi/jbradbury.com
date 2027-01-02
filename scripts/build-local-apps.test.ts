import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  buildAndCopyLocalApps,
  extractHtmlMetadata,
  generateLocalAppsManifest,
  humanizeSlug,
  isValidSlug,
} from './build-local-apps.mjs';

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'jbradbury-local-apps-'));
}

test('isValidSlug accepts clean directory names and rejects unsafe ones', () => {
  assert.equal(isValidSlug('star-dodge'), true);
  assert.equal(isValidSlug('demo_v1.2'), true);
  assert.equal(isValidSlug('.hidden'), false);
  assert.equal(isValidSlug('..'), false);
  assert.equal(isValidSlug('a/../b'), false);
  assert.equal(isValidSlug('has space'), false);
});

test('humanizeSlug converts kebab/snake names to title case', () => {
  assert.equal(humanizeSlug('cavern-runner'), 'Cavern Runner');
  assert.equal(humanizeSlug('audio_synth_tool'), 'Audio Synth Tool');
});

test('extractHtmlMetadata parses title and meta description regardless of attribute order', () => {
  const html = `
    <html>
      <head>
        <title> Vector &amp; Synth  Lab </title>
        <meta content='Play &quot;retro&quot; waves&#39; live.' name='description' />
      </head>
    </html>
  `;
  assert.deepEqual(extractHtmlMetadata(html), {
    title: 'Vector & Synth Lab',
    description: 'Play "retro" waves\' live.',
  });
});

test('generateLocalAppsManifest writes [] when apps/ does not exist or is empty', () => {
  const tmp = makeTempDir();
  try {
    const manifestPath = path.join(tmp, 'public', 'data', 'local-apps.json');
    const resultMissing = generateLocalAppsManifest({
      rootDir: tmp,
      manifestPath,
    });
    assert.deepEqual(resultMissing, []);
    assert.deepEqual(JSON.parse(fs.readFileSync(manifestPath, 'utf8')), []);

    fs.mkdirSync(path.join(tmp, 'apps'), { recursive: true });
    const resultEmpty = generateLocalAppsManifest({
      rootDir: tmp,
      manifestPath,
    });
    assert.deepEqual(resultEmpty, []);
    assert.deepEqual(JSON.parse(fs.readFileSync(manifestPath, 'utf8')), []);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('generateLocalAppsManifest respects app.json -> metadata.json -> package.json/index.html -> slug fallback order', () => {
  const tmp = makeTempDir();
  try {
    const appsDir = path.join(tmp, 'apps');

    // 1. app.json overrides metadata.json, package.json, and index.html
    const appJsonDir = path.join(appsDir, 'alpha-app');
    fs.mkdirSync(appJsonDir, { recursive: true });
    fs.writeFileSync(
      path.join(appJsonDir, 'app.json'),
      JSON.stringify({
        title: 'Alpha Override',
        description: 'From app.json.',
        category: 'Arcade & Physics',
        tags: ['Retro', 'Arcade', 'retro'],
      }),
      'utf8'
    );
    fs.writeFileSync(
      path.join(appJsonDir, 'metadata.json'),
      JSON.stringify({
        name: 'Alpha Studio Name',
        description: 'From metadata.json.',
        category: 'Ignored Category',
        tags: ['Ignored'],
      }),
      'utf8'
    );
    fs.writeFileSync(
      path.join(appJsonDir, 'index.html'),
      '<title>Alpha HTML</title><meta name="description" content="From HTML.">',
      'utf8'
    );

    // 2. AI Studio metadata.json fallback (no app.json)
    const studioDir = path.join(appsDir, 'beta-studio');
    fs.mkdirSync(studioDir, { recursive: true });
    fs.writeFileSync(
      path.join(studioDir, 'metadata.json'),
      JSON.stringify({
        name: 'Beta Carrier Strike',
        description: 'From studio metadata.',
        category: 'Flight Sim',
        tags: ['8-bit', 'Chiptune'],
      }),
      'utf8'
    );
    fs.writeFileSync(
      path.join(studioDir, 'package.json'),
      JSON.stringify({ name: 'react-example', description: 'Pkg desc.' }),
      'utf8'
    );
    fs.writeFileSync(
      path.join(studioDir, 'index.html'),
      '<title>Beta HTML</title><meta name="description" content="HTML desc.">',
      'utf8'
    );

    // 3. index.html title + package.json description fallback
    const pkgDir = path.join(appsDir, 'gamma-tool');
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.writeFileSync(
      path.join(pkgDir, 'package.json'),
      JSON.stringify({ name: 'react-example', description: 'Sprite sketchpad.' }),
      'utf8'
    );
    fs.writeFileSync(
      path.join(pkgDir, 'index.html'),
      '<title>Gamma Sketchpad</title><meta name="description" content="Fallback HTML desc.">',
      'utf8'
    );

    // 4. index.html meta description fallback when no app.json/metadata.json/package.json description
    const htmlOnlyDir = path.join(appsDir, 'delta-html');
    fs.mkdirSync(htmlOnlyDir, { recursive: true });
    fs.writeFileSync(
      path.join(htmlOnlyDir, 'index.html'),
      '<title>Delta Racer</title><meta name="description" content="HTML only description.">',
      'utf8'
    );

    // 5. Bare slug fallback
    const bareDir = path.join(appsDir, 'epsilon-bare');
    fs.mkdirSync(bareDir, { recursive: true });
    fs.writeFileSync(path.join(bareDir, 'index.html'), '<h1>Bare</h1>', 'utf8');

    // Ignored entries
    fs.mkdirSync(path.join(appsDir, '.draft'), { recursive: true });
    fs.writeFileSync(path.join(appsDir, 'README.md'), 'ignore me', 'utf8');

    const manifestPath = path.join(tmp, 'public', 'data', 'local-apps.json');
    const manifest = generateLocalAppsManifest({ rootDir: tmp, manifestPath });

    assert.deepEqual(manifest, [
      {
        id: 'alpha-app',
        title: 'Alpha Override',
        description: 'From app.json.',
        category: 'Arcade & Physics',
        url: './apps/alpha-app/',
        source: 'local',
        tags: ['Retro', 'Arcade'],
      },
      {
        id: 'beta-studio',
        title: 'Beta Carrier Strike',
        description: 'From studio metadata.',
        category: 'Flight Sim',
        url: './apps/beta-studio/',
        source: 'local',
        tags: ['8-bit', 'Chiptune'],
      },
      {
        id: 'delta-html',
        title: 'Delta Racer',
        description: 'HTML only description.',
        category: 'Self-Hosted',
        url: './apps/delta-html/',
        source: 'local',
      },
      {
        id: 'epsilon-bare',
        title: 'Epsilon Bare',
        description: '',
        category: 'Self-Hosted',
        url: './apps/epsilon-bare/',
        source: 'local',
      },
      {
        id: 'gamma-tool',
        title: 'Gamma Sketchpad',
        description: 'Sprite sketchpad.',
        category: 'Self-Hosted',
        url: './apps/gamma-tool/',
        source: 'local',
      },
    ]);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('buildAndCopyLocalApps copies static apps, retries with --legacy-peer-deps, and builds with vite base', () => {
  const tmp = makeTempDir();
  try {
    const appsDir = path.join(tmp, 'apps');
    const distAppsDir = path.join(tmp, 'dist', 'apps');

    const staticDir = path.join(appsDir, 'plain-html');
    fs.mkdirSync(staticDir, { recursive: true });
    fs.writeFileSync(path.join(staticDir, 'index.html'), '<p>Static</p>', 'utf8');
    fs.mkdirSync(path.join(staticDir, '.git'), { recursive: true });
    fs.writeFileSync(path.join(staticDir, '.git', 'HEAD'), 'ref: refs/heads/main', 'utf8');

    const viteDir = path.join(appsDir, 'vite-game');
    fs.mkdirSync(viteDir, { recursive: true });
    fs.writeFileSync(
      path.join(viteDir, 'package.json'),
      JSON.stringify({ name: 'vite-game', scripts: { build: 'vite build' } }),
      'utf8'
    );
    fs.writeFileSync(path.join(viteDir, 'package-lock.json'), '{}', 'utf8');

    const noLockDir = path.join(appsDir, 'tool-app');
    fs.mkdirSync(noLockDir, { recursive: true });
    fs.writeFileSync(
      path.join(noLockDir, 'package.json'),
      JSON.stringify({ name: 'tool-app', scripts: { build: 'vite build' } }),
      'utf8'
    );

    const calls: Array<{ cmd: string; args: string[]; cwd: string }> = [];
    let failedOnce = false;
    const fakeRunner = (cmd: string, args: string[], cwd: string) => {
      const name = path.basename(cwd);
      calls.push({ cmd, args, cwd: name });
      if (name === 'vite-game' && args.length === 1 && args[0] === 'ci' && !failedOnce) {
        failedOnce = true;
        throw new Error('ERESOLVE peer dependency conflict');
      }
      if (args.includes('build')) {
        const outDir = path.join(cwd, 'dist');
        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(path.join(outDir, 'index.html'), `<h1>${name}</h1>`, 'utf8');
      }
    };

    const copied = buildAndCopyLocalApps({
      rootDir: tmp,
      appsDir,
      distAppsDir,
      runner: fakeRunner,
    });

    assert.deepEqual(copied, ['plain-html', 'tool-app', 'vite-game']);
    assert.equal(fs.existsSync(path.join(distAppsDir, 'plain-html', 'index.html')), true);
    assert.equal(fs.existsSync(path.join(distAppsDir, 'plain-html', '.git')), false);
    assert.equal(
      fs.readFileSync(path.join(distAppsDir, 'vite-game', 'index.html'), 'utf8'),
      '<h1>vite-game</h1>'
    );
    assert.equal(
      fs.readFileSync(path.join(distAppsDir, 'tool-app', 'index.html'), 'utf8'),
      '<h1>tool-app</h1>'
    );

    assert.deepEqual(calls, [
      { cmd: 'npm', args: ['install'], cwd: 'tool-app' },
      { cmd: 'npm', args: ['run', 'build', '--', '--base=./'], cwd: 'tool-app' },
      { cmd: 'npm', args: ['ci'], cwd: 'vite-game' },
      { cmd: 'npm', args: ['ci', '--legacy-peer-deps'], cwd: 'vite-game' },
      { cmd: 'npm', args: ['run', 'build', '--', '--base=./'], cwd: 'vite-game' },
    ]);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
