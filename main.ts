// Horizon Drift — The Eight Bells of Aurel
// make.fun competition entrypoint.
//
// Node standard library only. Resolves every path from import.meta.url
// (never process.cwd()). Copies game/ and screenshots/ from beside this file
// into process.env.MAKEFUN_OUTPUT_DIR ?? '/output', clearing only the
// CONTENTS of the output directory if it exists (never deleting the dir
// itself), then writes dossier.json via buildDossier imported from the kit
// library vendor/makefun-game.ts. Clean exit 0.

import { buildDossier } from './vendor/makefun-game.ts';
import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';

const ENTRY_DIR = resolve(fileUrlDir(import.meta.url));
const GAME_DIR = join(ENTRY_DIR, 'game');
const SCREENSHOTS_DIR = join(ENTRY_DIR, 'screenshots');
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fileUrlDir(url) {
  // import.meta.url is a file:// URL; resolve '.' against it to get the dir URL.
  const dirUrl = new URL('.', url);
  // Strip the file:// prefix (and leading slash on posix) to get a path.
  let p = dirUrl.pathname;
  if (process.platform === 'win32' && p.startsWith('/')) p = p.slice(1);
  return decodeURIComponent(p);
}

// Remove every entry inside `dir`, but never `dir` itself.
function clearContents(dir) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    // Output directory does not exist yet: nothing to clear.
    return;
  }
  for (const name of entries) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory() && !st.isSymbolicLink()) {
      clearContents(full);
      try { rmdirSync(full); } catch { /* best effort */ }
    } else {
      try { unlinkSync(full); } catch { /* best effort */ }
    }
  }
}

// Node 24 ships rmSync; keep a tiny fallback for safety.
function rmdirSync(dir) {
  if (typeof rmSync === 'function') { rmSync(dir, { recursive: true, force: true }); return; }
  try { require('node:fs').rmSync(dir, { recursive: true, force: true }); } catch {}
}

// Copy a file or directory tree from `from` into `toDir` (basename preserved).
function copyInto(from, toDir) {
  const st = statSync(from);
  const name = join(from).split(/[\\/]/).pop();
  const dest = join(toDir, name);
  if (st.isDirectory() && !st.isSymbolicLink()) {
    mkdirSync(dest, { recursive: true });
    for (const child of readdirSync(from)) {
      copyInto(join(from, child), dest);
    }
    return;
  }
  mkdirSync(toDir, { recursive: true });
  copyFileSync(from, dest);
}

function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  clearContents(OUTPUT_DIR);

  copyInto(GAME_DIR, OUTPUT_DIR);
  copyInto(SCREENSHOTS_DIR, OUTPUT_DIR);

  const dossier = buildDossier(OUTPUT_DIR, CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
}

main();
