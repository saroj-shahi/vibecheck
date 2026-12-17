import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderHomePage, renderChangelogPage, renderGuidePage } from '../src/templates.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const websiteDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(websiteDir, '..');
const distDir = path.join(websiteDir, 'dist');
const assetsDir = path.join(distDir, 'assets');

function decodeHtmlEntities(str) {
  return String(str ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripTagsAndMarkdown(str) {
  return decodeHtmlEntities(
    String(str ?? '')
      .replace(/<[^>]+>/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/_([^_]+)_/g, '$1')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

function readInfoPlist() {
  const plistPath = path.join(repoRoot, 'Resources', 'Info.plist');
  if (!fs.existsSync(plistPath)) {
    throw new Error(
      `Missing ${plistPath}. If deploying on Vercel with Root Directory "website", ensure "Include files outside the root directory" is enabled.`
    );
  }
  const xml = fs.readFileSync(plistPath, 'utf8');
  const getKey = (key, fallback) => {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = new RegExp(`<key>${escaped}</key>\\s*<string>([^<]*)</string>`).exec(xml);
    return match ? match[1].trim() : fallback;
  };
  return {
    version: getKey('CFBundleShortVersionString', '1.0.0'),
    buildNumber: getKey('CFBundleVersion', '1'),
    minMacOS: getKey('LSMinimumSystemVersion', '14.0').replace(/\.0$/, ''),
    repo: getKey('VCUpdateRepository', 'saroj-shahi/vibecheck'),
    generatedAt: new Date().toISOString(),
  };
}

function parseFeatureGroups(readme) {
  const sectionMatch = /## All features at a glance[\s\S]*?<table>([\s\S]*?)<\/table>/i.exec(readme);
  if (!sectionMatch) return [];
  const tableBody = sectionMatch[1];
  const tdMatches = [...tableBody.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)];
  const groups = [];

  for (const [, cellHtml] of tdMatches) {
    const titleMatch = /<strong>([\s\S]*?)<\/strong>/i.exec(cellHtml);
    if (!titleMatch) continue;
    const title = stripTagsAndMarkdown(titleMatch[1]).replace(/^\d+\.\s*/, '');
    const items = [];
    for (const [, liHtml] of cellHtml.matchAll(/<li>([\s\S]*?)<\/li>/gi)) {
      const leadMatch = /^\s*<strong>([\s\S]*?)<\/strong>([\s\S]*)$/i.exec(liHtml);
      if (leadMatch) {
        items.push({
          lead: stripTagsAndMarkdown(leadMatch[1]),
          detail: stripTagsAndMarkdown(leadMatch[2]),
        });
      } else {
        items.push({ lead: stripTagsAndMarkdown(liHtml), detail: '' });
      }
    }
    if (title && items.length) groups.push({ title, items });
  }
  return groups;
}

const MODULE_META = {
  cpu: { id: 'cpu', shortTag: 'Cores & Replay', accent: '#36B6F2', image: '/assets/cpu.png', alt: 'VibeCheck CPU module with P/E core bars and Vibe Replay timeline' },
  gpu: { id: 'gpu', shortTag: 'Apple Silicon', accent: '#3DE0B5', image: '/assets/gpu.png', alt: 'VibeCheck GPU module with utilization and wattage' },
  memory: { id: 'memory', shortTag: 'Pressure & Swap', accent: '#36B6F2', image: '/assets/memory.png', alt: 'VibeCheck Memory module with pressure breakdown and hourly growth' },
  network: { id: 'network', shortTag: 'Ports & Dev Stop', accent: '#3DE0B5', image: '/assets/network.png', alt: 'VibeCheck Network module with per-app traffic and listening ports' },
  disk: { id: 'disk', shortTag: 'I/O & Volumes', accent: '#AEB4D6', image: '/assets/deck.png', alt: 'VibeCheck Deck overview including Disk monitoring' },
  sensors: { id: 'sensors', shortTag: 'Temps & Watts', accent: '#FFC542', image: '/assets/sensors.png', alt: 'VibeCheck Sensors module showing SoC, SSD, battery temperatures and fan RPM' },
  battery: { id: 'battery', shortTag: '90-Day Health', accent: '#3DE0B5', image: '/assets/battery.png', alt: 'VibeCheck Battery module with charge history and energy leaderboard' },
  agents: { id: 'agents', shortTag: '5 Local CLIs', accent: '#8B6CFF', image: '/assets/agents.png', alt: 'VibeCheck Agents module with token pace and limit run-out forecasts' },
  weather: { id: 'weather', shortTag: 'Open-Meteo', accent: '#36B6F2', image: '/assets/deck.png', alt: 'VibeCheck Weather tile in the Deck' },
  'date-time': { id: 'date-time', shortTag: 'AD + Nepali BS', accent: '#8B6CFF', image: '/assets/nepali-calendar.png', alt: 'VibeCheck Date & Time unified AD and Nepali BS calendar' },
  'to-do': { id: 'to-do', shortTag: 'Reminders Sync', accent: '#FFC542', image: '/assets/deck.png', alt: 'VibeCheck To-do synced with Apple Reminders' },
};

function parseModules(readme) {
  const tableMatch = /\| Module \| Menu bar \| Detail view \|[\r\n]+\|---\|---\|---\|([\s\S]*?)(?:\n\n|\r\n\r\n)/i.exec(readme);
  if (!tableMatch) return [];
  const rows = tableMatch[1].trim().split(/\r?\n/);
  const modules = [];

  for (const row of rows) {
    const parts = row.split('|').map((s) => s.trim()).filter(Boolean);
    if (parts.length < 3) continue;
    const name = stripTagsAndMarkdown(parts[0]);
    const key = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const meta = MODULE_META[key] ?? {
      id: key,
      shortTag: 'Module',
      accent: '#36B6F2',
      image: '/assets/deck.png',
      alt: `VibeCheck ${name} module`,
    };
    modules.push({
      ...meta,
      name,
      menuBar: stripTagsAndMarkdown(parts[1]),
      detail: stripTagsAndMarkdown(parts[2]),
    });
  }
  return modules;
}

function parseFaqs(readme) {
  const faqMatch = /## FAQ([\s\S]*?)## Privacy/i.exec(readme);
  if (!faqMatch) return [];
  const blocks = [...faqMatch[1].matchAll(/<details>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/gi)];
  return blocks.map(([, q, a]) => ({
    question: stripTagsAndMarkdown(q),
    answer: decodeHtmlEntities(a).trim(),
  }));
}

function copyAssets() {
  fs.mkdirSync(assetsDir, { recursive: true });
  const assetList = [
    ['branding/png/icon-512.png', 'icon-512.png'],
    ['branding/png/icon-128.png', 'icon-128.png'],
    ['branding/png/social-card.png', 'social-card.png'],
    ['branding/svg/mark-on-dark.svg', 'mark-on-dark.svg'],
    ['docs/screenshots/deck.png', 'deck.png'],
    ['docs/screenshots/cpu.png', 'cpu.png'],
    ['docs/screenshots/agents.png', 'agents.png'],
    ['docs/screenshots/memory.png', 'memory.png'],
    ['docs/screenshots/battery.png', 'battery.png'],
    ['docs/screenshots/gpu.png', 'gpu.png'],
    ['docs/screenshots/network.png', 'network.png'],
    ['docs/screenshots/sensors.png', 'sensors.png'],
    ['docs/screenshots/palette.png', 'palette.png'],
    ['docs/screenshots/nepali-calendar.png', 'nepali-calendar.png'],
    ['docs/screenshots/nepali-calendar-converter.png', 'nepali-calendar-converter.png'],
    ['docs/screenshots/settings-alerts.png', 'settings-alerts.png'],
    ['docs/screenshots/settings-keepawake.png', 'settings-keepawake.png'],
    ['docs/screenshots/settings-general.png', 'settings-general.png'],
    ['docs/screenshots/settings-menubar.png', 'settings-menubar.png'],
    ['docs/screenshots/menubar.png', 'menubar.png'],
    ['docs/screenshots/showcase-agents.png', 'showcase-agents.png'],
    ['docs/screenshots/demo.mp4', 'demo.mp4'],
  ];

  let copied = 0;
  for (const [relSrc, destName] of assetList) {
    const src = path.join(repoRoot, relSrc);
    const dst = path.join(assetsDir, destName);
    if (!fs.existsSync(src)) {
      console.warn(`[build] Warning: asset not found: ${relSrc}`);
      continue;
    }
    fs.copyFileSync(src, dst);
    copied += 1;
  }
  return copied;
}

async function fetchGitHubData(repo) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'VibeCheck-Website-Builder',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const fetchJson = async (url) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(url, { headers, signal: controller.signal });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  const [repoData, releasesData] = await Promise.all([
    fetchJson(`https://api.github.com/repos/${repo}`),
    fetchJson(`https://api.github.com/repos/${repo}/releases?per_page=30`),
  ]);

  const starsCount = typeof repoData?.stargazers_count === 'number' ? repoData.stargazers_count : null;
  const releases = Array.isArray(releasesData)
    ? releasesData
        .filter((r) => r && !r.draft)
        .map((r) => {
          const zipAsset = Array.isArray(r.assets)
            ? r.assets.find((a) => a && typeof a.name === 'string' && a.name.endsWith('.zip'))
            : null;
          return {
            tagName: r.tag_name ?? '',
            name: r.name || r.tag_name || '',
            publishedAt: r.published_at ?? '',
            body: r.body ?? '',
            htmlUrl: r.html_url ?? '',
            zipUrl: zipAsset?.browser_download_url ?? '',
          };
        })
    : [];

  return { starsCount, releases };
}

async function main() {
  const meta = readInfoPlist();
  const readmePath = path.join(repoRoot, 'README.md');
  const readme = fs.existsSync(readmePath) ? fs.readFileSync(readmePath, 'utf8') : '';

  const featureGroups = parseFeatureGroups(readme);
  const modules = parseModules(readme);
  const faqs = parseFaqs(readme);

  fs.mkdirSync(distDir, { recursive: true });
  const copiedAssets = copyAssets();

  const { starsCount, releases } = await fetchGitHubData(meta.repo);

  const homeHtml = renderHomePage({
    meta,
    starsCount,
    releases,
    featureGroups,
    modules,
    faqs,
  });
  const changelogHtml = renderChangelogPage({
    meta,
    starsCount,
    releases,
  });
  const guideHtml = renderGuidePage({
    meta,
    starsCount,
    modules,
  });

  fs.writeFileSync(path.join(distDir, 'index.html'), homeHtml, 'utf8');
  fs.mkdirSync(path.join(distDir, 'changelog'), { recursive: true });
  fs.writeFileSync(path.join(distDir, 'changelog', 'index.html'), changelogHtml, 'utf8');
  fs.mkdirSync(path.join(distDir, 'guide'), { recursive: true });
  fs.writeFileSync(path.join(distDir, 'guide', 'index.html'), guideHtml, 'utf8');

  fs.copyFileSync(path.join(websiteDir, 'src', 'styles.css'), path.join(distDir, 'styles.css'));
  fs.copyFileSync(path.join(websiteDir, 'src', 'app.js'), path.join(distDir, 'app.js'));

  fs.writeFileSync(path.join(distDir, 'meta.json'), JSON.stringify({ ...meta, starsCount }, null, 2), 'utf8');
  fs.writeFileSync(path.join(distDir, 'releases.json'), JSON.stringify(releases, null, 2), 'utf8');

  console.log(
    `[build] Built VibeCheck website v${meta.version} (${modules.length} modules, ${featureGroups.length} feature groups, ${faqs.length} FAQs, ${copiedAssets} assets, ${releases.length} GitHub releases)`
  );
}

main().catch((err) => {
  console.error('[build] Failed:', err);
  process.exit(1);
});
