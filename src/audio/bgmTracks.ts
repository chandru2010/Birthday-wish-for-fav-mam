export type BgmTrackId =
  | 'opening'
  | 'card'
  | 'terminal'
  | 'games'
  | 'story'
  | 'note'
  | 'celebration';

export interface TrackAsset {
  id: BgmTrackId;
  label: string;
  url: string | null;
}

const BASE_URL = import.meta.env.BASE_URL || '/';
const NORMALIZED_BASE = BASE_URL.endsWith('/') ? BASE_URL : `${BASE_URL}/`;

export const CELEBRATION_BGM_URL = `${NORMALIZED_BASE}assets/aistudio/atlasaudio-birthday-606219_7e84555e.mp3`;

// Keep earlier sections silent so no procedural/alarm-like background music plays;
// use the attached ~90s birthday audio file directly for the final celebration.
export const BGM_TRACKS: Record<BgmTrackId, TrackAsset> = {
  opening: {
    id: 'opening',
    label: 'Silent',
    url: null
  },
  card: {
    id: 'card',
    label: 'Silent',
    url: null
  },
  terminal: {
    id: 'terminal',
    label: 'Silent',
    url: null
  },
  games: {
    id: 'games',
    label: 'Silent',
    url: null
  },
  story: {
    id: 'story',
    label: 'Silent',
    url: null
  },
  note: {
    id: 'note',
    label: 'Silent',
    url: null
  },
  celebration: {
    id: 'celebration',
    label: 'Birthday Celebration Theme',
    url: CELEBRATION_BGM_URL
  }
};
