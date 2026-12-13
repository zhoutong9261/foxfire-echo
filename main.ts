// Package the exact same static tree a player opens from disk.
import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const source = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const images = readdirSync(join(source, 'screenshots'));
if (images.length < 3 || images.length > 4) throw new Error('Expected 3–4 browser captures');
mkdirSync(out, {recursive: true});
for (const dir of ['game','screenshots']) {
  cpSync(join(source, dir), join(out, dir), { recursive: true });
}
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000
});
if (dossier.length > 1572864) throw new Error('Dossier is larger than 1.5 MiB');
writeFileSync(join(out, 'dossier.json'), dossier);
