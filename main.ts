// Package the playable tree without browser tooling or runtime downloads.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const source = fileURLToPath(new URL('.', import.meta.url));
const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const gallery = join(source, 'screenshots');
const photos = readdirSync(gallery).sort();

function verifyFrame(file: Buffer, name: string) {
  let p = 2;
  while (p + 9 < file.length && file[p] === 255) {
    const marker = file[p + 1];
    const length = file.readUInt16BE(p + 2);
    if (length < 2 || p + length + 2 > file.length) break;
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      const height = file.readUInt16BE(p + 5);
      const width = file.readUInt16BE(p + 7);
      if (width > 1280 || height > 1280 || width < 480 || height < 480) {
        throw Error('Outside the capture size limits ' + name);
      }
      return;
    }
    if (marker === 0xda) break;
    p += length + 2;
  }
  throw Error('No JPEG frame header in ' + name);
}

function verifyScreenshots() {
  if (photos.length < 3 || photos.length > 4) {
    throw new RangeError('Choose three or four in-game captures');
  }
  for (const name of photos) {
    const file = readFileSync(join(gallery, name));
    if (file.length > 256 * 1024) throw Error(name + ' exceeds 256 KiB');
    if (!/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,123}[.]jpg$/.test(name)) {
      throw Error('Expected a Chrome JPEG capture, got ' + name);
    }
    if (file.readUInt16BE(0) !== 0xffd8 || file.readUInt16BE(file.length - 2) !== 0xffd9) {
      throw Error('Incomplete JPEG capture ' + name);
    }
    verifyFrame(file, name);
  }
}

// A previous local build can contain retired art or captures. Refuse a mixed tree.
function ship(folder: string) {
  const input = join(source, folder);
  const output = join(destination, folder);
  if (existsSync(output)) {
    const expected = new Set(readdirSync(input, {recursive: true}));
    for (const name of readdirSync(output, {recursive: true})) {
      if (!expected.has(name)) throw Error('Use an empty output directory, unexpected file ' + name);
    }
  }
  cpSync(input, output, {recursive: true});
}

verifyScreenshots();
mkdirSync(destination, {recursive: true});
ship('game');
ship('screenshots');
const bytes = buildDossier(destination, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000
});
if (bytes.length > 1572864) throw Error('Dossier exceeds the competition limit');
writeFileSync(join(destination, 'dossier.json'), bytes);
