// MVC: VIEW — logika dan tampilan di browser.
/* Detail kamera: bar beli yang nempel dan daftar unit lain. */
import { root, $ } from './core.js';

/* Detail kamera: bar beli nempel + unit lain. Cuma baca DOM hasil app.js dan window.YR_PRODUCTS. */
const detailMount = $('#productDetail');
if (detailMount) {
  const nf = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
  let bar = null;
  // Bikin bar beli yang nempel di bawah layar (nama+status, harga, tombol beli); muncul cuma pas tombol beli asli udah discroll lewat.
  const buildBar = () => {
    const cta = $('.full-cta', detailMount);
    const info = $('.detail-info', detailMount);
    if (!cta || !info || bar) return;
    bar = document.createElement('div');
    bar.className = 'buy-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Ringkasan pembelian');
    const name = document.createElement('div');
    name.className = 'buy-bar-name';
    const strong = document.createElement('strong');
    strong.textContent = $('h1', info).innerText.replace(/\s+/g, ' ').trim();
    const status = document.createElement('span');
    status.textContent = $('.status-detail', info)?.textContent || '';
    name.append(strong, status);
    const price = document.createElement('strong');
    price.className = 'buy-bar-price';
    price.textContent = $('.detail-price', info)?.textContent || '';
    const link = document.createElement('a');
    link.className = 'pill-dark';
    link.href = cta.getAttribute('href');
    link.textContent = 'Beli unit ini';
    bar.append(name, price, link);
    document.body.append(bar);
    root.classList.add('v3-has-buybar');
    new IntersectionObserver(([e]) =>
      bar.classList.toggle('is-shown', !e.isIntersecting && e.boundingClientRect.top < 0)
    ).observe(cta);
  };
  const currentId = new URLSearchParams(location.search).get('id');
  // Tampilin sampai 6 unit lain yang masih Ready (selain yang lagi dilihat) di bagian "Also available".
  const buildMore = () => {
    const mount = $('#moreUnits');
    const list = (window.YR_PRODUCTS || [])
      .filter((p) => p.id !== currentId && p.status === 'Ready')
      .slice(0, 6);
    if (!mount || !list.length || mount.dataset.ready) return;
    mount.dataset.ready = '1';
    const track = $('.more-units-track', mount);
    list.forEach((p) => {
      const a = document.createElement('a');
      a.href = 'camera.html?id=' + encodeURIComponent(p.id);
      a.className = 'more-unit';
      const img = document.createElement('img');
      img.src = 'assets/' + encodeURIComponent(p.img || 'camera-fallback.svg').replace(/%2F/gi, '/');
      img.alt = '';
      img.loading = 'lazy';
      const t = document.createElement('span');
      const n = document.createElement('strong');
      n.textContent = p.brand + ' ' + p.model;
      const pr = document.createElement('small');
      pr.textContent = nf.format(p.price);
      t.append(n, pr);
      a.append(img, t);
      track.append(a);
    });
    mount.hidden = false;
  };
  new MutationObserver(() => {
    buildBar();
    buildMore();
  }).observe(detailMount, { childList: true });
  buildBar();
  buildMore();
}
