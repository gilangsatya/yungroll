import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHeroPhotos, FALLBACK_PHOTOS, HERO_COUNT } from '../public/js/hero-slides.js';

test('hero foto: lima foto dari shots unit Ready, satu per unit dulu, tanpa duplikat', () => {
  const products = [
    { id: 'a', status: 'Ready', shots: ['photos/hasil-11.jpeg', 'photos/hasil-02.jpeg'] },
    { id: 'b', status: 'Sold', shots: ['photos/hasil-03.jpeg'] },
    { id: 'c', status: 'On hold', shots: ['photos/hasil-04.jpeg'] },
    { id: 'd', status: 'Ready', shots: ['photos/hasil-05.jpeg', 'photos/hasil-02.jpeg'] },
    { id: 'e', status: 'Ready', shots: ['photos/hasil-06.jpeg'] },
  ];
  assert.equal(HERO_COUNT, 5);
  assert.deepEqual(buildHeroPhotos(products), ['photos/hasil-11.jpeg', 'photos/hasil-05.jpeg', 'photos/hasil-06.jpeg', 'photos/hasil-02.jpeg', FALLBACK_PHOTOS[0]]);
});

test('hero foto: kekurangan diisi foto bawaan tanpa duplikat; tanpa data → semua bawaan', () => {
  const one = buildHeroPhotos([{ status: 'Ready', shots: [FALLBACK_PHOTOS[0]] }]);
  assert.equal(one.length, 5);
  assert.equal(new Set(one).size, 5);
  assert.deepEqual(buildHeroPhotos([]), FALLBACK_PHOTOS);
  assert.deepEqual(buildHeroPhotos(undefined), FALLBACK_PHOTOS);
  assert.equal(buildHeroPhotos([], 3).length, 3);
  for (const f of FALLBACK_PHOTOS) assert.match(f, /^photos\/hasil-\d\d\.jpeg$/);
});
