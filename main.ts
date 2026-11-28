// DealSift's hand-in program (Node 22, standard library only).
//
// The site itself is the static files in app/; this program delivers it.
// It checks the entry against the gate's shape first (plain files only,
// size caps, real screenshots of the right dimensions), copies app/ and
// screenshots/ into the output directory, and writes dossier.json there
// with buildDossier from the vendored make.fun library, which must stay
// byte-identical to the kit's copy: the scorer rebuilds the dossier with
// its own copy and compares.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import {
  cpSync,
  existsSync,
  lstatSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-frontend.ts';
import type { DossierCaps } from './vendor/makefun-frontend.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored so a local run refuses what the gate would.
const CAPS: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  app_max_files: 993,
  app_max_bytes: 16_777_216,
};
const SHOT_LONG_MAX = 1280;
const SHOT_SHORT_MIN = 360;
const SHOT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

const problems: string[] = [];
const note = (line: string) => problems.push(line);

// ---- app/: plain files and directories, within the entry and byte caps.
function checkApp(): { entries: number; bytes: number } {
  const appDir = join(repoDir, 'app');
  if (!existsSync(appDir) || !lstatSync(appDir).isDirectory()) {
    note('app/ is missing: the site is a directory of static files with index.html at its root');
    return { entries: 0, bytes: 0 };
  }
  let entries = 0;
  let bytes = 0;
  let sawIndex = false;
  const walk = (dir: string, rel: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      const shown = rel === '' ? name : `${rel}/${name}`;
      entries += 1;
      const st = lstatSync(path);
      if (st.isSymbolicLink() || (!st.isFile() && !st.isDirectory())) {
        note(`app/${shown} is not a plain file or directory`);
      } else if (st.isDirectory()) {
        walk(path, shown);
      } else {
        bytes += st.size;
        if (shown === 'index.html') {
          sawIndex = true;
          if (st.size > 1_048_576) note(`app/index.html is ${st.size} bytes (max 1,048,576)`);
        }
      }
    }
  };
  walk(appDir, '');
  if (!sawIndex) note('app/index.html is missing');
  if (entries > (CAPS.app_max_files ?? Infinity)) note(`app/ has ${entries} entries (max ${CAPS.app_max_files})`);
  if (bytes > (CAPS.app_max_bytes ?? Infinity)) note(`app/ totals ${bytes} bytes (max ${CAPS.app_max_bytes})`);
  return { entries, bytes };
}

// ---- screenshots/: 3-4 real PNG/JPEG renders, sized for the gate.
function imageSize(path: string): { width: number; height: number; kind: string } | null {
  const buf = readFileSync(path);
  if (buf.length >= 24 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), kind: 'PNG' };
  }
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    // Walk JPEG segments to the start-of-frame marker that carries the size.
    let at = 2;
    while (at + 9 < buf.length) {
      if (buf[at] !== 0xff) return null;
      const marker = buf[at + 1];
      if (marker >= 0xc0 && marker <= 0xc3) {
        return { height: buf.readUInt16BE(at + 5), width: buf.readUInt16BE(at + 7), kind: 'JPEG' };
      }
      at += 2 + buf.readUInt16BE(at + 2);
    }
    return null;
  }
  return null;
}

function checkShots(): string[] {
  const dir = join(repoDir, 'screenshots');
  if (!existsSync(dir) || !lstatSync(dir).isDirectory()) {
    note('screenshots/ is missing: it holds 3 or 4 PNG or JPEG screenshots of the site');
    return [];
  }
  const names = readdirSync(dir)
    .filter((name) => !name.startsWith('.') && lstatSync(join(dir, name)).isFile())
    .sort();
  if (names.length < 3 || names.length > (CAPS.screenshots?.max ?? 4)) {
    note(`screenshots/ holds ${names.length} images (needs 3 to ${CAPS.screenshots?.max ?? 4})`);
  }
  for (const name of names) {
    const path = join(dir, name);
    if (!SHOT_NAME.test(name)) note(`screenshots/${name}: a name is letters, digits and . _ -, not starting with . or -`);
    const size = lstatSync(path).size;
    if (size > (CAPS.screenshots?.max_bytes ?? 262_144)) note(`screenshots/${name} is ${size} bytes (max ${CAPS.screenshots?.max_bytes})`);
    const dims = imageSize(path);
    if (dims === null) {
      note(`screenshots/${name} is not a readable PNG or JPEG`);
    } else {
      const long = Math.max(dims.width, dims.height);
      const short = Math.min(dims.width, dims.height);
      if (long > SHOT_LONG_MAX) note(`screenshots/${name} is ${dims.width}x${dims.height}: long side over ${SHOT_LONG_MAX}`);
      if (short < SHOT_SHORT_MIN) note(`screenshots/${name} is ${dims.width}x${dims.height}: short side under ${SHOT_SHORT_MIN}`);
    }
  }
  return names;
}

// ---- verify mode: `node main.ts --verify [dir]` rebuilds the dossier of
// an existing hand-in (default: the output directory) and compares it byte
// for byte with the dossier.json found there. This is the same comparison
// the scorer's dossier_matches row makes, so a green verify run here means
// that row passes on the files as they stand.
function verify(dir: string): number {
  const dossierPath = join(dir, 'dossier.json');
  if (!existsSync(dossierPath)) {
    console.error(`main.ts: no dossier.json in ${dir} to verify`);
    return 1;
  }
  try {
    const rebuilt = buildDossier(dir, CAPS);
    const written = readFileSync(dossierPath);
    if (Buffer.from(rebuilt).equals(written)) {
      console.log(`main.ts: verified: the dossier rebuilt from ${dir} matches its dossier.json byte for byte (${written.length} bytes)`);
      return 0;
    }
    console.error(`main.ts: MISMATCH: rebuilding the dossier from ${dir} gives ${rebuilt.length} bytes, the file holds ${written.length}`);
    return 1;
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: buildDossier refused ${dir}: ${err.message}`);
      return 1;
    }
    throw err;
  }
}

if (process.argv[2] === '--verify') {
  process.exit(verify(process.argv[3] ?? outDir));
}

// ---- run: check, copy, build the dossier, report.
const appStats = checkApp();
const shotNames = checkShots();
if (problems.length > 0) {
  console.error(`main.ts: the entry is not ready (${problems.length} problem${problems.length === 1 ? '' : 's'}):`);
  for (const line of problems) console.error(`  - ${line}`);
  process.exit(1);
}

cpSync(join(repoDir, 'app'), join(outDir, 'app'), { recursive: true });
cpSync(join(repoDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(
    `main.ts: handed in app/ (${appStats.entries} entries, ${appStats.bytes} bytes) and ` +
      `screenshots/ (${shotNames.length} images); dossier.json is ${dossier.length} bytes`,
  );
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: buildDossier refused the entry: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
