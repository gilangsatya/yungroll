import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHeroSlides, DEMO_SLIDES } from '../public/js/hero-slides.js';

test('hero carousel: hanya unit Ready, bergantian dengan satu hasil foto unit yang sama', () => {
  const products = [
    { id: 'a', brand: 'Canon', model: 'A620', price: 2350000, status: 'Ready', img: 'cameras/a.png', shots: ['photos/hasil-01.jpeg', 'photos/hasil-02.jpeg'] },
    { id: 'b', brand: 'Sony', model: 'W80', price: 1500000, status: 'Sold', img: 'cameras/b.png', shots: ['photos/hasil-03.jpeg'] },
    { id: 'c', brand: 'Nikon', model: 'S200', price: 1800000, status: 'On hold', img: 'cameras/c.png', shots: [] },
    { id: 'd', brand: 'Nikon', model: 'L20', price: 1200000, status: 'Ready', img: 'cameras/d.png', shots: [] },
  ];
  const slides = buildHeroSlides(products);
  assert.deepEqual(slides.map((s) => [s.kind, s.img]), [['unit', 'cameras/a.png'], ['shot', 'photos/hasil-01.jpeg'], ['unit', 'cameras/d.png']]);
  assert.equal(slides[0].name, 'Canon A620');
  assert.match(slides[0].price, /^Rp\s?2\.350\.000$/);
  assert.equal(slides[1].name, 'Canon A620', 'hasil foto memakai nama unit yang sama');
});

test('hero carousel: tanpa unit Ready memakai aset demo yang ada', () => {
  assert.equal(buildHeroSlides([]), DEMO_SLIDES);
  assert.equal(buildHeroSlides(undefined), DEMO_SLIDES);
  assert.equal(buildHeroSlides([{ status: 'Sold', img: 'x.png' }]), DEMO_SLIDES);
  for (const s of DEMO_SLIDES) assert.match(s.img, /^cameras\//);
});
