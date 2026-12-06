// Builds the hand-in output: copies the game and optional screenshots, then writes dossier.json.
import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outputDir, { recursive: true });

cpSync(join(here, 'game'), join(outputDir, 'game'), { recursive: true });

const screenshotsOut = join(outputDir, 'screenshots');
mkdirSync(screenshotsOut, { recursive: true });

const screenshotsIn = join(here, 'screenshots');
if (existsSync(screenshotsIn) && statSync(screenshotsIn).isDirectory()) {
  cpSync(screenshotsIn, screenshotsOut, { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots_max: 4,
  screenshots_max_bytes: 262144,
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
} catch (error) {
  console.error(error);
  process.exit(1);
}
