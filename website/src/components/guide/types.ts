import {
  GUIDE_CATEGORIES as RAW_CATEGORIES,
  GUIDE_CHAPTERS as RAW_CHAPTERS,
  KEYBOARD_SHORTCUTS as RAW_SHORTCUTS,
} from '../../guide-data.mjs';

export type GuideCategoryId =
  | 'all'
  | 'core'
  | 'monitors'
  | 'agents'
  | 'extras'
  | 'automation';

export type GuideBadgeTone = 'mint' | 'sky' | 'violet' | 'red';

export interface GuideCategory {
  id: GuideCategoryId;
  label: string;
}

export interface GuideShot {
  src: string;
  title: string;
  tag: string;
  alt: string;
}

export interface GuideStep {
  title: string;
  detail: string;
  codeLabel?: string;
  code?: string;
}

export interface GuideOption {
  name: string;
  path: string;
  detail: string;
}

export interface GuideChapter {
  id: string;
  cat: Exclude<GuideCategoryId, 'all'>;
  kicker: string;
  badge: string;
  badgeTone: GuideBadgeTone;
  title: string;
  summary: string;
  settingsPath: string;
  shortcut?: string;
  shots: GuideShot[];
  steps: GuideStep[];
  options: GuideOption[];
  tip?: string;
  keywords: string;
}

export interface KeyboardShortcut {
  keys: string;
  where: string;
  does: string;
}

export const GUIDE_CATEGORIES = RAW_CATEGORIES as GuideCategory[];
export const GUIDE_CHAPTERS = RAW_CHAPTERS as GuideChapter[];
export const KEYBOARD_SHORTCUTS = RAW_SHORTCUTS as KeyboardShortcut[];
