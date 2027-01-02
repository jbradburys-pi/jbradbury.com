import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  buildAndCopyLocalApps,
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

test('generateLocalAppsManifest reads optional app.json and falls back cleanly', () => {
  const tmp = makeTempDir();
  try {
    const appsDir = path.join(tmp, 'apps');
    const plainDir = path.join(appsDir, 'tiny-pong');
    const metaDir = path.join(appsDir, 'star-drift');
    const pkgDir = path.join(appsDir, 'pixel-forge');
    const hiddenDir = path.join(appsDir, '.draft');

    fs.mkdirSync(plainDir, { recursive: true });
    fs.writeFileSync(path.join(plainDir, 'index.html'), '<h1>Pong</h1>', 'utf8');

    fs.mkdirSync(metaDir, { recursive: true });
    fs.writeFileSync(
      path.join(metaDir, 'app.json'),
      JSON.stringify({
        title: 'Star Drift',
        description: 'Zero-G racer.',
        category: 'Arcade & Physics',
      }),
      'utf8'
    );

    fs.mkdirSync(pkgDir, { recursive: true });
    fs.writeFileSync(
      path.join(pkgDir, 'package.json'),
      JSON.stringify({
        name: 'pixel-forge-app',
        description: 'Sprite sketchpad.',
      }),
      'utf8'
    );

    fs.mkdirSync(hiddenDir, { recursive: true });
    fs.writeFileSync(path.join(appsDir, 'README.md'), 'ignore me', 'utf8');

    const manifestPath = path.join(tmp, 'public', 'data', 'local-apps.json');
    const manifest = generateLocalAppsManifest({ rootDir: tmp, manifestPath });

    assert.equal(manifest.length, 3);
    assert.deepEqual(manifest, [
      {
        id: 'pixel-forge',
        title: 'Pixel Forge',
        description: 'Sprite sketchpad.',
        category: 'Self-Hosted',
        url: './apps/pixel-forge/',
        source: 'local',
      },
      {
        id: 'star-drift',
        title: 'Star Drift',
        description: 'Zero-G racer.',
        category: 'Arcade & Physics',
        url: './apps/star-drift/',
        source: 'local',
      },
      {
        id: 'tiny-pong',
        title: 'Tiny Pong',
        description: '',
        category: 'Self-Hosted',
        url: './apps/tiny-pong/',
        source: 'local',
      },
    ]);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('buildAndCopyLocalApps copies static apps and builds packaged apps with lockfile/vite base', () => {
  const tmp = makeTempDir();
  try {
    const appsDir = path.join(tmp, 'apps');
    const distAppsDir = path.join(tmp, 'dist', 'apps');

    // Static app (no package.json)
    const staticDir = path.join(appsDir, 'plain-html');
    fs.mkdirSync(staticDir, { recursive: true });
    fs.writeFileSync(path.join(staticDir, 'index.html'), '<p>Static</p>', 'utf8');
    fs.mkdirSync(path.join(staticDir, '.git'), { recursive: true });
    fs.writeFileSync(path.join(staticDir, '.git', 'HEAD'), 'ref: refs/heads/main', 'utf8');

    // Packaged Vite app with lockfile
    const viteDir = path.join(appsDir, 'vite-game');
    fs.mkdirSync(viteDir, { recursive: true });
    fs.writeFileSync(
      path.join(viteDir, 'package.json'),
      JSON.stringify({ name: 'vite-game', scripts: { build: 'vite build' } }),
      'utf8'
    );
    fs.writeFileSync(path.join(viteDir, 'package-lock.json'), '{}', 'utf8');

    // Packaged app without lockfile
    const noLockDir = path.join(appsDir, 'tool-app');
    fs.mkdirSync(noLockDir, { recursive: true });
    fs.writeFileSync(
      path.join(noLockDir, 'package.json'),
      JSON.stringify({ name: 'tool-app', scripts: { build: 'vite build' } }),
      'utf8'
    );

    const calls: Array<{ cmd: string; args: string[]; cwd: string }> = [];
    const fakeRunner = (cmd: string, args: string[], cwd: string) => {
      calls.push({ cmd, args, cwd: path.basename(cwd) });
      if (args.includes('build')) {
        const outDir = path.join(cwd, 'dist');
        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(path.join(outDir, 'index.html'), `<h1>${path.basename(cwd)}</h1>`, 'utf8');
      }
    };

    const copied = buildAndCopyLocalApps({
      rootDir: tmp,
      appsDir,
      distAppsDir,
      runner: fakeRunner,
    });

    assert.deepEqual(copied, ['plain-html', 'tool-app', 'vite-game']);

    // Verify static copy excluded .git
    assert.equal(fs.existsSync(path.join(distAppsDir, 'plain-html', 'index.html')), true);
    assert.equal(fs.existsSync(path.join(distAppsDir, 'plain-html', '.git')), false);

    // Verify built outputs copied
    assert.equal(
      fs.readFileSync(path.join(distAppsDir, 'vite-game', 'index.html'), 'utf8'),
      '<h1>vite-game</h1>'
    );
    assert.equal(
      fs.readFileSync(path.join(distAppsDir, 'tool-app', 'index.html'), 'utf8'),
      '<h1>tool-app</h1>'
    );

    // Verify npm ci vs npm install and --base=./
    assert.deepEqual(calls, [
      { cmd: 'npm', args: ['install'], cwd: 'tool-app' },
      { cmd: 'npm', args: ['run', 'build', '--', '--base=./'], cwd: 'tool-app' },
      { cmd: 'npm', args: ['ci'], cwd: 'vite-game' },
      { cmd: 'npm', args: ['run', 'build', '--', '--base=./'], cwd: 'vite-game' },
    ]);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
