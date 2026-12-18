#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  let input = '';
  let outDir = '';
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--input' && argv[i + 1]) {
      input = argv[i + 1];
      i += 1;
    } else if (arg === '--out-dir' && argv[i + 1]) {
      outDir = argv[i + 1];
      i += 1;
    }
  }
  if (!input || !outDir) {
    console.error('Usage: update-clone-metrics.mjs --input <path|-> --out-dir <dir>');
    process.exit(1);
  }
  return { input, outDir: path.resolve(outDir) };
}

function readJsonInput(input) {
  const raw = input === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(input, 'utf8');
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.clones)) {
    throw new Error('Invalid GitHub /traffic/clones JSON payload: missing clones array.');
  }
  return parsed;
}

function toDayKey(timestamp) {
  if (typeof timestamp !== 'string' || timestamp.length < 10) {
    throw new Error(`Invalid clone entry timestamp: ${String(timestamp)}`);
  }
  return timestamp.slice(0, 10);
}

function main() {
  const { input, outDir } = parseArgs(process.argv.slice(2));
  const payload = readJsonInput(input);

  fs.mkdirSync(outDir, { recursive: true });
  const historyPath = path.join(outDir, 'clones-history.json');
  const badgePath = path.join(outDir, 'clones-badge.json');

  let existing = null;
  if (fs.existsSync(historyPath)) {
    existing = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
  }

  const daysMap = new Map();
  if (existing?.days && typeof existing.days === 'object') {
    for (const [day, entry] of Object.entries(existing.days)) {
      daysMap.set(day, {
        count: Number(entry?.count ?? 0),
        uniques: Number(entry?.uniques ?? 0),
      });
    }
  }

  let latestIncomingDay = '';
  for (const item of payload.clones) {
    const day = toDayKey(item.timestamp);
    if (day > latestIncomingDay) latestIncomingDay = day;
    const prev = daysMap.get(day) ?? { count: 0, uniques: 0 };
    daysMap.set(day, {
      count: Math.max(prev.count, Number(item.count ?? 0)),
      uniques: Math.max(prev.uniques, Number(item.uniques ?? 0)),
    });
  }

  const sortedDays = {};
  const sortedKeys = [...daysMap.keys()].sort();
  let sumAllCounts = 0;
  for (const day of sortedKeys) {
    const val = daysMap.get(day);
    sortedDays[day] = val;
    sumAllCounts += val.count;
  }

  const windowCount = Number(payload.count ?? 0);
  const windowUniques = Number(payload.uniques ?? 0);

  const seedDate =
    existing?.seedDate || latestIncomingDay || new Date().toISOString().slice(0, 10);
  const seedWindowUniques =
    typeof existing?.seedWindowUniques === 'number' ? existing.seedWindowUniques : windowUniques;
  const seedWindowCount =
    typeof existing?.seedWindowCount === 'number' ? existing.seedWindowCount : windowCount;

  let postSeedUniques = 0;
  for (const day of sortedKeys) {
    if (day > seedDate) {
      postSeedUniques += sortedDays[day].uniques;
    }
  }

  const totalUniqueClones = seedWindowUniques + postSeedUniques;
  const totalClones = Math.max(seedWindowCount, sumAllCounts);

  const history = {
    seedDate,
    seedWindowUniques,
    seedWindowCount,
    totalUniqueClones,
    totalClones,
    last14Days: {
      count: windowCount,
      uniques: windowUniques,
    },
    updatedAt: new Date().toISOString(),
    days: sortedDays,
  };

  const badge = {
    schemaVersion: 1,
    label: 'unique clones',
    message: new Intl.NumberFormat('en-US').format(totalUniqueClones),
    color: '3DE0B5',
    labelColor: '141833',
  };

  fs.writeFileSync(historyPath, `${JSON.stringify(history, null, 2)}\n`, 'utf8');
  fs.writeFileSync(badgePath, `${JSON.stringify(badge, null, 2)}\n`, 'utf8');

  console.log(
    `Updated clone metrics: ${badge.message} unique clones (${totalClones} total clones across ${sortedKeys.length} days)`
  );
}

main();
