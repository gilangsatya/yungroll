import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHeroPhotos, FALLBACK_PHOTOS } from '../public/js/hero-slides.js';

test('hero foto: dari shots unit Ready, satu per unit dulu, urutan [tengah, kiri, kanan]', () => {
  const products = [
    { id: 'a', status: 'Ready', shots: ['photos/hasil-01.jpeg', 'photos/hasil-02.jpeg'] },
    { id: 'b', status: 'Sold', shots: ['photos/hasil-03.jpeg'] },
    { id: 'c', status: 'On hold', shots: ['photos/hasil-04.jpeg'] },
    { id: 'd', status: 'Ready', shots: ['photos/hasil-05.jpeg'] },
  ];
  assert.deepEqual(buildHeroPhotos(products), ['photos/hasil-01.jpeg', 'photos/hasil-05.jpeg', 'photos/hasil-02.jpeg']);
});

test('hero foto: kekurangan diisi foto bawaan tanpa duplikat; tanpa data → semua bawaan', () => {
  const one = buildHeroPhotos([{ status: 'Ready', shots: [FALLBACK_PHOTOS[0]] }]);
  assert.equal(one.length, 3);
  assert.equal(new Set(one).size, 3);
  assert.deepEqual(buildHeroPhotos([]), FALLBACK_PHOTOS);
  assert.deepEqual(buildHeroPhotos(undefined), FALLBACK_PHOTOS);
  for (const f of FALLBACK_PHOTOS) assert.match(f, /^photos\/hasil-\d\d\.jpeg$/);
});
