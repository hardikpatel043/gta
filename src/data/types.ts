// One entry = one thing a player can do or find. The map, checklist,
// mission tree and dashboard all read from the same list of entries.

export type Category =
  | 'story'
  | 'side'
  | 'activity'
  | 'collectible'
  | 'secret'
  | 'weapon'
  | 'garage'
  | 'safehouse'
  | 'fence'
  | 'animal'
  | 'shop'
  | 'transit'
  | 'heist'
  | 'trophy';

export type Region =
  | 'mount-kalaga'
  | 'port-gellhorn'
  | 'ambrosia'
  | 'vice-city'
  | 'grassrivers'
  | 'leonida-keys';

export type Character = 'jason' | 'lucia' | 'both';

export type TrophyTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export interface Entry {
  /** Unique slug, ASCII letters, digits and hyphens only. */
  id: string;
  name: string;
  /** Other names sources use for the same thing (searchable). */
  aka?: string[];
  category: Category;
  /** Story chapter this belongs to. 0 = spoiler-free, shown to everyone. */
  chapter: number;
  /** Story mission number (story entries only). */
  missionNo?: number;
  region?: Region;
  /** Short, human description of where it is. */
  place?: string;
  /** Map spot id (see places.json). Entries sharing a spot share one pin. */
  spot?: string;
  /** Who plays it. Only set when known. */
  character?: Character;
  /** True when only that character can do it. */
  exclusive?: boolean;
  /** An in-game 100% Completion requirement, e.g. need 15 of 18. */
  goal?: { need: number; of?: number; unit?: '$' };
  /** Purchase price, e.g. "$4,000" (garages, property). */
  price?: string;
  /** Can be lost for good. */
  missable?: boolean;
  /** Entry id after which this is no longer available. */
  lostAfter?: string;
  /** Starting this locks you out of earlier content. */
  pointOfNoReturn?: boolean;
  /** One or two lines, in our own words. */
  tip?: string;
  reward?: string;
  /** Trophy entry id this counts towards. */
  trophy?: string;
  tier?: TrophyTier;
  /** Entry ids that must be done first. */
  requires?: string[];
  /** Where the facts were checked. Internal only, never shown. */
  sources: string[];
}

/** A pin position in pixels on the official map image (1467 x 2048, origin top-left). */
export interface Place {
  id: string;
  name: string;
  region: Region;
  x: number;
  y: number;
  /** True when the spot is an estimate (the official map doesn't label it). */
  approx?: boolean;
}

/** A YouTube video shown on the Watch tab. Played from YouTube, never copied. */
export interface Video {
  /** YouTube video id (11 characters). */
  id: string;
  creator: string;
  channelId: string;
  title: string;
  lang: string;
  kind: 'stream' | 'series' | 'video' | 'full';
  /** View count when the list was made (see VIDEOS_AS_OF). */
  views: number;
  seconds: number;
  /** Position in the top 10, by views. */
  rank?: number;
}

/** A big decision in a mission and what each option leads to (Choices & endings guide). */
export interface Choice {
  id: string;
  /** Entry id of the mission where the choice happens. */
  mission: string;
  title: string;
  options: { label: string; result: string }[];
  sources: string[];
}

export interface ChoicesData {
  choices: Choice[];
  endings: { mission: string; points: string[]; sources: string[] };
}

/** One item in a guide. Items with `unlock` stay hidden until that entry is unlocked. */
export interface GuideItem {
  text?: string;
  title?: string;
  tag?: string;
  q?: string;
  a?: string;
  /** Entry id that has to be unlocked before this shows. */
  unlock?: string;
  /** Entry id, a #hash link inside the app, or an https link. */
  link?: string;
  /** Cheat code as D-pad letters: U, D, L, R. */
  code?: string;
  /** What it takes to unlock a cheat. */
  need?: string;
  /** News date, YYYY-MM-DD. */
  date?: string;
}

export interface GuideData {
  id: string;
  title: string;
  blurb: string;
  sections: { heading: string; kind: 'list' | 'steps' | 'cards' | 'qa' | 'codes' | 'people' | 'timeline'; items: GuideItem[] }[];
  sources: string[];
}
