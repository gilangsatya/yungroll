// MVC: VIEW — logika dan tampilan di browser.
'use strict';
/* Editor foto hero beranda (5 foto melayang) di dashboard admin. Enak dipakai di HP: kartu bertumpuk, tombol besar.
   Cuma pakai API admin yang sudah dijaga sesi + CSRF (/api/admin/hero, /api/admin/upload). Nggak menyisipkan HTML mentah. */
(() => {
  const root = document.getElementById('heroAdmin');
  if (!root) return;
  const SLOTS = 5;
  const MAX_PHOTO_BYTES = 4 * 1024 * 1024,
    PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const state = { csrf: '', photos: [], saved: false };
  const $ = (q, r = root) => r.querySelector(q);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const url = (s) =>
    '/assets/' +
    String(s || 'camera-fallback.svg')
      .split('/')
      .map(encodeURIComponent)
      .join('/');
  const status = el('p', 'admin-status');
  status.setAttribute('role', 'status');
  const say = (text, isError = false) => {
    status.textContent = text;
    status.classList.toggle('error', isError);
  };

  // Pemanggil dasar /api/admin/*: nempelin token CSRF buat metode selain GET.
  async function api(path, method = 'GET', body) {
    const opt = { method, headers: { Accept: 'application/json' }, cache: 'no-store' };
    if (method !== 'GET') opt.headers['X-Admin-CSRF'] = state.csrf;
    if (body !== undefined) {
      opt.headers['Content-Type'] = 'application/json';
      opt.body = JSON.stringify(body);
    }
    const r = await fetch(path, opt);
    let d = {};
    try {
      d = await r.json();
    } catch (_) {
      /* balasannya bukan JSON */
    }
    if (!r.ok) throw Error(d.error || 'Permintaan gagal.');
    return d;
  }
  // Cek dan unggah satu foto hero ke R2, balikin nama object key-nya.
  async function upload(file) {
    if (!PHOTO_TYPES.has(file.type))
      throw Error('Foto wajib JPG, PNG, atau WebP. Foto HEIC perlu dikonversi ke JPEG.');
    if (!file.size) throw Error('File foto kosong atau tidak valid.');
    if (file.size > MAX_PHOTO_BYTES) throw Error('Ukuran tiap foto maksimal 4 MB.');
    const r = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { 'Content-Type': file.type, 'X-Admin-CSRF': state.csrf },
      body: file
    });
    let d = {};
    try {
      d = await r.json();
    } catch (_) {
      /* balasannya bukan JSON */
    }
    if (!r.ok) throw Error(d.error || 'Gagal mengunggah foto.');
    return d.img;
  }

  const list = el('div', 'quiz-admin-list');
  // Tukar posisi foto ke-i dengan tetangganya (d = -1 naik, +1 turun); urutan ini yang menentukan giliran tampil di hero.
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= state.photos.length) return;
    [state.photos[i], state.photos[j]] = [state.photos[j], state.photos[i]];
    renderPhotos();
  };

  // Satu kartu editor foto hero: nomor posisi, tombol naik/turun/ganti foto/hapus.
  function photoCard(src, i) {
    const card = el('article', 'quiz-admin-card');
    const img = el('img');
    img.src = url(src);
    img.alt = '';
    const fields = el('div', 'quiz-admin-fields');
    fields.append(
      el('p', '', `Posisi ${i + 1} dari ${SLOTS}${i === 0 ? ' · tampil di tengah saat halaman dibuka' : ''}`)
    );
    const actions = el('div', 'quiz-admin-actions');
    const mk = (text, fn, cls = 'admin-secondary') => {
      const b = el('button', cls, text);
      b.type = 'button';
      b.addEventListener('click', fn);
      return b;
    };
    const up = mk('↑', () => move(i, -1));
    up.setAttribute('aria-label', 'Naikkan foto');
    const down = mk('↓', () => move(i, 1));
    down.setAttribute('aria-label', 'Turunkan foto');
    up.disabled = i === 0;
    down.disabled = i === state.photos.length - 1;
    const replace = el('label', 'admin-secondary quiz-admin-file', 'Ganti foto');
    const fi = el('input');
    fi.type = 'file';
    fi.accept = 'image/jpeg,image/png,image/webp';
    fi.addEventListener('change', async () => {
      if (!fi.files[0]) return;
      try {
        say('Mengunggah foto…');
        state.photos[i] = await upload(fi.files[0]);
        say('Foto diganti. Jangan lupa Simpan hero.');
        renderPhotos();
      } catch (e) {
        say(e.message, true);
      }
    });
    replace.append(fi);
    actions.append(
      up,
      down,
      replace,
      mk('Hapus', () => {
        state.photos.splice(i, 1);
        renderPhotos();
      })
    );
    fields.append(actions);
    card.append(img, fields);
    return card;
  }
  // Render ulang semua kartu foto hero; tombol Simpan cuma nyala kalau jumlahnya pas 5.
  function renderPhotos() {
    list.replaceChildren(...state.photos.map(photoCard));
    if (!state.photos.length)
      list.append(el('p', 'field-help', 'Belum ada foto. Tambahkan tepat 5 foto di bawah.'));
    save.disabled = state.photos.length !== SLOTS;
    addLabel.hidden = state.photos.length >= SLOTS;
  }

  const addLabel = el('label', 'admin-primary quiz-admin-file', 'Tambah foto');
  const addInput = el('input');
  addInput.type = 'file';
  addInput.accept = 'image/jpeg,image/png,image/webp';
  addInput.multiple = true;
  addInput.addEventListener('change', async () => {
    const files = [...addInput.files];
    addInput.value = '';
    for (const f of files) {
      if (state.photos.length >= SLOTS) {
        say(`Maksimal ${SLOTS} foto hero.`, true);
        break;
      }
      try {
        say('Mengunggah foto…');
        state.photos.push(await upload(f));
        renderPhotos();
        say(`Foto ditambahkan (${state.photos.length}/${SLOTS}). Jangan lupa Simpan hero.`);
      } catch (e) {
        say(e.message, true);
      }
    }
  });
  addLabel.append(addInput);

  const save = el('button', 'admin-primary', 'Simpan hero');
  save.type = 'button';
  const reset = el('button', 'admin-secondary', 'Kembalikan ke foto contoh acak');
  reset.type = 'button';
  save.addEventListener('click', async () => {
    if (state.photos.length !== SLOTS) {
      say(`Pilih tepat ${SLOTS} foto sebelum menyimpan.`, true);
      return;
    }
    save.disabled = true;
    try {
      await api('/api/admin/hero', 'PUT', { photos: state.photos });
      say('Hero tersimpan. Buka beranda di tab baru untuk melihatnya.');
    } catch (e) {
      say(e.message, true);
    } finally {
      save.disabled = false;
    }
  });
  reset.addEventListener('click', async () => {
    if (!confirm('Kembalikan hero ke foto contoh acak? Pengaturan yang tersimpan akan dihapus.')) return;
    try {
      await api('/api/admin/hero', 'DELETE');
      await load();
      say('Hero dikembalikan ke foto contoh acak.');
    } catch (e) {
      say(e.message, true);
    }
  });

  const bar = el('div', 'quiz-admin-actions quiz-admin-save');
  bar.append(save, reset);
  root.append(
    status,
    list,
    addLabel,
    el(
      'p',
      'field-help',
      `Foto JPG, PNG, atau WebP maksimal 4 MB per file. Tepat ${SLOTS} foto; urutan menentukan giliran tampil (posisi 1 tampil di tengah saat halaman pertama dibuka).`
    ),
    bar
  );

  // Muat hero tersimpan dari server; kalau belum pernah disimpan, pakai 5 foto contoh acak (pickHeroPhotos) sebagai awalan.
  async function load() {
    const s = await api('/api/admin/session');
    if (!s.authenticated) return;
    state.csrf = s.csrf;
    const { hero } = await api('/api/admin/hero');
    if (hero) {
      state.photos = [...hero.photos];
      renderPhotos();
      say('Memuat hero tersimpan.');
      return;
    }
    try {
      const { pickHeroPhotos } = await import('/js/hero-slides.js');
      state.photos = pickHeroPhotos();
    } catch (_) {
      state.photos = [];
    }
    renderPhotos();
    say(
      'Belum ada hero tersimpan: yang tampil adalah salah satu kemungkinan foto contoh acak. Atur lalu Simpan hero.'
    );
  }
  load().catch((e) => say(e.message, true));
})();
