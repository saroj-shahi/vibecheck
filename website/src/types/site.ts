export type ThemeMode = 'dark' | 'light';

export interface SiteMeta {
  version: string;
  buildNumber: string;
  minMacOS: string;
  repo: string;
  generatedAt: string;
}

export interface ModuleItem {
  id: string;
  name: string;
  shortTag: string;
  accent: string;
  image: string;
  alt: string;
  menuBar: string;
  detail: string;
}

export interface FeatureItem {
  lead: string;
  detail: string;
}

export interface FeatureGroup {
  title: string;
  items: FeatureItem[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface ReleaseItem {
  tagName: string;
  name: string;
  publishedAt: string;
  body: string;
  htmlUrl: string;
  zipUrl: string;
}

export interface SiteData {
  meta: SiteMeta;
  starsCount: number | null;
  releases: ReleaseItem[];
  featureGroups: FeatureGroup[];
  modules: ModuleItem[];
  faqs: FaqItem[];
}
