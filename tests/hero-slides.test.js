import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { HERO_CATEGORIES, pickHeroPhotos } from '../public/js/hero-slides.js';

// RNG deterministik (mulberry32) agar tes acak bisa diulang.
const seeded = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

test('hero foto: lima foto, satu dari tiap kategori, tanpa duplikat', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const picks = pickHeroPhotos(seeded(seed));
    assert.equal(picks.length, 5);
    assert.equal(new Set(picks).size, 5, 'tanpa duplikat');
    const cats = picks.map((p) => Object.keys(HERO_CATEGORIES).find((c) => HERO_CATEGORIES[c].includes(p)));
    assert.deepEqual(
      [...cats].sort(),
      Object.keys(HERO_CATEGORIES).sort(),
      `seed ${seed}: tiap kategori tepat sekali`
    );
  }
});

test('hero foto: benar-benar acak (foto tengah dan isi berubah antar muat halaman)', () => {
  const centers = new Set(),
    combos = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const p = pickHeroPhotos(seeded(seed));
    centers.add(p[0]);
    combos.add(p.join());
  }
  assert.ok(centers.size >= 12, `foto tengah bervariasi (${centers.size} berbeda dari 200 muat)`);
  assert.ok(combos.size >= 150, `kombinasi bervariasi (${combos.size})`);
  assert.deepEqual(
    pickHeroPhotos(() => 0),
    pickHeroPhotos(() => 0),
    'RNG sama → hasil sama (fungsi murni)'
  );
});

test('kategori hero: semua berkas ada dan mencakup tepat seluruh foto galeri', () => {
  const all = Object.values(HERO_CATEGORIES).flat();
  assert.equal(new Set(all).size, all.length, 'tidak ada foto di dua kategori');
  for (const f of all) assert.ok(existsSync(new URL(`../public/assets/${f}`, import.meta.url)), `${f} ada`);
  const app = readFileSync(new URL('../public/js/app.js', import.meta.url), 'utf8');
  const gallery = [...app.matchAll(/\{\s*f: '(photos\/hasil-\d+\.jpeg)'/g)].map((m) => m[1]);
  assert.deepEqual([...gallery].sort(), [...all].sort(), 'kategori = isi galeri (23 foto)');
});
