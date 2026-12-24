// ASHEN VALE — main.ts (Node 22.18+, standard library only).
//
// Hands the game in: copies game/ and screenshots/ from beside this file into the output directory (/output in
// the grader, MAKEFUN_OUTPUT_DIR anywhere else), then writes dossier.json there with the kit's buildDossier.
// Nothing depends on the clock or on chance, so the grader's two runs write the same bytes.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Serve the game itself with `node serve.ts` and open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty (reference/gate.json): shape the dossier text and refuse locally what the
// grader would refuse, so a bad entry is caught before it is submitted.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Files and directories under `dir`, recursively: what the game_files cap counts. */
function countEntries(dir: string): number {
  let count = 0;
  for (const name of readdirSync(dir)) {
    count += 1;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) count += countEntries(path);
  }
  return count;
}

function handIn(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
}

function main(): void {
  try {
    handIn();
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written, buildDossier refused this entry: ${err.message}`);
    process.exitCode = 1;
    return;
  }
  // A short summary for the local run; stdout is not part of /output and carries nothing time-dependent.
  const entries = countEntries(join(out, 'game'));
  const shots = readdirSync(join(out, 'screenshots'))
    .filter((name) => !name.startsWith('.'))
    .sort();
  const kib = (statSync(join(out, 'dossier.json')).size / 1024).toFixed(1);
  console.log(`ASHEN VALE handed in: ${entries} entries under game/, ${shots.length} screenshots (${shots.join(', ')}), dossier ${kib} KiB → ${out}`);
}

main();
