// Hand-in program for "When the Mountain Calls".
//
// The judging sandbox runs this file with plain Node and no network.
// Its whole job is to hand the finished game over: copy the static
// game files and the screenshots into the output folder, then let
// make.fun's own dossier library describe them in dossier.json.
// The gate rebuilds that dossier with the same library and compares
// it byte for byte, so nothing here may add timestamps or ordering
// of its own -- the same input must always produce the same bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository root is wherever this file sits, whether the
// sandbox mounts it at /bot or a developer runs it from a checkout.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// Local runs can redirect the output; in the sandbox it is /output.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps straight from the competition rules: source text in the
// dossier is capped at 160 KiB, at most four screenshots of at
// most 256 KiB each, and the game tree stays under the file,
// size and path-length limits the gate enforces.
const caps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1_000,
};

mkdirSync(outputDir, { recursive: true });

// Copy the two hand-in folders exactly as they are in the repo:
// the playable game and the screenshots that show it off.
for (const folder of ['game', 'screenshots']) {
  const source = join(repoRoot, folder);
  if (!existsSync(source)) {
    throw new Error(`hand-in folder missing from the repository: ${folder}/`);
  }
  cpSync(source, join(outputDir, folder), { recursive: true });
}

// Build the dossier from the repository itself (the library reads
// game/ and screenshots/ under the directory it is given) and
// write the bytes it returns without touching them.
const dossier = buildDossier(repoRoot, caps);
if (dossier.length > 1.5 * 1024 * 1024) {
  throw new Error(`dossier is ${dossier.length} bytes, over the 1.5 MiB cap`);
}
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(`handed in game, screenshots and dossier (${dossier.length} bytes)`);
