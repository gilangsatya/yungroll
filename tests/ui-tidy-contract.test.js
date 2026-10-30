import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const publicDir = new URL('../public/', import.meta.url);
const readPublic = (name) => readFileSync(new URL(name, publicDir), 'utf8');

test('public HTML buttons have explicit type and hero markup has no invalid img closing tag', () => {
  const htmlFiles = readdirSync(new URL('.', publicDir)).filter((name) => name.endsWith('.html'));
  for (const name of htmlFiles) {
    const html = readPublic(name);
    assert.doesNotMatch(html, /<button\b(?![^>]*\btype\s*=)[^>]*>/i, `${name}: button should declare type`);
  }
  assert.doesNotMatch(readPublic('index.html'), /<\/img\s*>/i);
});

test('mobile navigation exposes its control relationship', () => {
  for (const name of ['index.html', 'shop.html', 'rent.html', 'gallery.html', 'guide.html', 'camera.html', 'checkout.html']) {
    const html = readPublic(name);
    assert.match(html, /aria-controls="mainNav"[^>]*data-mobile-toggle=""/, `${name}: mobile menu needs aria-controls`);
  }
});

test('rental UI does not imply a simulated booking calendar', () => {
  for (const name of ['index.html', 'rent.html']) {
    const html = readPublic(name);
    assert.match(html, /rental-manual-note/);
    assert.doesNotMatch(html, /id="(?:homeCalendar|rentalCalendar)"/);
    assert.doesNotMatch(html, /data-cal-(?:prev|next)/);
  }
  const js = readPublic('js/app.js');
  assert.doesNotMatch(js, /makeCalendar|simulatedBooked|#rentalCalendar/);
  assert.match(js, /#rentalAvailability/);
});

test('sample gallery copy identifies demo imagery', () => {
  assert.match(readPublic('gallery.html'), /aset galeri saat ini masih berupa demo/i);
  assert.match(readPublic('camera.html'), /aset demo; bukan hasil jepretan aktual unit ini/i);
});
