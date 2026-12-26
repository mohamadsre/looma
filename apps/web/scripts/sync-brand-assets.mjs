/**
 * Syncs the APPROVED brand assets from the repository root into
 * apps/web/public/brand/ so the storefront serves the real masters.
 *
 * Sources (single source of truth — do not duplicate/rename by hand):
 *   <repo>/assets/brand   -> public/brand/brand
 *   <repo>/assets/pattern -> public/brand/pattern
 *   <repo>/assets/graphic -> public/brand/graphic
 *   <repo>/exports/png/pattern -> public/brand/pattern/png (raster pattern
 *     masters, used as demo product imagery that PDFs can embed)
 *
 * The output folder is generated and gitignored. Runs automatically via
 * the predev / prebuild / pretest npm hooks.
 */
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptsDir = dirname(fileURLToPath(import.meta.url));
const appDir = resolve(scriptsDir, '..');
const repoRoot = resolve(appDir, '..', '..');

const MAP = [
  ['assets/brand', 'public/brand/brand'],
  ['assets/pattern', 'public/brand/pattern'],
  ['assets/graphic', 'public/brand/graphic'],
  ['exports/png/pattern', 'public/brand/pattern/png'],
];

let copied = 0;
for (const [srcRel, destRel] of MAP) {
  const src = resolve(repoRoot, srcRel);
  const dest = resolve(appDir, destRel);
  if (!existsSync(src)) {
    console.warn(`[brand:sync] source missing, skipped: ${srcRel}`);
    continue;
  }
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest, { recursive: true });
  copied++;
}

console.log(
  `[brand:sync] synced ${copied} brand asset folders -> apps/web/public/brand/`,
);
