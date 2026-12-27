// Wunderkammer's dataset, at the commit pinned in source.json: the works (data/artworks-long.json,
// with Wunderkammer's curated corrections, data/overrides.tsv, already applied by its builder),
// their raw records (data/raw/) and their images (data/img/). The commit is fetched once into
// .cache/wunderkammer-<commit>/ with git (a shallow fetch of data/ only). WUNDERKAMMER=<folder>
// uses a local checkout instead (development); the build then notes which commit it was.
//   node tools/source.mjs          prints the folder, fetching it first if needed
import { readFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const root = new URL('../', import.meta.url).pathname;
export const PIN = JSON.parse(readFileSync(join(root, 'source.json'), 'utf8'));

const git = (cwd, ...args) => execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();

/** The folder holding Wunderkammer's data/ at the pinned commit (or the local override), and which commit it is. */
export function sourceDir() {
  const local = process.env.WUNDERKAMMER;
  if (local) {
    let commit = 'unknown';
    try { commit = git(local, 'rev-parse', 'HEAD'); } catch { /* not a git checkout */ }
    if (commit !== PIN.commit) console.warn(`note: WUNDERKAMMER=${local} is at ${commit.slice(0, 12)}, source.json pins ${PIN.commit.slice(0, 12)}`);
    return { dir: local, commit, local: true };
  }
  const dir = join(root, '.cache', `wunderkammer-${PIN.commit.slice(0, 12)}`);
  if (!existsSync(join(dir, 'data', 'artworks-long.json'))) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    git(dir, 'init', '-q');
    git(dir, 'remote', 'add', 'origin', PIN.repo);
    git(dir, 'config', 'core.sparseCheckout', 'true');
    execFileSync('sh', ['-c', 'echo "data/artworks-long.json\ndata/raw/\ndata/img/" > .git/info/sparse-checkout'], { cwd: dir });
    git(dir, 'fetch', '-q', '--depth', '1', 'origin', PIN.commit);
    git(dir, 'checkout', '-q', 'FETCH_HEAD');
  }
  return { dir, commit: PIN.commit, local: false };
}

/** The works and a reader of their raw records. */
export function loadSource(dir) {
  const doc = JSON.parse(readFileSync(join(dir, 'data', 'artworks-long.json'), 'utf8'));
  const raw = (id) => {
    const f = join(dir, 'data', 'raw', `${id}.json`);
    return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
  };
  return { doc, raw };
}

if (import.meta.url === `file://${process.argv[1]}`) console.log(sourceDir().dir);
