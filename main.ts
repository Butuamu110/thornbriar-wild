// main.ts — entrypoint for Thornbriar Wild (copy pattern).
// The game itself is finished code sitting next to this file in game/,
// with its screenshots in screenshots/. This file only copies both trees
// into MAKEFUN_OUTPUT_DIR and asks the kit's buildDossier to write the
// dossier from what it finds there. It never renders or generates the game.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const root = dirname(fileURLToPath(import.meta.url));

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function main(): void {
  mkdirSync(outDir, { recursive: true });
  for (const name of ['game', 'screenshots']) {
    const dest = join(outDir, name);
    rmSync(dest, { recursive: true, force: true });
    cpSync(join(root, name), dest, { recursive: true });
  }
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log('dossier written to ' + join(outDir, 'dossier.json'));
}

try {
  main();
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(message);
  process.exit(1);
}
