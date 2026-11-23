import test from 'node:test';
import assert from 'node:assert/strict';
import { recommend } from '../public/js/quiz-logic.js';

const photos = [
  { id: 'a', brand: 'Canon', products: ['c1'] },
  { id: 'b', brand: 'Sony', products: ['s1'] }
];
const products = [
  { id: 'c1', brand: 'Canon', price: 2000000, status: 'Ready' },
  { id: 'c2', brand: 'Canon', price: 1500000, status: 'Ready' },
  { id: 's1', brand: 'Sony', price: 1700000, status: 'Ready' },
  { id: 'n1', brand: 'Nikon', price: 1600000, status: 'Ready' },
  { id: 'c3', brand: 'Canon', price: 1000000, status: 'Sold' }
];

test('unit yang menghasilkan foto terpilih diurutkan paling atas', () => {
  const r = recommend(photos, products, ['a'], '');
  assert.equal(r[0].product.id, 'c1');
  assert.equal(r[0].score, 3);
  assert.equal(r[1].product.id, 'c2');
});

test('unit Sold atau On hold tidak pernah direkomendasikan', () => {
  const r = recommend(
    photos,
    [...products, { id: 'c4', brand: 'Canon', price: 900000, status: 'On hold' }],
    ['a'],
    ''
  );
  assert.ok(r.every((x) => x.product.status === 'Ready'));
});

test('merek favorit menyaring merek lain dan tanpa foto tetap menghasilkan unit merek itu', () => {
  const r = recommend(photos, products, [], 'Nikon');
  assert.deepEqual(
    r.map((x) => x.product.id),
    ['n1']
  );
});

test('tanpa pilihan apa pun hasilnya kosong, dan hasil dibatasi limit', () => {
  assert.deepEqual(recommend(photos, products, [], ''), []);
  assert.equal(recommend(photos, products, ['a', 'b'], '', 2).length, 2);
});
