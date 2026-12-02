// Golden Hour Garden — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ to /output and writes
// /output/dossier.json with the vendored make.fun library, so the sealed
// scorer can read the game and the judge can read its dossier. Run it as:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output. The copy
// is a plain file copy and buildDossier is deterministic, so two runs
// write the same bytes.
import {
  cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES, buildDossier, type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, as the kit's gate states them: the dossier text is
// capped, and anything over the file counts, sizes or name rules is refused
// before the judge ever sees the game.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of listRefusals(out)) console.error(`  ${line}`);
  process.exitCode = 1;
}

// ---- refusal list: every reason buildDossier would refuse, in our words ----

/** Walk one directory tree and return its files with their byte sizes. */
function listFiles(root: string, prefix = ''): { path: string; bytes: number }[] {
  const found: { path: string; bytes: number }[] = [];
  let entries;
  try {
    entries = readdirSync(prefix === '' ? root : join(root, prefix), { withFileTypes: true });
  } catch {
    return found;
  }
  for (const entry of entries) {
    const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    const full = join(root, rel);
    if (entry.isDirectory()) found.push(...listFiles(root, rel));
    else if (entry.isFile()) found.push({ path: rel, bytes: lstatSync(full).size });
  }
  return found;
}

/** Count files, directories and links under a tree (buildDossier counts all three). */
function countEntries(root: string, prefix = ''): number {
  let total = 0;
  let entries;
  try {
    entries = readdirSync(prefix === '' ? root : join(root, prefix), { withFileTypes: true });
  } catch {
    return 0;
  }
  for (const entry of entries) {
    total += 1;
    if (entry.isDirectory()) total += countEntries(root, prefix === '' ? entry.name : `${prefix}/${entry.name}`);
  }
  return total;
}

/** Every refusal buildDossier would make of the copied tree, one line each. */
function listRefusals(dir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    problems.push('game/ is missing or not a directory (it holds the static game, its index.html at its root)');
  } else {
    const files = listFiles(gameDir);
    const entries = countEntries(gameDir);
    if (entries > (caps.game_max_files ?? Infinity)) {
      problems.push(`game/ has ${entries} files and directories (max ${caps.game_max_files})`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > (caps.game_max_bytes ?? Infinity)) {
      problems.push(`game/'s files come to ${total.toLocaleString('en-US')} bytes (max ${caps.game_max_bytes!.toLocaleString('en-US')})`);
    }
    for (const f of files) {
      if (Buffer.byteLength(f.path) > GAME_PATH_MAX_BYTES) {
        problems.push(`game/${f.path} is a path of ${Buffer.byteLength(f.path)} bytes (max ${GAME_PATH_MAX_BYTES})`);
      }
    }
    const index = files.find((f) => f.path === 'index.html');
    if (!index) problems.push("game/index.html is missing (the page a browser opens, at game/'s root)");
    else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      problems.push(`game/index.html is ${index.bytes.toLocaleString('en-US')} bytes (max ${INDEX_HTML_MAX_BYTES.toLocaleString('en-US')})`);
    }
  }
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    problems.push('screenshots/ is missing or not a directory (it holds your screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) {
      problems.push(`screenshots/ has ${shots.length} files (max ${maxShots}): ${shots.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const path = join(shotsDir, name);
      if (lstatSync(path).size > maxShotBytes) {
        problems.push(`screenshots/${name} is ${lstatSync(path).size.toLocaleString('en-US')} bytes (max ${maxShotBytes.toLocaleString('en-US')})`);
      }
      const head = readFileSync(path).subarray(0, 8);
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}
