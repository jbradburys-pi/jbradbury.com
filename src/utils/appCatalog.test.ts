import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPortfolioApp,
  filterApps,
  formatAppsJsFile,
  getInitials,
  getLinkHost,
  getLinkLabel,
  isValidAppUrl,
  normalizeApps,
  validateAppInput,
} from './appCatalog';
import type { PortfolioApp } from '../types';

const fixtures: PortfolioApp[] = [
  {
    name: 'Sample One',
    description: 'Simple utility for quick notes.',
    link: 'https://github.com/jbradburys-pi/sample-one',
  },
  {
    name: 'Sample Two',
    description: 'Interactive web helper built in Google AI Studio.',
    link: 'https://aistudio.google.com/apps/example',
  },
];

test('isValidAppUrl accepts http(s) and relative paths and rejects unsafe schemes', () => {
  assert.equal(isValidAppUrl('https://github.com/jbradburys-pi'), true);
  assert.equal(isValidAppUrl('./images/preview.png'), true);
  assert.equal(isValidAppUrl('javascript:alert(1)'), false);
  assert.equal(isValidAppUrl('not a url'), false);
  assert.equal(isValidAppUrl(''), false);
});

test('filterApps matches name, description, and link case-insensitively', () => {
  assert.equal(filterApps(fixtures, '').length, 2);
  assert.equal(filterApps(fixtures, 'notes').length, 1);
  assert.equal(filterApps(fixtures, 'aistudio')[0].name, 'Sample Two');
  assert.equal(filterApps(fixtures, 'missing').length, 0);
});

test('validateAppInput enforces required fields and URL validation', () => {
  const invalid = validateAppInput({
    name: '',
    description: '',
    link: 'javascript:void(0)',
    imageUrl: 'bad url',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.description);
  assert.ok(invalid.errors.link);
  assert.ok(invalid.errors.imageUrl);

  const valid = validateAppInput({
    name: 'Sample Three',
    description: 'Does one clear job.',
    link: 'https://github.com/jbradburys-pi/sample-three',
    imageUrl: '',
  });
  assert.equal(valid.valid, true);
  const built = buildPortfolioApp({
    name: ' Sample Three ',
    description: ' Does one clear job. ',
    link: ' https://github.com/jbradburys-pi/sample-three ',
    imageUrl: '',
  });
  assert.deepEqual(built, {
    name: 'Sample Three',
    description: 'Does one clear job.',
    link: 'https://github.com/jbradburys-pi/sample-three',
  });
});

test('normalizeApps filters invalid entries safely', () => {
  const normalized = normalizeApps([
    fixtures[0],
    { name: 'Broken', description: 'Bad URL', link: 'javascript:alert(1)' },
    null,
  ]);
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].name, 'Sample One');
});

test('formatAppsJsFile exports a valid ES module snippet', () => {
  const output = formatAppsJsFile(fixtures);
  assert.ok(output.includes('export const apps = ['));
  assert.ok(output.includes('"https://github.com/jbradburys-pi/sample-one"'));
});

test('link helpers and initials return clean display strings', () => {
  assert.equal(getLinkLabel('https://github.com/jbradburys-pi/repo'), 'View on GitHub');
  assert.equal(getLinkLabel('https://aistudio.google.com/apps/demo'), 'Open App');
  assert.equal(getLinkHost('https://www.github.com/jbradburys-pi'), 'github.com');
  assert.equal(getInitials('Sample App'), 'SA');
  assert.equal(getInitials('Timer'), 'TI');
});
