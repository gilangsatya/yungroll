// MVC: VIEW — logika dan tampilan di browser.
/* Dashboard admin ("Backstage"): daftar kamera, editor produk (dialog), upload foto, uji email, dan pantau order.
   Alurnya: cek sesi → ambil token CSRF → semua aksi tulis kirim header x-admin-csrf ke /api/admin/* (lihat src/routes/admin.js).
   Endpoint yang dipakai: products (daftar/simpan/arsip), upload (foto ke R2), email/config dan email/test, orders (verifikasi Midtrans dan kirim ulang receipt), logout.
   Editor kuis ada di admin-quiz.js. */
'use strict';
(() => {
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)],
    list = $('#productList'),
    form = $('#productForm'),
    modal = $('#editor');
  const MAX_PHOTO_BYTES = 4 * 1024 * 1024,
    PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const state = {
    csrf: '',
    products: [],
    current: null,
    cover: 'camera-fallback.svg',
    coverPreviewUrl: null,
    condition: [],
    pendingCondition: [],
    shots: [],
    pendingShots: [],
    coverFile: null,
    previewUrls: new Set()
  };
  const localHost = ['localhost', '127.0.0.1'].includes(location.hostname);
  const esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const url = (s) =>
    '/assets/' +
    String(s || 'camera-fallback.svg')
      .split('/')
      .map(encodeURIComponent)
      .join('/');
  const rp = (n) => 'Rp' + new Intl.NumberFormat('id-ID').format(n);
  // Pesan status kecil di bagian atas dashboard (contoh: "12 unit di database").
  function notice(s, err = false) {
    $('#adminStatus').textContent = s;
    $('#adminStatus').classList.toggle('error', err);
  }
  // Pesan status di dalam dialog editor kamera (sukses/error).
  function editorMessage(message, isError = true) {
    const el = $('#editorMessage');
    el.textContent = message;
    el.classList.toggle('is-error', Boolean(isError));
    el.classList.toggle('is-success', !isError);
  }
  // Bikin URL preview sementara buat file foto yang baru dipilih (belum diunggah ke server).
  function makePreview(file) {
    const preview = URL.createObjectURL(file);
    state.previewUrls.add(preview);
    return preview;
  }
  // Lepas satu URL preview biar nggak numpuk di memori browser.
  function releasePreview(preview) {
    if (!preview) return;
    try {
      URL.revokeObjectURL(preview);
    } catch {}
    state.previewUrls.delete(preview);
  }
  // Lepas semua URL preview yang masih nyangkut (dipanggil waktu dialog editor dibuka/ditutup).
  function clearPreviewUrls() {
    for (const preview of state.previewUrls) releasePreview(preview);
    state.coverPreviewUrl = null;
  }
  // Cek satu file foto sebelum diunggah: tipe harus JPG/PNG/WebP, ukuran maksimal 4 MB. String kosong = nggak ada masalah.
  function photoProblem(file) {
    if (!PHOTO_TYPES.has(file.type))
      return 'Foto wajib JPG, PNG, atau WebP. Foto HEIC perlu dikonversi ke JPEG.';
    if (!file.size) return 'File foto kosong atau tidak valid.';
    if (file.size > MAX_PHOTO_BYTES) return 'Ukuran tiap foto maksimal 4 MB.';
    return '';
  }
  // Format ukuran file jadi "1.23 MB".
  function bytesLabel(bytes) {
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  }
  // Pemanggil dasar /api/admin/*: nempelin token CSRF buat metode selain GET, redirect ke login kalau sesi habis (401).
  async function api(path, method = 'GET', body) {
    const opt = { method, headers: { Accept: 'application/json' }, cache: 'no-store' };
    if (method !== 'GET') opt.headers['X-Admin-CSRF'] = state.csrf;
    if (body !== undefined) {
      opt.headers['Content-Type'] = 'application/json';
      opt.body = JSON.stringify(body);
    }
    const r = await fetch(path, opt);
    let d;
    try {
      d = await r.json();
    } catch {
      throw Error('Respons server tidak valid.');
    }
    if (r.status === 401) {
      location.replace('/admin-login.html?reason=session');
      throw Error('Sesi admin berakhir. Masuk kembali.');
    }
    if (!r.ok) throw Error(d.error || 'Server error');
    return d;
  }
  // Unggah satu file foto ke R2 lewat /api/admin/upload, balikin nama object key-nya.
  async function upload(file) {
    const problem = photoProblem(file);
    if (problem) throw Error(problem);
    const r = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { 'Content-Type': file.type, 'X-Admin-CSRF': state.csrf },
      body: file
    });
    const d = await r.json();
    if (!r.ok) throw Error(d.error || 'Gagal mengunggah foto.');
    return d.img;
  }
  // Ambil daftar semua kamera dari server dan render ulang tabelnya.
  async function load() {
    notice('Sinkronisasi ke database D1…');
    const d = await api('/api/admin/products');
    state.products = d.products;
    render();
    const shown = d.products.filter((x) => x.published).length;
    const draft = d.products.length - shown;
    notice(
      `${d.products.length} unit di database · ${shown} terbit · ${draft} draft · ${new Date().toLocaleTimeString('id-ID')}`
    );
  }
  // Render tabel kamera: filter (status/draft/arsip) + pencarian teks, dan pasang tombol Edit/Hapus tiap barisnya.
  function render() {
    const p = state.products,
      q = $('#search').value.toLowerCase().trim(),
      filter = $('#filter').value;
    $('#countAll').textContent = p.length;
    $('#countReady').textContent = p.filter((x) => x.published && x.status === 'Ready').length;
    $('#countHold').textContent = p.filter((x) => x.published && x.status === 'On hold').length;
    $('#countSold').textContent = p.filter((x) => x.published && x.status === 'Sold').length;
    $('#countArchived').textContent = p.filter((x) => x.status === 'Sold').length;
    // Arsip = semua kamera berstatus Sold (tayang atau nggak); Draft = belum dipublikasikan, apa pun statusnya.
    const matchFilter = (x) =>
      filter === 'all'
        ? true
        : filter === 'draft'
          ? !x.published
          : filter === 'archive'
            ? x.status === 'Sold'
            : x.published && x.status === filter;
    const arr = p.filter(
      (x) => (x.brand + ' ' + x.model + ' ' + x.id).toLowerCase().includes(q) && matchFilter(x)
    );
    list.innerHTML =
      arr
        .map(
          (x) =>
            `<article class="inventory-item"><span class="item-img-box"><img class="item-img" src="${esc(url(x.img))}" alt=""></span><div class="item-info"><div class="item-head"><span class="item-brand">${esc(x.brand)}</span><span class="stock-pill ${!x.published ? 'draft' : x.status === 'Ready' ? 'ready' : x.status === 'On hold' ? 'hold' : x.status === 'Sold' ? 'sold' : ''}">${x.published ? 'Terbit · ' + esc(x.status) : 'DRAFT · ' + esc(x.status)}</span></div><h3>${esc(x.model)}</h3><small>${esc(x.id)} ${x.isDemo ? '· DATA DEMO' : ''}</small><strong>${rp(x.price)}</strong></div><div class="item-actions"><button class="item-edit" type="button" data-id="${esc(x.id)}">Edit</button><button class="admin-secondary item-delete" type="button" data-delete-id="${esc(x.id)}">Hapus</button></div></article>`
        )
        .join('') || '<p>Tidak ada kamera yang cocok.</p>';
    list
      .querySelectorAll('[data-id]')
      .forEach((b) => b.addEventListener('click', () => openEditor(b.dataset.id)));
    list.querySelectorAll('[data-delete-id]').forEach((b) =>
      b.addEventListener('click', async () => {
        const x = state.products.find((v) => v.id === b.dataset.deleteId);
        if (!x) return;
        if (
          !confirm(
            `Hapus permanen ${x.brand} ${x.model}? Tindakan ini tidak bisa dibatalkan. Foto di Storage (R2) tidak ikut terhapus otomatis.`
          )
        )
          return;
        b.disabled = true;
        try {
          await api('/api/admin/products/' + encodeURIComponent(x.id), 'DELETE');
          notice(`${x.brand} ${x.model} dihapus.`);
          await load();
        } catch (e) {
          notice(e.message, true);
          b.disabled = false;
        }
      })
    );
  }
  // Render daftar foto kondisi di dalam editor: yang sudah tersimpan + yang baru dipilih (preview, belum diunggah).
  function conditionField() {
    const el = $('#conditionPhotoList');
    const saved = state.condition.map(
      (img, i) =>
        `<div class="sample-admin-item"><img src="${esc(url(img))}" alt="Preview foto kondisi ${i + 1}"><div><strong>Kondisi ${i + 1}</strong><small>Foto tersimpan</small></div><button class="admin-secondary" type="button" data-remove-condition="${i}">Hapus</button></div>`
    );
    const pending = state.pendingCondition.map(
      (item, i) =>
        `<div class="sample-admin-item"><img src="${esc(item.previewUrl)}" alt="Preview file ${esc(item.file.name)}"><div><strong>Kondisi ${state.condition.length + i + 1}</strong><small>Preview · ${esc(item.file.name)} · ${bytesLabel(item.file.size)} · menunggu disimpan</small></div><button class="admin-secondary" type="button" data-remove-pending-condition="${i}">Hapus</button></div>`
    );
    el.innerHTML =
      [...saved, ...pending].join('') ||
      '<p class="admin-note">Belum ada foto kondisi. Pilih file untuk melihat preview sebelum menyimpan.</p>';
    el.querySelectorAll('[data-remove-condition]').forEach(
      (b) =>
        (b.onclick = () => {
          state.condition.splice(Number(b.dataset.removeCondition), 1);
          conditionField();
        })
    );
    el.querySelectorAll('[data-remove-pending-condition]').forEach(
      (b) =>
        (b.onclick = () => {
          const [item] = state.pendingCondition.splice(Number(b.dataset.removePendingCondition), 1);
          if (item) releasePreview(item.previewUrl);
          conditionField();
          editorMessage('Preview foto dihapus dari pilihan.', false);
        })
    );
  }
  // Sama kayak conditionField(), tapi buat daftar foto hasil foto kamera.
  function sampleField() {
    const el = $('#samplePhotoList');
    const saved = state.shots.map(
      (img, i) =>
        `<div class="sample-admin-item"><img src="${esc(url(img))}" alt="Preview hasil foto ${i + 1}"><div><strong>Hasil ${i + 1}</strong><small>Foto tersimpan</small></div><button class="admin-secondary" type="button" data-remove-sample="${i}">Hapus</button></div>`
    );
    const pending = state.pendingShots.map(
      (item, i) =>
        `<div class="sample-admin-item"><img src="${esc(item.previewUrl)}" alt="Preview file ${esc(item.file.name)}"><div><strong>Hasil ${state.shots.length + i + 1}</strong><small>Preview · ${esc(item.file.name)} · ${bytesLabel(item.file.size)} · menunggu disimpan</small></div><button class="admin-secondary" type="button" data-remove-pending-sample="${i}">Hapus</button></div>`
    );
    el.innerHTML =
      [...saved, ...pending].join('') ||
      '<p class="admin-note">Belum ada hasil foto kamera. Pilih file untuk melihat preview sebelum menyimpan.</p>';
    el.querySelectorAll('[data-remove-sample]').forEach(
      (b) =>
        (b.onclick = () => {
          state.shots.splice(Number(b.dataset.removeSample), 1);
          sampleField();
        })
    );
    el.querySelectorAll('[data-remove-pending-sample]').forEach(
      (b) =>
        (b.onclick = () => {
          const [item] = state.pendingShots.splice(Number(b.dataset.removePendingSample), 1);
          if (item) releasePreview(item.previewUrl);
          sampleField();
          editorMessage('Preview foto dihapus dari pilihan.', false);
        })
    );
  }
  // Buka dialog editor: id ada = edit kamera lama (isi form dari data lama), id kosong = tambah kamera baru (form kosong).
  function openEditor(id = null) {
    clearPreviewUrls();
    const p = state.products.find((x) => x.id === id);
    state.current = p || null;
    state.cover = p?.img || 'camera-fallback.svg';
    state.condition = (p?.conditionPhotos || []).filter(Boolean);
    state.pendingCondition = [];
    state.shots = [...(p?.shots || [])];
    state.pendingShots = [];
    state.coverFile = null;
    form.reset();
    $('#editorTitle').textContent = p ? 'Edit kamera' : 'Tambah kamera';
    ['brand', 'color', 'model', 'price', 'status', 'condition'].forEach((k) => {
      form.elements[k].value = p?.[k] ?? '';
    });
    form.elements.status.value = p?.status || 'Ready';
    form.elements.published.checked = p?.published || false;
    $('#preview').src = url(state.cover);
    $('#cameraPhoto').value = '';
    $('#conditionPhotoInput').value = '';
    $('#samplePhotoInput').value = '';
    editorMessage('Pilih foto untuk melihat preview. Foto baru diunggah ketika disimpan.', false);
    $('#saveProduct').disabled = false;
    $('#saveProduct').textContent = 'Simpan ke database';
    conditionField();
    sampleField();
    modal.showModal();
  }
  // Tutup dialog editor dan buang semua preview/perubahan yang belum disimpan.
  function close() {
    clearPreviewUrls();
    state.pendingShots = [];
    state.pendingCondition = [];
    state.coverFile = null;
    state.current = null;
    modal.close();
    form.reset();
  }
  $('#createProduct').onclick = () => openEditor();
  $('#closeEditor').onclick = close;
  $('#cancelEditor').onclick = close;
  $('#reload').onclick = load;
  $('#search').oninput = render;
  $('#filter').onchange = render;
  $('#cameraPhoto').addEventListener('change', () => {
    const input = $('#cameraPhoto'),
      file = input.files[0];
    if (!file) return;
    const problem = photoProblem(file);
    if (problem) {
      input.value = '';
      state.coverFile = null;
      releasePreview(state.coverPreviewUrl);
      state.coverPreviewUrl = null;
      $('#preview').src = url(state.cover);
      editorMessage(problem);
      return;
    }
    state.coverFile = file;
    releasePreview(state.coverPreviewUrl);
    state.coverPreviewUrl = makePreview(file);
    $('#preview').src = state.coverPreviewUrl;
    editorMessage(`Preview foto utama siap · ${bytesLabel(file.size)}. Foto diunggah saat disimpan.`, false);
  });
  $('#conditionPhotoInput').addEventListener('change', () => {
    const input = $('#conditionPhotoInput'),
      files = [...input.files];
    input.value = '';
    if (!files.length) return;
    const valid = [],
      rejected = [];
    for (const file of files) {
      const problem = photoProblem(file);
      if (problem) rejected.push(`${file.name}: ${problem}`);
      else valid.push(file);
    }
    if (state.condition.length + state.pendingCondition.length + valid.length > 4) {
      editorMessage('Maksimal 4 foto kondisi per kamera. Hapus foto yang tidak diperlukan terlebih dahulu.');
      return;
    }
    for (const file of valid) state.pendingCondition.push({ file, previewUrl: makePreview(file) });
    conditionField();
    if (rejected.length)
      editorMessage(
        `${valid.length} preview ditambahkan; ${rejected.length} file dilewati karena format atau ukuran tidak sesuai. ${rejected.slice(0, 2).join(' ')}`
      );
    else if (valid.length)
      editorMessage(`Preview ${valid.length} foto kondisi siap. Foto diunggah saat disimpan.`, false);
  });
  $('#samplePhotoInput').addEventListener('change', () => {
    const input = $('#samplePhotoInput'),
      files = [...input.files];
    input.value = '';
    if (!files.length) return;
    const valid = [],
      rejected = [];
    for (const file of files) {
      const problem = photoProblem(file);
      if (problem) rejected.push(`${file.name}: ${problem}`);
      else valid.push(file);
    }
    if (state.shots.length + state.pendingShots.length + valid.length > 6) {
      editorMessage('Maksimal 6 hasil foto per kamera. Hapus foto yang tidak diperlukan terlebih dahulu.');
      return;
    }
    for (const file of valid) state.pendingShots.push({ file, previewUrl: makePreview(file) });
    sampleField();
    if (rejected.length)
      editorMessage(
        `${valid.length} preview ditambahkan; ${rejected.length} file dilewati karena format atau ukuran tidak sesuai. ${rejected.slice(0, 2).join(' ')}`
      );
    else if (valid.length)
      editorMessage(`Preview ${valid.length} foto hasil siap. Foto diunggah saat disimpan.`, false);
  });
  // Simpan kamera: foto-foto yang masih "pending" diunggah dulu satu-satu ke R2, baru data kameranya dikirim (POST/PATCH).
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const btn = $('#saveProduct');
    btn.disabled = true;
    btn.textContent = 'Mengunggah foto…';
    editorMessage('');
    try {
      const cover = state.coverFile;
      if (cover) {
        state.cover = await upload(cover);
        state.coverFile = null;
        $('#cameraPhoto').value = '';
        releasePreview(state.coverPreviewUrl);
        state.coverPreviewUrl = null;
        $('#preview').src = url(state.cover);
      }
      while (state.pendingCondition.length) {
        const item = state.pendingCondition[0];
        const uploaded = await upload(item.file);
        state.condition.push(uploaded);
        state.pendingCondition.shift();
        releasePreview(item.previewUrl);
        conditionField();
      }
      while (state.pendingShots.length) {
        const item = state.pendingShots[0];
        const uploaded = await upload(item.file);
        state.shots.push(uploaded);
        state.pendingShots.shift();
        releasePreview(item.previewUrl);
        sampleField();
      }
      const payload = Object.fromEntries(new FormData(form).entries());
      payload.price = Number(payload.price);
      payload.published = form.elements.published.checked;
      payload.img = state.cover;
      payload.conditionPhotos = state.condition;
      payload.shots = state.shots;
      await api(
        state.current ? `/api/admin/products/${encodeURIComponent(state.current.id)}` : '/api/admin/products',
        state.current ? 'PATCH' : 'POST',
        payload
      );
      close();
      await load();
      notice(
        payload.published
          ? 'SUKSES: kamera terbit. Refresh halaman katalog untuk melihat perubahan.'
          : 'SUKSES: kamera disimpan sebagai draft; tidak tampil di katalog publik.'
      );
    } catch (e) {
      editorMessage(e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Simpan ke database';
    }
  });
  // Ambil daftar 100 pesanan terbaru buat tabel "Pesanan" di dashboard, pasang tombol Verifikasi dan Kirim Receipt tiap barisnya.
  // Pesanan ditampilkan sebagai kartu berbox: kepala (ID + lencana status), isi (produk, pembeli, total), kaki (aksi).
  // Lencana memakai kata biasa (Lunas, Menunggu bayar) dan warna sesuai arti; nilai mentah dari server tetap ada di atribut title.
  let orderCache = [],
    orderFilter = 'all';
  const orderPill = (text, tone, raw) =>
    `<span class="order-pill ${tone}"${raw ? ` title="${esc(raw)}"` : ''}>${esc(text)}</span>`;
  const orderStatusPill = (s) =>
    s === 'paid'
      ? orderPill('Lunas', 'is-ok', s)
      : s === 'pending'
        ? orderPill('Menunggu bayar', 'is-hold', s)
        : orderPill(s === 'failed' ? 'Gagal' : s || 'Tidak diketahui', 'is-error', s);
  const receiptPill = (s) => {
    const v = s || 'not_sent';
    return v === 'accepted'
      ? orderPill('Email diterima Resend', 'is-ok', v)
      : v === 'failed'
        ? orderPill('Email gagal', 'is-error', v)
        : v === 'sending'
          ? orderPill('Email dikirim', 'is-hold', v)
          : orderPill('Email belum dikirim', '', v);
  };
  const orderDate = (t) => {
    const d = t ? new Date(String(t).replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(String(t)) ? '' : 'Z')) : null;
    return d && !isNaN(d)
      ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(d)
      : '';
  };
  function renderOrders() {
    const all = orderCache,
      paid = all.filter((o) => o.status === 'paid'),
      pending = all.filter((o) => o.status === 'pending'),
      noMail = paid.filter((o) => o.receipt_status !== 'accepted');
    $('#orderStats').innerHTML = [
      ['Semua pesanan', all.length],
      ['Lunas', paid.length],
      ['Menunggu bayar', pending.length],
      ['Lunas, email belum terkirim', noMail.length]
    ]
      .map(([k, v]) => `<div><small>${k}</small><strong>${v}</strong></div>`)
      .join('');
    document.querySelectorAll('[data-order-filter]').forEach((b) => {
      const on = b.dataset.orderFilter === orderFilter;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    const list = orderFilter === 'paid' ? paid : orderFilter === 'pending' ? pending : all;
    $('#ordersList').innerHTML =
      list
        .map((o) => {
          const live = String(o.order_id).startsWith('YR-LIVE'),
            when = orderDate(o.created_at);
          return `<article class="order-card"><div class="order-head"><span class="order-id">${esc(o.order_id)}${when ? ` · ${esc(when)}` : ''}</span><span class="order-badges">${orderPill(live ? 'Live' : 'Sandbox', live ? 'is-env' : '', o.order_id)}${orderStatusPill(o.status)}${receiptPill(o.receipt_status)}</span></div><div class="order-body"><div><small>Produk</small><p>${esc(o.product_name || 'Uji Rp10.000')}</p></div><div><small>Pembeli</small><p>${esc(o.buyer_name || '-')}</p><p class="order-sub">${esc(o.buyer_email || 'Tidak ada email')}</p></div><div><small>Total</small><p class="order-total">${rp(o.amount)}</p></div></div>${o.kind === 'checkout' ? `<div class="order-foot"><button class="admin-secondary" type="button" data-verify="${esc(o.order_id)}">Verifikasi Midtrans &amp; cek receipt</button>${o.status === 'paid' ? `<button class="admin-secondary" type="button" data-receipt="${esc(o.order_id)}" data-email="${esc(o.buyer_email || '')}">Perbaiki email / kirim receipt</button>` : ''}</div>` : ''}</article>`;
        })
        .join('') || '<p class="admin-note">Tidak ada pesanan untuk filter ini.</p>';
    $('#ordersList')
      .querySelectorAll('[data-receipt]')
      .forEach((b) => (b.onclick = () => resend(b.dataset.receipt, b.dataset.email)));
    $('#ordersList')
      .querySelectorAll('[data-verify]')
      .forEach((b) => (b.onclick = () => verifyOrder(b.dataset.verify, b)));
  }
  document.querySelectorAll('[data-order-filter]').forEach((b) =>
    b.addEventListener('click', () => {
      orderFilter = b.dataset.orderFilter;
      renderOrders();
    })
  );
  async function loadOrders() {
    try {
      $('#ordersStatus').textContent = 'Memuat pesanan…';
      const d = await api('/api/admin/orders');
      orderCache = d.orders;
      $('#ordersStatus').textContent = `${d.orders.length} pesanan terbaru`;
      renderOrders();
    } catch (e) {
      $('#ordersStatus').textContent = e.message;
    }
  }
  // Minta server cek ulang status order ke Midtrans (dengan konfirmasi dulu); kalau ternyata lunas, receipt langsung diproses.
  async function verifyOrder(orderId, button) {
    if (
      !confirm(
        'Periksa status pembayaran order ' +
          orderId +
          ' langsung ke Midtrans Sandbox? Receipt hanya diproses jika lunas dan konfigurasi Resend siap.'
      )
    )
      return;
    button.disabled = true;
    $('#ordersStatus').textContent = 'Memverifikasi Midtrans...';
    try {
      const d = await api('/api/admin/orders/' + encodeURIComponent(orderId) + '/verify', 'POST', {});
      $('#ordersStatus').textContent =
        d.message + ' Receipt: ' + d.order.emailReceipt + (d.receiptMessage ? ' — ' + d.receiptMessage : '');
      await loadOrders();
    } catch (e) {
      $('#ordersStatus').textContent = 'GAGAL: ' + e.message;
    } finally {
      button.disabled = false;
    }
  }
  // Koreksi email pembeli (lewat 2 prompt konfirmasi) lalu kirim ulang receipt ke email yang baru.
  async function resend(orderId, prev) {
    const email = prompt(
      `Periksa alamat email untuk order ${orderId}. Lihat dashboard Resend sebelum mengirim ulang agar tidak dobel.`,
      prev
    );
    if (email === null) return;
    const confirmEmail = prompt('Ketik ULANG email tujuan untuk konfirmasi:');
    if (confirmEmail === null) return;
    if (
      !confirm(
        'Kirim receipt Sandbox ulang ke ' + email + '? Pastikan pembayaran status paid dan email benar.'
      )
    )
      return;
    try {
      const d = await api('/api/admin/orders/' + encodeURIComponent(orderId) + '/receipt', 'POST', {
        email,
        confirmEmail
      });
      alert('Status receipt: ' + d.receiptStatus + '. ' + d.message);
      await loadOrders();
    } catch (e) {
      alert(e.message);
    }
  }
  // Cek status konfigurasi email receipt (siap/belum) dan tampilin di dashboard; tombol kirim tes dinyalakan kalau sudah siap.
  async function updateEmailConfig() {
    const display = $('#emailConfigStatus');
    if (!display) return;
    try {
      const d = await api('/api/admin/email/config');
      display.textContent = d.ready
        ? 'Konfigurasi lokal siap. Pengirim: ' +
          d.sender +
          (d.senderTestMode
            ? ' (TEST sender: hanya email akun Resend sendiri)'
            : ' (pastikan domain Verified di Resend)') +
          '. Status ini belum menjamin pengiriman berhasil.'
        : 'Email belum siap. Perlu: ' +
          d.missing.join(', ') +
          '. Isi SATU file .dev.vars, restart run.cmd, lalu cek ulang.';
      $('#sendTestEmail').disabled = !d.ready;
    } catch (e) {
      display.textContent = e.message;
      $('#sendTestEmail').disabled = true;
    }
  }
  $('#emailConfigRefresh').onclick = updateEmailConfig;
  $('#testEmailForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    const form = e.currentTarget;
    const email = form.elements.email.value.trim().toLowerCase(),
      confirmEmail = form.elements.confirmEmail.value.trim().toLowerCase();
    const notice = $('#testEmailMessage');
    if (email !== confirmEmail) {
      notice.textContent = 'Konfirmasi email berbeda. Periksa penulisan.';
      return;
    }
    $('#sendTestEmail').disabled = true;
    notice.textContent = 'Menghubungi Resend…';
    try {
      const d = await api('/api/admin/email/test', 'POST', { email, confirmEmail });
      notice.textContent = 'TEST: ' + d.message;
      form.reset();
    } catch (e) {
      notice.textContent = 'GAGAL: ' + e.message;
    } finally {
      await updateEmailConfig();
    }
  });
  $('#reloadOrders').onclick = loadOrders;
  const demoButton = $('#demoPublish');
  if (demoButton) {
    demoButton.hidden = !localHost;
    demoButton.onclick = async () => {
      if (!confirm('Tampilkan 1 kamera DEMO di katalog lokal? Foto dan harga hanya contoh; bukan stok asli.'))
        return;
      demoButton.disabled = true;
      try {
        const d = await api('/api/admin/demo/publish-one', 'POST', { productId: 'a620-silver-01' });
        await load();
        notice(d.message + ' Cek /shop.html di tab baru.');
      } catch (e) {
        notice('Tidak bisa terbitkan demo: ' + e.message, true);
      } finally {
        demoButton.disabled = false;
      }
    };
  }

  $('#logout').onclick = async () => {
    try {
      await api('/api/admin/logout', 'POST', {});
    } finally {
      location.replace('/admin-login.html');
    }
  };
  // Jalan begitu dashboard dibuka: cek sesi dulu (redirect ke login kalau belum), ambil token CSRF, baru muat semua data.
  (async () => {
    try {
      const r = await fetch('/api/admin/session', { cache: 'no-store' }),
        d = await r.json();
      if (!d.authenticated) return location.replace('/admin-login.html?reason=session');
      state.csrf = d.csrf;
      await load();
      await loadOrders();
      await updateEmailConfig();
    } catch (e) {
      notice('Tidak dapat memuat admin: ' + e.message, true);
    }
  })();
  // Menu samping: dashboard menampilkan satu panel dalam satu waktu (menu di kiri seperti rancangan Figma).
  // Pilihan panel disimpan di hash URL (#kamera, #pesanan, ...), jadi tautan lama seperti #mailTestHeading tetap membuka panel yang benar.
  (() => {
    const buttons = $$('[data-panel-target]'),
      panels = $$('[data-panel]'),
      names = buttons.map((b) => b.dataset.panelTarget);
    if (!buttons.length) return;
    // Tampilkan panel bernama `name`, sembunyikan yang lain, dan tandai tombol menu yang aktif.
    function show(name, remember = true) {
      if (!names.includes(name)) name = names[0];
      panels.forEach((p) => {
        p.hidden = p.dataset.panel !== name;
      });
      buttons.forEach((b) => {
        const on = b.dataset.panelTarget === name;
        b.classList.toggle('is-active', on);
        if (on) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
      });
      if (remember) history.replaceState(null, '', '#' + name);
    }
    // Baca hash: nama panel langsung, atau id elemen di dalam panel (tautan lama).
    function fromHash() {
      const id = decodeURIComponent(location.hash.slice(1));
      if (names.includes(id)) return show(id, false);
      const el = id ? document.getElementById(id) : null,
        panel = el && el.closest('[data-panel]');
      if (!panel) return show(names[0], false);
      show(panel.dataset.panel, false);
      el.scrollIntoView();
    }
    buttons.forEach((b) => b.addEventListener('click', () => show(b.dataset.panelTarget)));
    window.addEventListener('hashchange', fromHash);
    fromHash();
  })();
})();
