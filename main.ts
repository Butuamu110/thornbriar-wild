// CORALSHORE hand-in entrypoint — authored for this entry.
// Copies the static game and its screenshots into MAKEFUN_OUTPUT_DIR and
// writes the dossier the scorer expects, using the vendored library.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Create the output directory (never delete it: the grader owns it).
mkdirSync(outDir, { recursive: true });

// Copy the playable game and the screenshot set alongside the dossier.
cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

// Build the dossier from the copied tree with this bounty's caps.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
// Report the hand-in size so the run log proves what was shipped.
console.log('CORALSHORE dossier written to ' + outDir + ' (' + dossier.length + ' bytes)');
