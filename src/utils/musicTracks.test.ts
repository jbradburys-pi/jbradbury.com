import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MUSIC_DEFAULT_VOLUME,
  MUSIC_DEFAULT_VOLUME_PERCENT,
  MUSIC_MAX_VOLUME,
  buildTracksFromGlob,
  getTrackIdFromPath,
  getTrackLabelFromPath,
  musicPercentToGain,
  readStoredMusicEnabled,
  resolveSelectedTrackId,
} from './musicTracks';

test('getTrackIdFromPath and getTrackLabelFromPath strip paths and .mp3 extension cleanly', () => {
  assert.equal(getTrackIdFromPath('../audio/tracks/Cyber Runner.mp3'), 'Cyber Runner.mp3');
  assert.equal(getTrackLabelFromPath('../audio/tracks/Cyber Runner.mp3'), 'Cyber Runner');
  assert.equal(getTrackLabelFromPath('./tracks/Galactic Vanguard.MP3'), 'Galactic Vanguard');
  assert.equal(getTrackLabelFromPath('Plain Track.mp3'), 'Plain Track');
});

test('buildTracksFromGlob sorts tracks alphabetically and ignores non-string entries', () => {
  const tracks = buildTracksFromGlob({
    '../audio/tracks/Galactic Vanguard.mp3': '/assets/galactic.mp3',
    '../audio/tracks/Cyber Runner.mp3': '/assets/cyber.mp3',
    '../audio/tracks/bad.mp3': null,
    '../audio/tracks/empty.mp3': '',
  });
  assert.equal(tracks.length, 2);
  assert.equal(tracks[0].label, 'Cyber Runner');
  assert.equal(tracks[1].label, 'Galactic Vanguard');
  assert.equal(tracks[0].url, '/assets/cyber.mp3');
});

test('buildTracksFromGlob handles empty folders gracefully', () => {
  assert.deepEqual(buildTracksFromGlob({}), []);
});

test('readStoredMusicEnabled strictly defaults to OFF', () => {
  assert.equal(readStoredMusicEnabled(null), false);
  assert.equal(readStoredMusicEnabled(undefined), false);
  assert.equal(readStoredMusicEnabled(''), false);
  assert.equal(readStoredMusicEnabled('off'), false);
  assert.equal(readStoredMusicEnabled('on'), true);
});

test('resolveSelectedTrackId keeps valid saved track and falls back cleanly otherwise', () => {
  const tracks = buildTracksFromGlob({
    '../audio/tracks/Galactic Vanguard.mp3': '/assets/galactic.mp3',
    '../audio/tracks/Cyber Runner.mp3': '/assets/cyber.mp3',
  });
  assert.equal(resolveSelectedTrackId('Galactic Vanguard.mp3', tracks), 'Galactic Vanguard.mp3');
  assert.equal(resolveSelectedTrackId('Deleted Track.mp3', tracks), 'Cyber Runner.mp3');
  assert.equal(resolveSelectedTrackId(null, tracks), 'Cyber Runner.mp3');
  assert.equal(resolveSelectedTrackId('Cyber Runner.mp3', []), '');
  assert.ok(MUSIC_DEFAULT_VOLUME > 0 && MUSIC_DEFAULT_VOLUME <= 0.35);
});

test('musicPercentToGain maps 0%, default 50%, and 100% cleanly', () => {
  assert.equal(musicPercentToGain(0), 0);
  assert.equal(musicPercentToGain(MUSIC_DEFAULT_VOLUME_PERCENT), MUSIC_DEFAULT_VOLUME);
  assert.equal(musicPercentToGain(100), MUSIC_MAX_VOLUME);
  assert.ok(musicPercentToGain(25) > 0 && musicPercentToGain(25) < MUSIC_DEFAULT_VOLUME);
});
