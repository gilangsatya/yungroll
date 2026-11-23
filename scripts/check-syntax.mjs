// Memeriksa sintaks SEMUA berkas JavaScript proyek dengan "node --check" (tanpa menjalankannya).
// Dipanggil oleh "npm run check". Menggantikan daftar berkas manual di package.json: berkas baru otomatis ikut diperiksa.
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const FOLDERS = ['src', 'public', 'scripts']; // tests/ dijalankan oleh "npm test", jadi tidak perlu diperiksa di sini
const SKIP = new Set(['node_modules', 'assets']);

function jsFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return SKIP.has(entry.name) ? [] : jsFiles(path);
    return /\.(js|mjs)$/.test(entry.name) ? [path] : [];
  });
}

const files = FOLDERS.flatMap(jsFiles).sort();
const failed = files.filter(
  (file) => spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' }).status !== 0
);

console.log(`Sintaks diperiksa: ${files.length} berkas, gagal: ${failed.length}`);
if (failed.length) {
  console.error('Gagal:\n' + failed.join('\n'));
  process.exit(1);
}
