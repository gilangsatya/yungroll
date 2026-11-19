// MVC: VIEW — logika dan tampilan di browser.
'use strict';
/* Editor kuis "Bantu saya memilih kamera" di dashboard admin. Enak dipakai di HP (iPhone): kartu bertumpuk, tombol besar.
   Cuma pakai API admin yang sudah dijaga sesi + CSRF (/api/admin/quiz, /api/admin/upload). Nggak menyisipkan HTML mentah. */
(() => {
  const root = document.getElementById('quizAdmin');
  if (!root) return;
  const MAX_PHOTO_BYTES = 4 * 1024 * 1024,
    PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const TEXT_FIELDS = [
    ['title', 'Pertanyaan pembuka'],
    ['firstTime', 'Pilihan "baru pertama kali"'],
    ['experienced', 'Pilihan "sudah pernah"'],
    ['pickTitle', 'Judul pilih foto'],
    ['pickHint', 'Petunjuk pilih foto'],
    ['brandTitle', 'Judul pilih merek'],
    ['resultTitle', 'Judul hasil'],
    ['emptyText', 'Teks bila tidak ada unit cocok']
  ];
  const state = { csrf: '', products: [], brands: [], photos: [], texts: {}, defaults: null, saved: false };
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
  // Cek dan unggah satu foto kuis ke R2, balikin nama object key-nya.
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

  const brandInput = el('input');
  brandInput.type = 'text';
  brandInput.id = 'quizBrands';
  brandInput.autocomplete = 'off';
  brandInput.addEventListener('input', () => {
    state.brands = brandInput.value
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
    renderPhotos();
  });

  const list = el('div', 'quiz-admin-list');
  // Tukar posisi foto ke-i dengan tetangganya (d = -1 naik, +1 turun); dipakai tombol panah di tiap kartu.
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= state.photos.length) return;
    [state.photos[i], state.photos[j]] = [state.photos[j], state.photos[i]];
    renderPhotos();
  };

  // Satu kartu editor foto kuis: label, pilih merek, centang unit yang cocok, dan tombol naik/turun/ganti foto/hapus.
  function photoCard(p, i) {
    const card = el('article', 'quiz-admin-card');
    const img = el('img');
    img.src = url(p.src);
    img.alt = '';
    const fields = el('div', 'quiz-admin-fields');
    const lab = el('label', '', 'Label foto');
    const li = el('input');
    li.type = 'text';
    li.maxLength = 60;
    li.value = p.label;
    li.addEventListener('input', () => {
      p.label = li.value;
    });
    lab.append(li);
    const bl = el('label', '', 'Merek yang menghasilkan foto ini');
    const sel = el('select');
    sel.append(new Option('(tidak ditentukan)', ''));
    [...new Set([...state.brands, p.brand].filter(Boolean))].forEach((b) => sel.append(new Option(b, b)));
    sel.value = p.brand || '';
    sel.addEventListener('change', () => {
      p.brand = sel.value;
    });
    bl.append(sel);
    const prods = el('fieldset', 'quiz-admin-products');
    prods.append(el('legend', '', 'Unit yang menghasilkan foto ini (nilai paling tinggi)'));
    if (!state.products.length) prods.append(el('p', 'field-help', 'Belum ada unit di database.'));
    state.products.forEach((x) => {
      const row = el('label', 'quiz-admin-check');
      const cb = el('input');
      cb.type = 'checkbox';
      cb.checked = p.products.includes(x.id);
      cb.addEventListener('change', () => {
        p.products = cb.checked ? [...new Set([...p.products, x.id])] : p.products.filter((v) => v !== x.id);
      });
      row.append(cb, el('span', '', `${x.brand} ${x.model} · ${x.status}${x.published ? '' : ' · draft'}`));
      prods.append(row);
    });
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
        p.src = await upload(fi.files[0]);
        say('Foto diganti. Jangan lupa Simpan kuis.');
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
    fields.append(lab, bl, prods, actions);
    card.append(img, fields);
    return card;
  }
  // Render ulang semua kartu foto kuis sesuai urutan di state.photos.
  function renderPhotos() {
    list.replaceChildren(...state.photos.map(photoCard));
    if (!state.photos.length)
      list.append(
        el(
          'p',
          'field-help',
          'Belum ada foto. Tambahkan foto hasil jepretan di bawah. Tanpa foto, kuis tidak tampil di beranda.'
        )
      );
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
      if (state.photos.length >= 12) {
        say('Maksimal 12 foto kuis.', true);
        break;
      }
      try {
        say('Mengunggah foto…');
        const src = await upload(f);
        state.photos.push({
          id: 'p' + Date.now().toString(36) + state.photos.length,
          src,
          label: f.name.replace(/\.[^.]+$/, '').slice(0, 60) || 'Foto',
          brand: '',
          products: []
        });
        renderPhotos();
        say('Foto ditambahkan. Atur label, merek, dan unitnya, lalu Simpan kuis.');
      } catch (e) {
        say(e.message, true);
      }
    }
  });
  addLabel.append(addInput);

  const details = el('details', 'quiz-admin-texts');
  details.append(el('summary', '', 'Ubah teks kuis (opsional)'));
  const textInputs = {};
  TEXT_FIELDS.forEach(([key, label]) => {
    const l = el('label', '', label);
    const i = el('input');
    i.type = 'text';
    i.maxLength = 160;
    i.addEventListener('input', () => {
      state.texts[key] = i.value;
    });
    textInputs[key] = i;
    l.append(i);
    details.append(l);
  });

  const save = el('button', 'admin-primary', 'Simpan kuis');
  save.type = 'button';
  const reset = el('button', 'admin-secondary', 'Kembalikan ke contoh');
  reset.type = 'button';
  save.addEventListener('click', async () => {
    save.disabled = true;
    try {
      const texts = {};
      for (const [k] of TEXT_FIELDS) if ((state.texts[k] || '').trim()) texts[k] = state.texts[k].trim();
      await api('/api/admin/quiz', 'PUT', { brands: state.brands, photos: state.photos, texts });
      say('Kuis tersimpan. Buka beranda di tab baru untuk melihatnya.');
    } catch (e) {
      say(e.message, true);
    } finally {
      save.disabled = false;
    }
  });
  reset.addEventListener('click', async () => {
    if (!confirm('Kembalikan kuis ke data contoh bawaan? Pengaturan kuis yang tersimpan akan dihapus.'))
      return;
    try {
      await api('/api/admin/quiz', 'DELETE');
      await load();
      say('Kuis dikembalikan ke data contoh.');
    } catch (e) {
      say(e.message, true);
    }
  });

  const brandField = el('label', 'quiz-admin-brands', 'Daftar merek (pisahkan dengan koma, maksimal 8)');
  brandField.append(brandInput);
  const bar = el('div', 'quiz-admin-actions quiz-admin-save');
  bar.append(save, reset);
  root.append(
    status,
    brandField,
    list,
    addLabel,
    el(
      'p',
      'field-help',
      'Foto JPG, PNG, atau WebP maksimal 4 MB per file (foto HEIC dari iPhone perlu JPEG; Safari biasanya mengonversinya saat memilih). Maksimal 12 foto.'
    ),
    details,
    bar
  );

  // Isi semua state dan form editor dari data kuis (dari server atau data contoh), lalu render ulang kartunya.
  function fill(q) {
    state.brands = [...(q.brands || [])];
    state.photos = (q.photos || []).map((p) => ({
      id: p.id,
      src: p.src,
      label: p.label,
      brand: p.brand || '',
      products: [...(p.products || [])]
    }));
    state.texts = { ...(q.texts || {}) };
    brandInput.value = state.brands.join(', ');
    TEXT_FIELDS.forEach(([k]) => {
      textInputs[k].value = state.texts[k] || '';
    });
    renderPhotos();
  }
  // Muat kuis tersimpan dari server; kalau belum pernah disimpan, pakai data contoh dari quiz-data.js sebagai awalan.
  async function load() {
    const s = await api('/api/admin/session');
    if (!s.authenticated) return;
    state.csrf = s.csrf;
    state.products = (await api('/api/admin/products')).products || [];
    const { quiz } = await api('/api/admin/quiz');
    if (quiz) {
      fill(quiz);
      say('Memuat kuis tersimpan.');
      return;
    }
    if (!state.defaults) {
      try {
        state.defaults = (await import('/js/quiz-data.js')).default;
      } catch (_) {
        state.defaults = { brands: [], photos: [], texts: {} };
      }
    }
    fill(state.defaults);
    say('Belum ada kuis tersimpan: yang tampil adalah data contoh. Ubah lalu Simpan kuis.');
  }
  load().catch((e) => say(e.message, true));
})();
