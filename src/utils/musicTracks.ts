export const MUSIC_ENABLED_STORAGE_KEY = 'jbradbury_mp3_music_enabled_v1';
export const MUSIC_TRACK_STORAGE_KEY = 'jbradbury_mp3_music_track_v1';
export const MUSIC_DEFAULT_VOLUME = 0.24;

export interface MusicTrack {
  id: string;
  label: string;
  url: string;
}

export function getTrackIdFromPath(path: string): string {
  const normalized = path.replace(/\\/g, '/');
  const slashIndex = normalized.lastIndexOf('/');
  return slashIndex >= 0 ? normalized.slice(slashIndex + 1) : normalized;
}

export function getTrackLabelFromPath(path: string): string {
  const filename = getTrackIdFromPath(path);
  const withoutExt = filename.replace(/\.mp3$/i, '').trim();
  return withoutExt || filename;
}

export function buildTracksFromGlob(globMap: Record<string, unknown>): MusicTrack[] {
  const tracks: MusicTrack[] = [];
  for (const [path, url] of Object.entries(globMap)) {
    if (typeof url !== 'string' || !url.trim()) continue;
    const id = getTrackIdFromPath(path);
    const label = getTrackLabelFromPath(path);
    if (!id || !label) continue;
    tracks.push({ id, label, url });
  }
  return tracks.sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }));
}

export function readStoredMusicEnabled(stored: string | null | undefined): boolean {
  return stored === 'on';
}

export function resolveSelectedTrackId(
  storedId: string | null | undefined,
  tracks: MusicTrack[]
): string {
  if (tracks.length === 0) return '';
  if (storedId && tracks.some((track) => track.id === storedId)) {
    return storedId;
  }
  return tracks[0].id;
}
