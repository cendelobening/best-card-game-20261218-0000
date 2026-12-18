// Tide & Ember — Lantern Duel: hand-in program for make.fun.
// Copies game/ and screenshots/ from this repository to the output
// directory and writes dossier.json with the kit's buildDossier.
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

function copyTreeSorted(sourceDir: string, targetDir: string): number {
  let copied = 0;
  mkdirSync(targetDir, { recursive: true, mode: 0o755 });
  const names = readdirSync(sourceDir).sort();
  for (const name of names) {
    const from = join(sourceDir, name);
    const to = join(targetDir, name);
    if (statSync(from).isDirectory()) {
      copied += copyTreeSorted(from, to);
    } else {
      copyFileSync(from, to);
      chmodSync(to, 0o644); // world-readable: graders may run as another user
      copied += 1;
    }
  }
  return copied;
}

function handInGame(): void {
  for (const part of ['game', 'screenshots']) {
    const source = join(repoRoot, part);
    if (!existsSync(source)) throw new Error('missing ' + part + '/ in repository');
    const count = copyTreeSorted(source, join(outputDir, part));
    console.log(part + ': ' + count + ' files copied');
  }
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier, { mode: 0o644 });
  chmodSync(join(outputDir, 'dossier.json'), 0o644);
  console.log('dossier.json: ' + dossier.length + ' bytes');
}

handInGame();
