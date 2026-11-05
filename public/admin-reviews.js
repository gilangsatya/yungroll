'use strict';
/* Pengelola ulasan pembeli di dashboard admin: tambah, ubah, sembunyikan/terbitkan, urutkan, hapus.
   Hanya memakai API admin yang dilindungi sesi + CSRF (/api/admin/reviews). Teks selalu lewat textContent (tanpa menyisipkan HTML). */
(() => {
  const root = document.getElementById('reviewAdmin');
  if (!root) return;
  const MAX_PHOTO_BYTES = 4 * 1024 * 1024,
    PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const state = { csrf: '', reviews: [], editing: '', photo: '' };
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const status = el('p', 'admin-status');
  status.setAttribute('role', 'status');
  const say = (text, isError = false) => {
    status.textContent = text;
    status.classList.toggle('error', isError);
  };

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
      /* respons bukan JSON */
    }
    if (!r.ok) throw Error(d.error || 'Permintaan gagal.');
    return d;
  }

  // Unggah satu foto review ke R2 lewat rute admin (sesi + CSRF); mengembalikan jalur foto.
  async function upload(file) {
    if (!PHOTO_TYPES.has(file.type)) throw Error('Foto wajib JPG, PNG, atau WebP.');
    if (!file.size || file.size > MAX_PHOTO_BYTES) throw Error('Foto kosong atau lebih dari 4 MB.');
    const r = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { 'Content-Type': file.type, 'X-Admin-CSRF': state.csrf },
      body: file
    });
    let d = {};
    try {
      d = await r.json();
    } catch (_) {
      /* respons bukan JSON */
    }
    if (!r.ok) throw Error(d.error || 'Gagal mengunggah foto.');
    return d.img;
  }

  // ---- Formulir tambah / ubah ----
  const form = el('form', 'review-admin-form');
  const field = (label, control, cls = '') => {
    const l = el('label', cls, label + ' ');
    l.append(control);
    return l;
  };
  const nameIn = el('input');
  nameIn.maxLength = 40;
  nameIn.required = true;
  nameIn.placeholder = 'Username pembeli, mis. @santi_a';
  const starsIn = el('select');
  for (let i = 5; i >= 1; i--) {
    const o = el('option', '', '★'.repeat(i) + '☆'.repeat(5 - i) + ` (${i})`);
    o.value = String(i);
    starsIn.append(o);
  }
  const productIn = el('input');
  productIn.maxLength = 60;
  productIn.placeholder = 'Unit yang dibeli (opsional), mis. Canon IXUS 145';
  const bodyIn = el('textarea');
  bodyIn.rows = 4;
  bodyIn.maxLength = 300;
  bodyIn.required = true;
  bodyIn.placeholder = 'Isi ulasan, 10–300 karakter.';
  const counter = el('small', 'field-help');
  const photoIn = el('input');
  photoIn.type = 'file';
  photoIn.accept = 'image/jpeg,image/png,image/webp';
  const photoInfo = el('small', 'field-help', 'Tanpa foto review.');
  const photoClear = el('button', 'admin-secondary', 'Hapus foto');
  photoClear.type = 'button';
  photoClear.hidden = true;
  const showPhoto = () => {
    photoInfo.textContent = state.photo ? 'Foto review terpasang: ' + state.photo : 'Tanpa foto review.';
    photoClear.hidden = !state.photo;
  };
  photoIn.addEventListener('change', async () => {
    if (!photoIn.files[0]) return;
    try {
      say('Mengunggah foto…');
      state.photo = await upload(photoIn.files[0]);
      say('Foto terunggah. Klik Simpan ulasan.');
    } catch (err) {
      say(err.message, true);
    }
    photoIn.value = '';
    showPhoto();
  });
  photoClear.addEventListener('click', () => {
    state.photo = '';
    showPhoto();
  });
  const pubIn = el('input');
  pubIn.type = 'checkbox';
  pubIn.checked = true;
  const pubLabel = el('label', 'public-toggle');
  pubLabel.append(pubIn, el('span', '', 'Tampilkan di beranda'));
  const save = el('button', 'admin-primary', 'Simpan ulasan');
  save.type = 'submit';
  const cancel = el('button', 'admin-secondary', 'Batal ubah');
  cancel.type = 'button';
  cancel.hidden = true;
  const updateCounter = () => {
    counter.textContent = `${bodyIn.value.length}/300 karakter`;
  };
  bodyIn.addEventListener('input', updateCounter);
  const row = el('div', 'fields two');
  row.append(field('Nama', nameIn), field('Bintang', starsIn));
  const actions = el('div', 'review-admin-actions');
  actions.append(save, cancel);
  const unitRow = el('div', 'fields');
  unitRow.append(field('Unit', productIn));
  form.append(
    row,
    unitRow,
    field('Isi ulasan', bodyIn, 'full-label'),
    counter,
    field('Foto review (screenshot ulasan, opsional)', photoIn, 'full-label'),
    photoInfo,
    photoClear,
    pubLabel,
    actions
  );

  function resetForm() {
    state.editing = '';
    form.reset();
    state.photo = '';
    showPhoto();
    pubIn.checked = true;
    save.textContent = 'Simpan ulasan';
    cancel.hidden = true;
    updateCounter();
  }
  function edit(r) {
    state.editing = r.id;
    nameIn.value = r.name;
    starsIn.value = String(r.stars);
    productIn.value = r.product;
    bodyIn.value = r.body;
    state.photo = r.photo || '';
    showPhoto();
    pubIn.checked = r.published;
    save.textContent = 'Perbarui ulasan';
    cancel.hidden = false;
    updateCounter();
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    nameIn.focus();
  }
  cancel.addEventListener('click', () => {
    resetForm();
    say('Pengubahan dibatalkan.');
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    save.disabled = true;
    const payload = {
      name: nameIn.value,
      stars: Number(starsIn.value),
      product: productIn.value,
      body: bodyIn.value,
      photo: state.photo,
      published: pubIn.checked
    };
    try {
      if (state.editing)
        await api('/api/admin/reviews/' + encodeURIComponent(state.editing), 'PATCH', payload);
      else await api('/api/admin/reviews', 'POST', payload);
      say(state.editing ? 'Ulasan diperbarui.' : 'Ulasan ditambahkan.');
      resetForm();
      await load();
    } catch (err) {
      say(err.message, true);
    } finally {
      save.disabled = false;
    }
  });

  // ---- Daftar ----
  const list = el('div', 'review-admin-list');
  async function move(i, d) {
    const j = i + d;
    if (j < 0 || j >= state.reviews.length) return;
    const ids = state.reviews.map((r) => r.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    try {
      state.reviews = (await api('/api/admin/reviews/order', 'POST', { ids })).reviews;
      render();
      say('Urutan disimpan.');
    } catch (err) {
      say(err.message, true);
    }
  }
  function card(r, i) {
    const c = el('article', 'review-admin-card' + (r.published ? '' : ' is-hidden'));
    const head = el('div', 'review-admin-head');
    head.append(
      el('strong', '', r.name),
      el('span', 'review-admin-stars', '★'.repeat(r.stars) + '☆'.repeat(5 - r.stars)),
      el('span', r.published ? 'admin-badge ok' : 'admin-badge', r.published ? 'Tampil' : 'Disembunyikan')
    );
    const mk = (text, fn, cls = 'admin-secondary', label) => {
      const b = el('button', cls, text);
      b.type = 'button';
      if (label) b.setAttribute('aria-label', label);
      b.addEventListener('click', fn);
      return b;
    };
    const up = mk('↑', () => move(i, -1), 'admin-secondary', 'Naikkan ulasan'),
      down = mk('↓', () => move(i, 1), 'admin-secondary', 'Turunkan ulasan');
    up.disabled = i === 0;
    down.disabled = i === state.reviews.length - 1;
    const act = el('div', 'review-admin-actions');
    act.append(
      up,
      down,
      mk('Ubah', () => edit(r)),
      mk(r.published ? 'Sembunyikan' : 'Tampilkan', async () => {
        try {
          await api('/api/admin/reviews/' + encodeURIComponent(r.id), 'PATCH', { published: !r.published });
          await load();
          say(r.published ? 'Ulasan disembunyikan.' : 'Ulasan ditampilkan.');
        } catch (err) {
          say(err.message, true);
        }
      }),
      mk(
        'Hapus',
        async () => {
          if (!confirm('Hapus ulasan dari ' + r.name + ' secara permanen?')) return;
          try {
            await api('/api/admin/reviews/' + encodeURIComponent(r.id), 'DELETE');
            await load();
            say('Ulasan dihapus.');
          } catch (err) {
            say(err.message, true);
          }
        },
        'admin-secondary review-admin-delete'
      )
    );
    c.append(
      head,
      el('p', 'review-admin-body', r.body),
      r.product
        ? el('small', 'field-help', 'Unit: ' + r.product)
        : el('small', 'field-help', 'Tanpa nama unit'),
      el('small', 'field-help', r.photo ? 'Foto review: ada' : 'Foto review: tidak ada'),
      act
    );
    return c;
  }
  function render() {
    list.replaceChildren(...state.reviews.map(card));
    if (!state.reviews.length)
      list.append(
        el(
          'p',
          'field-help',
          'Belum ada ulasan. Tambahkan lewat formulir di atas; beranda menyembunyikan bagian ulasan selama belum ada yang tampil.'
        )
      );
  }
  async function load() {
    const s = await api('/api/admin/session');
    if (!s.authenticated) return;
    state.csrf = s.csrf;
    state.reviews = (await api('/api/admin/reviews')).reviews;
    render();
  }
  root.append(
    status,
    form,
    el('h3', 'review-admin-title', 'Daftar ulasan'),
    list,
    el(
      'p',
      'field-help',
      'Maksimal 12 ulasan tampil di beranda, urut dari atas. Tulis hanya ulasan asli dari pembeli; jangan membuat ulasan palsu.'
    )
  );
  updateCounter();
  load().catch((e) => say(e.message, true));
})();
