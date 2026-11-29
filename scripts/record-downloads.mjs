// Records how many times each APK attached to a GitHub release has been downloaded.
// Run daily by .github/workflows/record-downloads.yml. The totals are appended to
// docs/stats/downloads.json, which the dashboard page (docs/index.html) reads.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const FILE = 'docs/stats/downloads.json';

export function buildEntry(releases, date) {
  const assets = {};
  let total = 0;
  for (const release of releases) {
    for (const asset of release.assets ?? []) {
      if (!/\.apk$/i.test(asset.name)) continue;
      assets[`${release.tag_name}/${asset.name}`] = asset.download_count;
      total += asset.download_count;
    }
  }
  return { date, total, assets };
}

// One record per day: a second run on the same day replaces that day's record.
export function addEntry(history, entry) {
  const next = history.slice();
  const i = next.findIndex((h) => h.date === entry.date);
  if (i >= 0) next[i] = entry;
  else next.push(entry);
  return next;
}

async function main() {
  const repo = process.env.GITHUB_REPOSITORY;
  if (!repo) throw new Error('GITHUB_REPOSITORY is not set');
  const headers = { Accept: 'application/vnd.github+json' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`, { headers });
  if (!res.ok) throw new Error(`GitHub API answered ${res.status}`);
  const releases = await res.json();

  const entry = buildEntry(releases, new Date().toISOString().slice(0, 10));
  const history = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : [];
  mkdirSync('docs/stats', { recursive: true });
  writeFileSync(FILE, JSON.stringify(addEntry(history, entry), null, 2) + '\n');
  console.log(`Recorded ${entry.total} total downloads for ${entry.date}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
