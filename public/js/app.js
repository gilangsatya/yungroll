// MVC: VIEW — logika dan tampilan di browser.
// YUNGROLL: logika toko (katalog, detail, rental, pencarian, checkout Midtrans). Efek tampilan ada di js/effects/, peta lengkap di docs/CODE_MAP.md.
// File ini satu fungsi besar (IIFE) yang dibagi jadi 9 bagian bernomor "=====". Cari nomor bagiannya buat nemu fitur.
(() => {
  'use strict';
  // ===== 1. ALAT KECIL: pemilih elemen $ dan $$, format rupiah, esc() buat amankan teks, alamat gambar =====
  const $ = (q, root = document) => root.querySelector(q),
    $$ = (q, root = document) => [...root.querySelectorAll(q)];
  const products = window.YR_PRODUCTS || [],
    rentals = window.YR_RENTALS || [];
  const rupiah = (n) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(
      n
    );
  const esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const image = (name) => 'assets/' + encodeURIComponent(name).replace(/%2F/gi, '/');
  const params = new URLSearchParams(location.search);
  const goHome = 'index.html';
  $$('.wordmark').forEach((a) => {
    if (a.closest('.footer')) return;
    a.href = goHome;
  });
  // Di semua desain, navigasi dijaga sama dengan beranda yang dipilih.
  $$('.nav-main a').forEach((a) => {
    if (a.classList.contains('active')) a.setAttribute('aria-current', 'page');
  });
  // ===== 2. NAVBAR: menu HP (buka/tutup, tombol Esc) dan toast (pemberitahuan singkat) =====
  const mobile = $('[data-mobile-toggle]'),
    mainNav = $('#mainNav');
  const closeMobileMenu = () => {
    mobile?.setAttribute('aria-expanded', 'false');
    mainNav?.classList.remove('is-open');
  };
  mobile?.addEventListener('click', () => {
    const open = mobile.getAttribute('aria-expanded') === 'true';
    mobile.setAttribute('aria-expanded', String(!open));
    mainNav?.classList.toggle('is-open', !open);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMobileMenu();
  });
  document.addEventListener('click', (e) => {
    if (mainNav?.classList.contains('is-open') && !e.target.closest('.navbar')) closeMobileMenu();
  });
  function toast(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(window._yrToast);
    window._yrToast = setTimeout(() => el.classList.remove('is-visible'), 3600);
  }
  // Akun pengunjung (login Google): tautan kecil di navbar. Mencari kamera tidak perlu login, tetapi membeli WAJIB login (SRS Revisi 6).
  // Kalau login Google belum disetel di server, tautan tidak ditambahkan.
  const meReady = fetch('/api/me', { credentials: 'same-origin' })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  meReady.then((me) => {
    const tools = $('.nav-tools');
    if (!tools || !me || (!me.user && !me.googleEnabled)) return;
    const a = document.createElement('a');
    a.className = 'nav-account';
    if (me.user) {
      a.href = 'orders.html';
      const namaDepan = me.user.name.split(' ')[0] || 'Akun';
      a.setAttribute('aria-label', 'My orders — ' + me.user.name);
      if (me.user.picture) {
        // Foto profil Google (bulat). Kalau gagal dimuat, kembali ke nama depan supaya navbar tetap terbaca.
        a.classList.add('nav-account--photo');
        const foto = document.createElement('img');
        foto.className = 'nav-account-photo';
        foto.src = me.user.picture;
        foto.alt = '';
        foto.width = 28;
        foto.height = 28;
        foto.onerror = () => {
          a.classList.remove('nav-account--photo');
          a.textContent = namaDepan;
        };
        a.appendChild(foto);
      } else {
        a.textContent = namaDepan;
      }
    } else {
      // Belum login: tombolnya cuma ikon orang (bukan pil warna) biar gak lebih menonjol dari logo, mengikuti gaya Apple.
      a.href = '/api/auth/google/start?return=' + encodeURIComponent(location.pathname + location.search);
      a.classList.add('nav-account--cta');
      a.title = 'Masuk dengan Google';
      a.innerHTML =
        '<svg aria-hidden="true" focusable="false" height="20" viewBox="0 0 24 24" width="20"><circle cx="12" cy="8" fill="none" r="3.6" stroke="currentColor" stroke-width="1.8"></circle><path d="M5 20c1.2-3.6 4-5.4 7-5.4s5.8 1.8 7 5.4" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"></path></svg>';
      a.setAttribute('aria-label', 'Masuk dengan Google');
    }
    tools.prepend(a);
  });
  if (params.get('login') === 'gagal')
    toast(
      'Masuk dengan Google gagal atau dibatalkan. Coba lagi dari ikon akun, atau lanjut melihat katalog.'
    );
  // Tautan WhatsApp di footer: tampil cuma kalau nomor admin valid (window.YR_WA dari server).
  const waFooter = $('[data-wa-link]');
  if (waFooter && /^[0-9]{8,15}$/.test(String(window.YR_WA || ''))) {
    waFooter.href = 'https://wa.me/' + window.YR_WA;
    waFooter.hidden = false;
  }
  // ===== 3. PENCARIAN GLOBAL: kotak cari di navbar menyaring window.YR_PRODUCTS (data dari /data.js) =====
  const searchModal = $('#site-search');
  $$('[data-search-open]').forEach((el) =>
    el.addEventListener('click', () => {
      if (!searchModal) return;
      searchModal.showModal();
      $('#global-search-input')?.focus();
    })
  );
  $('[data-close-modal]')?.addEventListener('click', () => searchModal?.close());
  searchModal?.addEventListener('click', (e) => {
    if (e.target === searchModal) searchModal.close();
  });
  $('#global-search-input')?.addEventListener('input', (e) => {
    const raw = e.target.value.trim(),
      q = raw.toLowerCase(),
      box = $('#global-suggestions');
    // Kata kunci kosong: petunjuk awal. Kata kunci ada tapi tidak cocok: pesan tanpa hasil dengan jalan keluar.
    if (!q) {
      box.innerHTML = '<p>Masukkan nama merek atau model untuk melihat saran kamera.</p>';
      return;
    }
    const matches = products.filter((p) => (p.brand + ' ' + p.model).toLowerCase().includes(q)).slice(0, 5);
    if (!matches.length) {
      const msg = document.createElement('p');
      msg.textContent = `Tidak ada kamera yang cocok untuk “${raw}”.`;
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'v3-btn v3-btn-ghost';
      edit.textContent = 'Ubah kata kunci';
      edit.addEventListener('click', () => {
        e.target.focus();
        e.target.select();
      });
      const all = document.createElement('a');
      all.href = 'shop.html';
      all.textContent = 'Lihat semua kamera';
      box.replaceChildren(msg, edit, all);
      return;
    }
    box.innerHTML = matches
      .map(
        (p) =>
          `<a href="camera.html?id=${encodeURIComponent(p.id)}"><img src="${image(p.img)}" alt=""><span>${esc(p.brand)} ${esc(p.model)}</span><b>→</b></a>`
      )
      .join('');
  });
  // ===== 4. KATALOG: pil filter, kartu produk, pencarian dan urutan (beranda dan halaman katalog) =====
  // Kartu tanpa kotak: foto di atas putih, di bawahnya label unit, nama, harga, dan status (teks kecil bertitik warna).
  const uniq = (arr, k) =>
    [...new Set(arr.map((p) => p[k]).filter(Boolean))].sort((x, y) => String(x).localeCompare(String(y)));
  /* Pil filter (merek/warna) dibuat dari data unit; cuma satu yang aktif, 'all' = semua. */
  function pills(node, values, all, onPick) {
    if (!node) return { ok: () => true, reset() {}, set() {}, value: () => 'all' };
    let cur = 'all';
    node.hidden = !values.length;
    const draw = () => {
      node.innerHTML = [['all', all], ...values.map((v) => [v, v])]
        .map(
          ([v, l]) =>
            `<button class="pill${cur === v ? ' active' : ''}" type="button" aria-pressed="${cur === v}" data-v="${esc(v)}">${esc(l)}</button>`
        )
        .join('');
    };
    draw();
    node.addEventListener('click', (e) => {
      const b = e.target.closest('.pill');
      if (!b) return;
      cur = b.dataset.v;
      draw();
      // draw() membuat tombol baru; fokus dikembalikan ke pil yang sama supaya pengguna keyboard tidak kehilangan posisi.
      node.querySelector('.pill.active')?.focus();
      onPick();
    });
    return {
      ok: (v) => cur === 'all' || String(v || '').toLowerCase() === cur.toLowerCase(),
      reset() {
        cur = 'all';
        draw();
      },
      // Pilih pil dari luar (mis. dipulihkan dari URL); nilai yang tidak dikenal diabaikan.
      set(v) {
        if (v === 'all' || values.includes(v)) {
          cur = v;
          draw();
        }
      },
      value: () => cur
    };
  }
  // Kotak "tidak ada hasil": kalimat singkat plus jalan keluar yang sesuai keadaan (ubah kata kunci dan/atau hapus filter).
  function emptyState(node, { query, filtered, onKeyword, onClear }) {
    const msg = document.createElement('p');
    msg.textContent = !products.length
      ? 'Belum ada kamera yang tayang.'
      : query
        ? `Tidak ada kamera yang cocok untuk “${query}”.`
        : 'Tidak ada kamera yang cocok.';
    const row = document.createElement('div');
    row.className = 'home-empty-actions';
    const add = (label, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'v3-btn v3-btn-ghost';
      b.textContent = label;
      b.addEventListener('click', fn);
      row.append(b);
    };
    if (query) add('Ubah kata kunci', onKeyword);
    if (filtered) add('Hapus filter', onClear);
    node.replaceChildren(msg, row);
  }
  // Unit contoh (isDemo) bukan stok sungguhan; labelnya dipakai kartu dan detail. Alur beli tetap bisa dicoba lewat Sandbox.
  const cardLabel = () => 'View details';
  const demoFlag = (p) => (p.isDemo ? '<span class="card-flag">Unit contoh</span>' : '');
  // Satu kartu produk (foto, merek+model, harga, penanda unit contoh, tombol detail).
  const productCard = (p) =>
    `<article class="item-card"><a class="item-art" href="camera.html?id=${encodeURIComponent(p.id)}" tabindex="-1" aria-hidden="true"><img src="${image(p.img)}" loading="lazy" alt=""></a><div class="card-data"><h3>${esc(p.brand)} ${esc(p.model)}</h3><span class="card-price">${rupiah(p.price)}</span>${demoFlag(p)}<a class="v3-box-btn card-cta" href="camera.html?id=${encodeURIComponent(p.id)}">${cardLabel(p)}<span class="visually-hidden"> ${esc(p.brand)} ${esc(p.model)}</span><svg aria-hidden="true" class="card-arrow" fill="none" height="14" viewBox="0 0 24 24" width="14"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg></a></div></article>`;
  // Render daftar kartu produk ke sebuah wadah (dipakai katalog mini beranda dan halaman shop).
  function mountProducts(node, arr) {
    if (node) node.innerHTML = arr.map(productCard).join('');
  }
  // Katalog mini di beranda: cari + filter merek/warna + urut harga (versi ringkas dari halaman shop penuh).
  const finder = $('#homeProducts');
  if (finder) {
    const search = $('#homeSearch'),
      sort = $('#homeSort');
    const fb = pills($('#homeBrandPills'), uniq(products, 'brand'), 'All brands', () => update()),
      fc = pills($('#homeColorPills'), uniq(products, 'color'), 'All colors', () => update());
    function update() {
      let a = products.filter(
        (p) =>
          fb.ok(p.brand) &&
          fc.ok(p.color) &&
          (p.brand + ' ' + p.model).toLowerCase().includes(search.value.trim().toLowerCase())
      );
      if (sort.value === 'low') a.sort((x, y) => x.price - y.price);
      if (sort.value === 'high') a.sort((x, y) => y.price - x.price);
      mountProducts(finder, a);
      if (!a.length)
        emptyState($('#homeEmpty'), {
          query: search.value.trim(),
          filtered: fb.value() !== 'all' || fc.value() !== 'all',
          onKeyword: () => {
            search.focus();
            search.select();
          },
          onClear: () => {
            fb.reset();
            fc.reset();
            update();
          }
        });
      $('#homeEmpty').hidden = a.length !== 0;
      $('#homeCount').textContent = `${a.length} kamera ditemukan`;
    }
    search.addEventListener('input', update);
    sort.addEventListener('change', update);
    update();
  }
  // Halaman katalog penuh (shop.html): sama kayak katalog mini, ditambah filter harga dan filter lanjutan yang bisa dibuka-tutup.
  const shop = $('#shopProducts');
  if (shop) {
    const search = $('#shopSearch'),
      price = $('#shopPrice'),
      sort = $('#shopSort');
    const fb = pills($('#shopBrandPills'), uniq(products, 'brand'), 'All brands', () => render()),
      fc = pills($('#shopColorPills'), uniq(products, 'color'), 'All colors', () => render());
    const filters = $('#advancedFilters');
    $('#moreFilters')?.addEventListener('click', () => {
      filters.hidden = !filters.hidden;
      $('#moreFilters').setAttribute('aria-expanded', String(!filters.hidden));
    });
    // Pilihan katalog disimpan di URL (search, brand, color, price, sort) dan dipulihkan saat halaman dibuka lagi,
    // mis. setelah kembali dari halaman detail. Nilai dari URL divalidasi, jadi nilai asing diabaikan.
    const PRICES = ['all', 'low', 'mid', 'high'],
      SORTS = ['default', 'low', 'high'];
    const query = params.get('search');
    if (query) search.value = query.slice(0, 80);
    fb.set(params.get('brand') || 'all');
    fc.set(params.get('color') || 'all');
    price.value = PRICES.includes(params.get('price')) ? params.get('price') : 'all';
    sort.value = SORTS.includes(params.get('sort')) ? params.get('sort') : 'default';
    if (price.value !== 'all' || sort.value !== 'default') {
      filters.hidden = false;
      $('#moreFilters')?.setAttribute('aria-expanded', 'true');
    }
    const syncUrl = () => {
      const u = new URL(location.href);
      const put = (k, v, none) => (v && v !== none ? u.searchParams.set(k, v) : u.searchParams.delete(k));
      put('search', search.value.trim(), '');
      put('brand', fb.value(), 'all');
      put('color', fc.value(), 'all');
      put('price', price.value, 'all');
      put('sort', sort.value, 'default');
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    };
    function render() {
      let arr = products.filter((p) => {
        const text = (p.brand + ' ' + p.model).toLowerCase(),
          q = search.value.trim().toLowerCase();
        return (
          (!q || text.includes(q)) &&
          fb.ok(p.brand) &&
          fc.ok(p.color) &&
          (price.value === 'all' ||
            (price.value === 'low' && p.price < 1700000) ||
            (price.value === 'mid' && p.price >= 1700000 && p.price <= 2000000) ||
            (price.value === 'high' && p.price > 2000000))
        );
      });
      if (sort.value === 'low') arr.sort((a, b) => a.price - b.price);
      if (sort.value === 'high') arr.sort((a, b) => b.price - a.price);
      mountProducts(shop, arr);
      $('#shopCount').textContent = `${arr.length} UNIT`;
      if (!arr.length)
        emptyState($('#shopEmpty'), {
          query: search.value.trim(),
          filtered: fb.value() !== 'all' || fc.value() !== 'all' || price.value !== 'all',
          onKeyword: () => {
            search.focus();
            search.select();
          },
          onClear: () => {
            fb.reset();
            fc.reset();
            price.value = 'all';
            render();
          }
        });
      $('#shopEmpty').hidden = !!arr.length;
      syncUrl();
    }
    [search, price, sort].forEach((n) => n.addEventListener('input', render));
    $('#resetShop')?.addEventListener('click', () => {
      search.value = '';
      price.value = 'all';
      sort.value = 'default';
      fb.reset();
      fc.reset();
      render();
    });
    render();
  }
  // ===== 5. GALERI: daftar foto contoh, carousel beranda, tembok galeri =====
  // Foto contoh hasil foto kamera digicam (assets/photos/). Ukurannya dicatat biar tembok galeri nggak geser waktu gambar baru muncul.
  const galleryPhotos = [
    {
      f: 'photos/hasil-19.jpeg',
      w: 1280,
      h: 960,
      label: 'Di antara tanaman',
      alt: 'Perempuan berbaju putih berdiri di halaman dengan semak hijau'
    },
    {
      f: 'photos/hasil-14.jpeg',
      w: 960,
      h: 1280,
      label: 'Suapan pertama',
      alt: 'Perempuan berkacamata menyuapkan makanan dengan garpu di depan dinding kuning'
    },
    {
      f: 'photos/hasil-20.jpeg',
      w: 960,
      h: 1280,
      label: 'Tepi laut',
      alt: 'Perempuan berbaju putih bersandar di batu tepi laut dengan langit berkabut'
    },
    {
      f: 'photos/hasil-23.jpeg',
      w: 960,
      h: 1280,
      label: 'Kucing di malam hari',
      alt: 'Kucing jingga diangkat seseorang pada malam hari'
    },
    {
      f: 'photos/hasil-12.jpeg',
      w: 1280,
      h: 960,
      label: 'Kucing jingga',
      alt: 'Kucing jingga berada di pelukan seseorang dalam cahaya hangat'
    },
    {
      f: 'photos/hasil-07.jpeg',
      w: 960,
      h: 1280,
      label: 'Meja kafe',
      alt: 'Perempuan berbaju hitam bertopang dagu di meja kafe dengan roti dan minuman hijau'
    },
    {
      f: 'photos/hasil-21.jpeg',
      w: 960,
      h: 1280,
      label: 'Dagu di tangan',
      alt: 'Perempuan berkacamata bertopang dagu di kafe bernuansa kuning'
    },
    {
      f: 'photos/hasil-22.jpeg',
      w: 1280,
      h: 960,
      label: 'Dinding foto',
      alt: 'Dinding penuh foto cetak di belakang lampu berkap putih'
    },
    {
      f: 'photos/hasil-24.jpeg',
      w: 1280,
      h: 960,
      label: 'Nasi dan lauk',
      alt: 'Sepiring nasi dengan lauk daging dan sayur di atas meja kuning'
    },
    {
      f: 'photos/hasil-16.jpeg',
      w: 960,
      h: 1280,
      label: 'Minuman hijau',
      alt: 'Perempuan berkacamata memegang minuman hijau di dapur kafe'
    },
    {
      f: 'photos/hasil-03.jpeg',
      w: 1280,
      h: 960,
      label: 'Kafe dan bola disko',
      alt: 'Sudut kafe dengan lampu gantung, bola disko, dan tanaman palem'
    },
    {
      f: 'photos/hasil-06.jpeg',
      w: 1280,
      h: 960,
      label: 'Dinding karang',
      alt: 'Perempuan berbaju putih berdiri di depan dinding karang keemasan'
    },
    {
      f: 'photos/hasil-15.jpeg',
      w: 1280,
      h: 960,
      label: 'Dinding kaca',
      alt: 'Pria berambut ikal berblazer kotak di depan dinding bata kaca'
    },
    {
      f: 'photos/hasil-17.jpeg',
      w: 960,
      h: 1280,
      label: 'Taman putih',
      alt: 'Perempuan berbaju putih berdiri di taman hijau dengan bunga kuning di tasnya'
    },
    {
      f: 'photos/hasil-05.jpeg',
      w: 960,
      h: 1280,
      label: 'Tanaman di cahaya hangat',
      alt: 'Pot tanaman berbentuk wajah di atas ubin putih dengan cahaya hangat di tirai'
    },
    {
      f: 'photos/hasil-10.jpeg',
      w: 1280,
      h: 960,
      label: 'Langit malam',
      alt: 'Perempuan berbaju putih berdiri di pantai di bawah langit senja yang gelap'
    },
    {
      f: 'photos/hasil-04.jpeg',
      w: 1280,
      h: 960,
      label: 'Potret di celah karang',
      alt: 'Potret dekat perempuan berbaju rajut biru muda di antara dinding karang'
    },
    {
      f: 'photos/hasil-13.jpeg',
      w: 1280,
      h: 960,
      label: 'Siluet senja',
      alt: 'Potret pria berbaju putih dengan wajah terang berlebih di depan langit senja yang gelap'
    },
    {
      f: 'photos/hasil-18.jpeg',
      w: 960,
      h: 1280,
      label: 'Pantai senja',
      alt: 'Seseorang menoleh di pantai dengan langit senja dan ombak di belakangnya'
    },
    {
      f: 'photos/hasil-09.jpeg',
      w: 1280,
      h: 960,
      label: 'Cahaya dari celah',
      alt: 'Perempuan menoleh ke samping di celah karang dengan cahaya terang di belakangnya'
    },
    {
      f: 'photos/hasil-08.jpeg',
      w: 1280,
      h: 960,
      label: 'Celah karang',
      alt: 'Perempuan membuka kedua telapak tangan di depan wajah di antara dua dinding karang'
    },
    {
      f: 'photos/hasil-02.jpeg',
      w: 1280,
      h: 960,
      label: 'Batu berlumut',
      alt: 'Perempuan duduk di batu berlumut di pantai dengan pondok beratap jerami di belakangnya'
    },
    {
      f: 'photos/hasil-11.jpeg',
      w: 1280,
      h: 960,
      label: 'Makan siang di kafe',
      alt: 'Pria berambut ikal duduk di depan kafe menyantap pizza di atas piring'
    }
  ];
  // Carousel "Bring into your lifestyle" di beranda: tiga segmen (kiri Landscapes, tengah Human interest, kanan Random things).
  // Tiap segmen punya foto sendiri yang berganti bergantian, dan tiap foto diberi label. Kategori per foto ada di photoCat.
  const photoCat = {
    'photos/hasil-02.jpeg': 'landscape',
    'photos/hasil-10.jpeg': 'landscape',
    'photos/hasil-18.jpeg': 'landscape',
    'photos/hasil-20.jpeg': 'landscape',
    'photos/hasil-04.jpeg': 'human',
    'photos/hasil-06.jpeg': 'human',
    'photos/hasil-08.jpeg': 'human',
    'photos/hasil-09.jpeg': 'human',
    'photos/hasil-13.jpeg': 'human',
    'photos/hasil-14.jpeg': 'human',
    'photos/hasil-15.jpeg': 'human',
    'photos/hasil-17.jpeg': 'human',
    'photos/hasil-19.jpeg': 'human',
    'photos/hasil-21.jpeg': 'human',
    'photos/hasil-03.jpeg': 'random',
    'photos/hasil-05.jpeg': 'random',
    'photos/hasil-07.jpeg': 'random',
    'photos/hasil-11.jpeg': 'random',
    'photos/hasil-12.jpeg': 'random',
    'photos/hasil-16.jpeg': 'random',
    'photos/hasil-22.jpeg': 'random',
    'photos/hasil-23.jpeg': 'random',
    'photos/hasil-24.jpeg': 'random'
  };
  const SEGMENTS = [
    { key: 'landscape', name: 'Landscapes' },
    { key: 'human', name: 'Human interest' },
    { key: 'random', name: 'Random things' }
  ];
  const homeRow = $('#homeGalleryRow');
  if (homeRow)
    homeRow.innerHTML = SEGMENTS.map((s) => {
      const list = galleryPhotos.filter((p) => photoCat[p.f] === s.key);
      return `<li class="v3-cslide v3-seg" aria-label="${esc(s.name)}"><div class="v3-seg-stack">${list
        .map(
          (p, i) =>
            `<figure class="v3-seg-photo${i === 0 ? ' is-on' : ''}"><img src="${image(p.f)}" width="${p.w}" height="${p.h}" loading="lazy" decoding="async" alt="${esc(p.alt)}"></figure>`
        )
        .join('')}</div></li>`;
    }).join('');
  // Ulasan pembeli di beranda: data window.YR_REVIEWS dari /data.js (diatur admin lewat dashboard). Bagiannya tetap sembunyi kalau belum ada ulasan tayang.
  const reviews = window.YR_REVIEWS || [],
    reviewBox = $('#reviewList');
  if (reviewBox && reviews.length) {
    reviewBox.innerHTML = reviews
      .map(
        (r) =>
          `<figure class="v3-review"><div aria-label="${Number(r.stars)} dari 5 bintang" class="v3-review-stars" role="img">${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</div><blockquote>${esc(r.body)}</blockquote><figcaption><strong>${esc(r.name)}</strong>${r.product ? `<span>${esc(r.product)}</span>` : ''}</figcaption></figure>`
      )
      .join('');
    $('#reviews').hidden = false;
  }
  // Kotak rental di beranda: satu foto unit rental yang gantian otomatis (4 detik), lengkap dengan nama dan harga per hari.
  const rentalImg = $('#rentalSlideImg'),
    rentalName = $('#rentalSlideName'),
    rentalPrice = $('#rentalSlidePrice'),
    rentalDots = $('#rentalDots');
  if (rentalImg && rentalName && rentalPrice && rentals.length) {
    let at = 0;
    if (rentalDots && rentals.length > 1) rentalDots.innerHTML = rentals.map(() => '<span></span>').join('');
    const show = () => {
      const u = rentals[at];
      rentalImg.src = image(u.img);
      rentalImg.alt = 'Foto ' + u.brand + ' ' + u.model;
      rentalName.textContent = u.brand + ' ' + u.model;
      rentalPrice.textContent = rupiah(u.rate) + ' / hari';
      if (rentalDots) [...rentalDots.children].forEach((d, i) => d.classList.toggle('is-on', i === at));
    };
    show();
    if (rentals.length > 1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      setInterval(() => {
        if (document.hidden) return;
        rentalImg.classList.add('is-swap');
        setTimeout(() => {
          at = (at + 1) % rentals.length;
          show();
          rentalImg.classList.remove('is-swap');
        }, 250);
      }, 4000);
  }
  // ===== 6. RENTAL: daftar unit rental, cuma informasi (pengajuan lewat WhatsApp ada di js/rent-request.js) =====
  // Ketersediaan rental dikonfirmasi manual, jadi nggak ada kalender tanggal palsu.
  const rentGrid = $('#rentalProducts');
  if (rentGrid) {
    const search = $('#rentalSearch');
    const fb = pills($('#rentBrandPills'), uniq(rentals, 'brand'), 'All brands', () => render());
    function render() {
      const r = rentals.filter(
        (p) =>
          fb.ok(p.brand) &&
          (p.brand + ' ' + p.model).toLowerCase().includes((search?.value || '').toLowerCase())
      );
      rentGrid.innerHTML =
        r
          .map(
            (p) =>
              `<article class="rental-card"><div class="rental-card-img"><img src="${image(p.img)}" alt="Foto ${esc(p.brand)} ${esc(p.model)}"></div><div class="rental-card-text"><small>Rental, unit terpisah</small><h3>${esc(p.brand)} ${esc(p.model)}</h3><p>${rupiah(p.rate)} <span>/ hari · harga contoh</span></p><p class="rental-confirm">Ketersediaan dikonfirmasi admin</p>${p.shots?.length ? `<div class="rental-card-shots">${p.shots.map((f) => `<img src="${image(f)}" alt="Hasil foto ${esc(p.brand)} ${esc(p.model)}" loading="lazy" decoding="async">`).join('')}</div>` : ''}<a href="#reqTitle" class="outline-link" data-rent-pick="${esc(p.id)}">Ajukan sewa<span class="visually-hidden"> ${esc(p.brand)} ${esc(p.model)}</span></a></div></article>`
          )
          .join('') || '<p>Tidak ada kamera rental yang cocok.</p>';
    }
    search?.addEventListener('input', render);
    render();
  }
  // Tembok galeri penuh (gallery.html): semua foto contoh ditampilkan jadi grid, bisa diklik buat diperbesar.
  const wall = $('#galleryWall');
  if (wall)
    wall.innerHTML = galleryPhotos
      .map(
        (p, i) =>
          `<figure class="gallery-cell" data-label="${esc(p.label)}"><img src="${image(p.f)}" width="${p.w}" height="${p.h}" loading="lazy" decoding="async" alt="${esc(p.alt)}"></figure>`
      )
      .join('');
  // ===== 7. DETAIL KAMERA: info unit, foto kondisi, hasil foto kamera, lightbox =====
  // Galeri detail unit dan lightbox (tombol panah dan swipe di HP).
  let lightboxImages = [],
    lightboxAt = 0;
  const lightbox = $('#lightbox');
  const queryId = params.get('id');
  if ($('#productDetail')) {
    const p = products.find((v) => v.id === queryId),
      mount = $('#productDetail');
    if (!p) {
      mount.innerHTML =
        '<div class="not-found"><h1>Kamera tidak ditemukan.</h1><a href="shop.html">← Kembali ke katalog</a></div>';
      $$('.detail-gallery-section').forEach((e) => (e.hidden = true));
    } else {
      // Foto kondisi: hanya yang benar-benar diunggah admin. Slot kosong tidak ditampilkan sebagai gambar pengganti.
      const conditionNames = ['Bodi depan', 'Bodi atas', 'Bodi belakang', 'Layar dan tes fungsi'];
      const conditionReal = conditionNames
        .map((n, i) => ({ n, src: p.conditionPhotos?.[i] }))
        .filter((x) => x.src);
      // Thumbnail foto kondisi di bawah foto utama: hover, fokus, atau ketuk mengganti foto utama.
      const thumbsHtml = conditionReal
        .map(
          ({ n, src }) =>
            `<button type="button" class="detail-thumb" data-thumb-src="${image(src)}" aria-label="Lihat ${esc(n)}"><img src="${image(src)}" alt=""></button>`
        )
        .join('');
      // Status dan tindakan mengikuti aturan server (unitUnavailable di src/core.js): unit contoh tidak dijual,
      // unit terjual atau ditahan memberi jalan keluar ke katalog, dan hanya unit Ready yang punya tombol beli.
      const demo = !!p.isDemo,
        statusText = demo
          ? 'Unit contoh'
          : p.status === 'Ready'
            ? 'Tersedia'
            : p.status === 'Sold'
              ? 'Terjual'
              : esc(p.status),
        offNote = p.status === 'Sold' ? 'Unit ini sudah terjual.' : 'Unit ini sedang tidak tersedia.',
        action =
          p.status === 'Ready'
            ? `<a class="pill-dark full-cta" href="checkout.html?product=${encodeURIComponent(p.id)}">Beli unit ini →</a>${demo ? '<p class="detail-note">Unit contoh: foto dan harga hanya untuk tampilan, pembayaran hanya simulasi Sandbox.</p>' : ''}`
            : `<p class="detail-note">${offNote}</p><a class="v3-btn v3-btn-ghost detail-alt" href="shop.html">Lihat kamera lain di katalog</a>`;
      mount.innerHTML = `<div class="detail-media"><div class="detail-visual"><img src="${image(p.img)}" alt="Foto ${esc(p.brand)} ${esc(p.model)}"></div>${thumbsHtml ? `<div class="detail-thumbs" role="group" aria-label="Foto kondisi">${thumbsHtml}</div>` : ''}</div><div class="detail-info"><p class="eyebrow">Unit ${esc(p.id)}</p><h1>${esc(p.brand)}<br>${esc(p.model)}</h1><span class="status-detail" data-status="${demo ? 'Contoh' : esc(p.status)}">${statusText}</span><p class="detail-price">${rupiah(p.price)}</p><h2 class="condition-heading">Deskripsi kondisi</h2><p class="detail-condition">${esc(p.condition || 'Deskripsi kondisi belum ditambahkan.')}</p>${action}</div>`;
      const mainImg = mount.querySelector('.detail-visual img'),
        mainSrc = mainImg.getAttribute('src');
      let pickedSrc = null;
      const thumbsEl = mount.querySelector('.detail-thumbs');
      if (thumbsEl) {
        thumbsEl.addEventListener('mouseover', (e) => {
          const t = e.target.closest('.detail-thumb');
          if (t) mainImg.src = t.dataset.thumbSrc;
        });
        thumbsEl.addEventListener('focusin', (e) => {
          const t = e.target.closest('.detail-thumb');
          if (t) mainImg.src = t.dataset.thumbSrc;
        });
        thumbsEl.addEventListener('click', (e) => {
          const t = e.target.closest('.detail-thumb');
          if (!t) return;
          pickedSrc = t.dataset.thumbSrc;
          mainImg.src = pickedSrc;
          thumbsEl
            .querySelectorAll('.detail-thumb')
            .forEach((b) => b.setAttribute('aria-pressed', String(b === t)));
        });
        thumbsEl.addEventListener('mouseleave', () => {
          mainImg.src = pickedSrc || mainSrc;
        });
      }
      // Pembelian wajib login (SRS Revisi 6): untuk tamu, tombol Beli unit ini mengarah ke Masuk dengan Google lalu kembali ke
      // checkout unit yang sama, dan aturan itu dijelaskan di bawah tombol sebelum pengunjung menekannya.
      const buy = mount.querySelector('.full-cta');
      if (buy)
        meReady.then((me) => {
          if (!me || me.user) return;
          const hint = document.createElement('p');
          hint.className = 'detail-note';
          if (me.googleEnabled) {
            buy.href =
              '/api/auth/google/start?return=' + encodeURIComponent('/checkout.html?product=' + p.id);
            hint.textContent =
              'Membeli perlu masuk dengan Google. Setelah masuk, kamu kembali ke checkout unit ini.';
          } else
            hint.textContent = 'Login Google belum aktif di situs ini, jadi pembelian belum dapat dilakukan.';
          buy.after(hint);
        });
      $('#conditionGrid').innerHTML = conditionReal.length
        ? conditionReal
            .map(
              ({ n, src }) =>
                `<button type="button" class="condition-photo photo-open" data-photo-src="${image(src)}" aria-label="Perbesar foto ${n}"><img src="${image(src)}" alt="Foto kondisi ${n}"><span class="condition-caption">${n}</span></button>`
            )
            .join('')
        : `<p class="detail-note">${demo ? 'Unit contoh tidak memiliki foto kondisi.' : 'Foto kondisi unit ini belum diunggah.'}</p>`;
      $('#sampleGrid').innerHTML = p.shots
        .map(
          (name, i) =>
            `<button class="sample-photo photo-open" type="button" data-photo-src="${image(name)}" aria-label="Perbesar hasil foto ${i + 1}"><img src="${image(name)}" alt="Contoh hasil foto ${i + 1}"></button>`
        )
        .join('');
      lightboxImages = [...$$('.photo-open')].map((e) => e.dataset.photoSrc);
      $$('.photo-open').forEach((e, i) =>
        e.addEventListener('click', () => {
          lightboxAt = i;
          showLightbox();
          lightbox?.showModal();
        })
      );
    }
  }
  // Tampilin foto yang lagi aktif di lightbox beserta hitungan "2 / 8".
  function showLightbox() {
    const img = $('#lightboxImage');
    if (!img) return;
    img.src = lightboxImages[lightboxAt];
    $('#lightboxCount').textContent = `${lightboxAt + 1} / ${lightboxImages.length}`;
  }
  // Pindah ke foto berikutnya/sebelumnya di lightbox (delta +1 atau -1), muter balik ke awal/akhir kalau sampai ujung.
  function advance(delta) {
    if (!lightboxImages.length) return;
    lightboxAt = (lightboxAt + delta + lightboxImages.length) % lightboxImages.length;
    showLightbox();
  }
  $$('[data-lightbox-close]').forEach((b) => b.addEventListener('click', () => lightbox?.close()));
  $('[data-lightbox-next]')?.addEventListener('click', () => advance(1));
  $('[data-lightbox-prev]')?.addEventListener('click', () => advance(-1));
  document.addEventListener('keydown', (e) => {
    if (!lightbox?.open) return;
    if (e.key === 'ArrowRight') advance(1);
    if (e.key === 'ArrowLeft') advance(-1);
  });
  let touchX = 0;
  lightbox?.addEventListener(
    'touchstart',
    (e) => {
      touchX = e.changedTouches[0].screenX;
    },
    { passive: true }
  );
  lightbox?.addEventListener(
    'touchend',
    (e) => {
      const d = e.changedTouches[0].screenX - touchX;
      if (Math.abs(d) > 40) advance(d > 0 ? -1 : 1);
    },
    { passive: true }
  );
  // ===== 8. CHECKOUT (Midtrans). Urutannya: (a) cari wilayah → (b) hitung ongkir → (c) bayar → (d) cek status. Harga, ongkir, dan status lunas SELALU dari server; browser cuma kirim id produk dan id quote ongkir =====
  // Checkout cuma lewat Midtrans; callback di browser nggak pernah dianggap bukti bayar.
  const checkoutForm = $('#checkoutForm');
  if (checkoutForm) {
    const p = products.find((v) => v.id === params.get('product'));
    const card = $('#checkoutProduct'),
      subtotal = $('#summarySubtotal'),
      shipping = $('#summaryShipping'),
      total = $('#summaryTotal');
    const area = $('#areaSearch'),
      results = $('#areaList'),
      areaStatus = $('#areaStatus'),
      resultBox = $('#shippingResult'),
      getRates = $('#getRates');
    const payBtn = $('#payWithMidtrans'),
      message = $('#paymentStatus'),
      configMessage = $('#sandboxConfigStatus');
    let selectedArea = null,
      selectedRate = null,
      searchTimer = 0,
      searchSeq = 0,
      rateSeq = 0,
      working = false,
      sandboxReady = false,
      lastOrder = null,
      liveMode = false,
      modeName = 'Midtrans Sandbox';
    let cooldownUntil = 0,
      cooldownTimer = null;
    const lastOrderKey = 'yr-sandbox-last-order-v9-2';
    try {
      const stored = sessionStorage.getItem(lastOrderKey);
      if (/^[A-Za-z0-9_.~-]{1,50}$/.test(stored || '')) lastOrder = stored;
    } catch {}
    if (lastOrder) {
      const statusBtn = $('#checkPaymentStatus');
      if (statusBtn) {
        statusBtn.hidden = false;
        statusBtn.disabled = false;
      }
    }
    const endpoint = '/api/midtrans/config';
    // Unit boleh dibeli hanya jika Ready (aturan yang sama dengan server: unitUnavailable di src/core.js).
    // Unit contoh tetap lolos selama situs belum dibuka untuk pembelian nyata.
    const sellable = !!p && p.status === 'Ready';
    if (!sellable) {
      const why = !p
        ? 'Unit tidak ditemukan.'
        : p.status === 'Sold'
          ? 'Unit ini sudah terjual.'
          : 'Unit ini sedang tidak tersedia.';
      card.innerHTML = `<p>${why} <a href="shop.html">Lihat kamera lain di katalog.</a></p>`;
      getRates.disabled = true;
      checkoutForm.querySelectorAll('input, textarea').forEach((x) => (x.disabled = true));
    } else {
      card.innerHTML = `<div class="checkout-product"><img src="${image(p.img)}" alt="Unit kamera"><div><strong>${esc(p.brand)} ${esc(p.model)}</strong><span>1 UNIT KAMERA</span><a href="shop.html">Ganti kamera</a></div></div>`;
      subtotal.textContent = total.textContent = rupiah(p.price);
    }
    // Pembelian wajib login Google (SRS Revisi 6). Pembeli yang sudah masuk memakai token CSRF akunnya;
    // tamu melihat ajakan masuk dan formulir dikunci (server juga menolak ongkir/checkout untuk tamu).
    let visitorCsrf = '';
    meReady.then((me) => {
      if (me && me.user) {
        visitorCsrf = me.csrf || '';
        return;
      }
      if (!sellable) return;
      getRates.disabled = true;
      checkoutForm.querySelectorAll('input, textarea').forEach((x) => (x.disabled = true));
      const note = document.createElement('p');
      note.className = 'account-note';
      const failed = params.get('login') === 'gagal';
      note.textContent =
        me && me.googleEnabled
          ? failed
            ? 'Masuk dengan Google gagal atau dibatalkan. Coba masuk lagi untuk membeli unit ini.'
            : 'Masuk dengan Google dulu untuk membeli unit ini.'
          : 'Login Google belum diaktifkan di situs ini, jadi pembelian belum dapat dilakukan.';
      card.append(note);
      if (me && me.googleEnabled) {
        const a = document.createElement('a');
        a.className = 'v3-btn v3-btn-primary account-cta';
        a.textContent = failed ? 'Coba masuk lagi' : 'Masuk dengan Google';
        a.href =
          '/api/auth/google/start?return=' +
          encodeURIComponent('/checkout.html?product=' + encodeURIComponent(p.id));
        card.append(a);
        // Jalan kembali ke unit yang sama kalau pengunjung memilih tidak lanjut masuk.
        const back = document.createElement('a');
        back.className = 'v3-btn v3-btn-ghost account-cta';
        back.textContent = 'Kembali ke detail unit';
        back.href = 'camera.html?id=' + encodeURIComponent(p.id);
        card.append(back);
      }
    });
    // (pembantu) Baca balasan JSON server; error server diubah jadi pesan yang bisa ditampilkan
    async function apiJson(response) {
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json'))
        throw Error(
          'Server YUNGROLL tidak memberikan respons JSON. Buka website lewat server Wrangler/Cloudflare, jangan file://.'
        );
      const data = await response.json();
      if (!response.ok || data.success === false) {
        const err = new Error(data.error || `Kesalahan server HTTP ${response.status}`);
        err.reason = data.reason || '';
        err.retryAfterSec = Number(data.retryAfterSec) || 0;
        err.providerCode = data.code || '';
        throw err;
      }
      return data;
    }
    // Petunjuk di bawah tombol bayar menyebut langkah yang masih kurang, bukan kalimat tetap.
    const payHint = $('#payHint');
    // Validasi isian pembeli dengan pesan langsung di bawah kolom. Aturannya sama dengan server (validateBuyer di src/core.js):
    // nama hanya huruf dan spasi, nomor WhatsApp hanya angka, email wajib memakai @, konfirmasi email sama dengan email.
    const NAME_RE = /^\p{L}+(?: \p{L}+)*$/u,
      PHONE_RE = /^(?:62|0)8\d{8,11}$/,
      EMAIL_RE =
        /^[-a-zA-Z0-9.!#$%&'*+/=?^_`{|}~]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z]{2,})+$/;
    const fieldOf = (n) => checkoutForm.elements.namedItem(n);
    // Pesan kesalahan satu kolom; string kosong berarti kolom valid. Kolom yang masih kosong tidak diberi pesan (cukup tanda wajib isi).
    const buyerProblem = (n) => {
      const v = (fieldOf(n)?.value || '').trim();
      if (!v) return '';
      if (n === 'name')
        return v.length < 3
          ? 'Nama minimal 3 huruf.'
          : NAME_RE.test(v)
            ? ''
            : 'Nama hanya boleh huruf dan spasi, tanpa angka atau simbol.';
      if (n === 'phone') return PHONE_RE.test(v) ? '' : 'Nomor WhatsApp hanya angka, contoh 081234567890.';
      if (n === 'email')
        return EMAIL_RE.test(v.toLowerCase())
          ? ''
          : v.includes('@')
            ? 'Email belum lengkap. Contoh: nama@email.com.'
            : 'Email harus memakai @. Contoh: nama@email.com.';
      if (n === 'emailConfirm') {
        if (!EMAIL_RE.test(v.toLowerCase()))
          return v.includes('@')
            ? 'Konfirmasi email belum lengkap. Contoh: nama@email.com.'
            : 'Konfirmasi email harus memakai @. Contoh: nama@email.com.';
        return v.toLowerCase() === (fieldOf('email')?.value || '').trim().toLowerCase()
          ? ''
          : 'Konfirmasi email harus sama dengan email di atas.';
      }
      return '';
    };
    // Tampilkan pesan di bawah kolom (elemen kecil dibuat sekali) dan samakan dengan validasi bawaan browser.
    const showFieldProblem = (n) => {
      const field = fieldOf(n);
      if (!field) return;
      const msg = buyerProblem(n);
      field.setCustomValidity(msg);
      let note = field.parentElement.querySelector('.field-error');
      if (!note) {
        note = document.createElement('small');
        note.className = 'field-error';
        note.setAttribute('role', 'alert');
        field.id = field.id || 'buyer-' + n;
        note.id = field.id + '-error';
        field.setAttribute('aria-describedby', note.id);
        field.insertAdjacentElement('afterend', note);
      }
      note.textContent = msg;
      field.setAttribute('aria-invalid', msg ? 'true' : 'false');
    };
    // Nomor WhatsApp: karakter selain angka langsung dibuang saat mengetik atau menempel.
    fieldOf('phone')?.addEventListener('input', (e) => {
      const bersih = e.target.value.replace(/\D/g, '');
      if (bersih !== e.target.value) e.target.value = bersih;
    });
    for (const n of ['name', 'phone', 'email', 'emailConfirm'])
      fieldOf(n)?.addEventListener('input', () => {
        showFieldProblem(n);
        // Mengubah email memengaruhi pesan konfirmasi, begitu juga sebaliknya.
        if (n === 'email' && fieldOf('emailConfirm')?.value) showFieldProblem('emailConfirm');
      });
    // Cek semua field data pembeli udah valid dan email+konfirmasinya sama persis.
    const buyerReady = () => {
      const f = fieldOf;
      return (
        ['name', 'phone', 'email', 'emailConfirm', 'address'].every((n) => f(n)?.validity.valid) &&
        ['name', 'phone', 'email', 'emailConfirm'].every((n) => !buyerProblem(n))
      );
    };
    const payHintText = () => {
      if (!sellable) return 'Unit ini tidak bisa dibeli. Pilih unit lain dari katalog.';
      const missing = [];
      if (!buyerReady()) missing.push('data pembeli');
      if (!selectedArea) missing.push('wilayah tujuan');
      if (!selectedRate) missing.push('layanan pengiriman (tekan Cek ongkir)');
      if (missing.length) return `Belum lengkap: ${missing.join(' · ')}.`;
      return sandboxReady
        ? 'Semua siap. Periksa ringkasan pesanan, lalu bayar.'
        : 'Data lengkap. Menunggu koneksi Midtrans…';
    };
    // Nyala/matiin tombol Bayar sesuai kelengkapan data, lagi proses apa nggak, dan lagi cooldown apa nggak; sekalian update teks petunjuknya.
    const updateButtons = () => {
      const cooling = Date.now() < cooldownUntil;
      payBtn.disabled = working || cooling || !sandboxReady || !sellable || !selectedArea || !selectedRate;
      if (payHint && !working && !cooling) payHint.textContent = payHintText();
    };
    checkoutForm.addEventListener('input', updateButtons);
    updateButtons();
    // Pembeli yang login Google: nama dan email terisi otomatis dari akunnya (boleh diubah).
    meReady.then((me) => {
      if (!me?.user) return;
      const f = (n) => checkoutForm.elements.namedItem(n);
      for (const [n, v] of [
        ['name', me.user.name],
        ['email', me.user.email],
        ['emailConfirm', me.user.email]
      ])
        if (f(n) && !f(n).value) {
          f(n).value = v;
          showFieldProblem(n);
        }
      const help = $('#emailHelp');
      if (help)
        help.textContent =
          'Nama dan email terisi dari akun Google-mu (boleh diubah). Receipt dikirim ke email ini dan pesanan tercatat di halaman My Orders.';
      updateButtons();
    });
    // Kunci tombol Bayar sementara (hitung mundur) kalau server bilang kena rate limit, biar nggak diklik berulang-ulang.
    function setCooldown(seconds) {
      cooldownUntil = Date.now() + Math.min(3600, Math.max(1, Math.ceil(seconds))) * 1000;
      if (cooldownTimer) clearInterval(cooldownTimer);
      const tick = () => {
        const left = Math.ceil((cooldownUntil - Date.now()) / 1000);
        if (left <= 0) {
          clearInterval(cooldownTimer);
          cooldownTimer = null;
          cooldownUntil = 0;
          updateButtons();
          show('Batas percobaan sudah selesai. Boleh mencoba satu kali lagi.', 'payment-pending');
          return;
        }
        updateButtons();
        show(
          `Batas percobaan lokal. Jangan klik berulang; coba lagi dalam ${left} detik.`,
          'payment-pending'
        );
      };
      tick();
      cooldownTimer = setInterval(tick, 1000);
    }
    // Batalkan pilihan layanan ongkir yang sebelumnya dipilih (wilayah tujuannya tetap), total balik ke harga kamera doang.
    const resetRateOnly = () => {
      selectedRate = null;
      shipping.textContent = 'Belum dipilih';
      if (p) total.textContent = rupiah(p.price);
      updateButtons();
    };
    // Reset total: wilayah tujuan DAN pilihan ongkir sama-sama dibatalkan (dipanggil kalau pembeli ganti wilayah).
    const reset = () => {
      rateSeq++;
      selectedArea = null;
      results.hidden = true;
      resetRateOnly();
      resultBox.innerHTML = '<p>Ongkir perlu dihitung ulang setelah wilayah tujuan berubah.</p>';
    };
    // (pembantu) Muat Snap.js Midtrans (popup bayar), cuma dari alamat Midtrans yang diizinkan (Sandbox atau Production).
    async function loadSnap(clientKey, url) {
      if (window.snap?.pay) return;
      if (!/^https:\/\/app(\.sandbox)?\.midtrans\.com\/snap\/snap\.js$/.test(url))
        throw Error('URL Snap Midtrans tidak sesuai.');
      await new Promise((resolve, reject) => {
        const sc = document.createElement('script');
        sc.src = url;
        sc.setAttribute('data-client-key', clientKey);
        sc.onload = resolve;
        sc.onerror = () => reject(Error('Gagal memuat Snap.js. Periksa koneksi atau pemblokir script.'));
        document.head.append(sc);
      });
      if (!window.snap?.pay) throw Error('Snap.js tidak aktif. Periksa pengaturan browser.');
    }
    // Ambil konfigurasi Midtrans dari server (client key + Sandbox/Production) begitu halaman checkout dibuka, lalu siapin Snap.js.
    fetch(endpoint, { cache: 'no-store' })
      .then(apiJson)
      .then(async (cfg) => {
        if (!cfg.configured) {
          configMessage.textContent =
            'Midtrans belum terhubung. Isi MIDTRANS_CLIENT_KEY dan MIDTRANS_SERVER_KEY di .env, lalu restart server.';
          return;
        }
        // Sesuaikan teks UI dengan mode: Sandbox menampilkan penanda simulasi; Production netral.
        liveMode = !cfg.sandbox;
        const callout = $('.sandbox-callout'),
          sandboxTop = $('#sandboxTop'),
          head = $('#paymentPanel h2'),
          totalLabel = $('#checkoutSummary .summary-row.total span'),
          sandboxNote = $('#checkoutSummary > p'),
          notifHint = $('#whatsappConsentPanel .checkout-hint');
        if (liveMode) {
          modeName = 'Midtrans';
          if (callout) callout.hidden = true;
          if (sandboxTop) sandboxTop.hidden = true;
          if (head && head.lastChild) head.lastChild.textContent = ' Pembayaran';
          payBtn.textContent = 'Bayar dengan Midtrans';
          if (totalLabel) totalLabel.textContent = 'Total checkout';
          if (sandboxNote)
            sandboxNote.textContent =
              'Setelah pembayaran terverifikasi, pesanan diproses dan stok otomatis diperbarui.';
        } else {
          // Judul, tombol, dan label total dibuat netral (permintaan pemilik 3 Des 2026); kotak peringatan simulasi di bawah tetap tampil.
          modeName = 'Midtrans';
          if (callout) callout.hidden = false;
          if (sandboxTop) sandboxTop.hidden = false;
          if (head && head.lastChild) head.lastChild.textContent = ' Pembayaran';
          payBtn.textContent = 'Bayar dengan Midtrans';
          if (totalLabel) totalLabel.textContent = 'Total checkout';
          if (sandboxNote)
            sandboxNote.textContent =
              'Pembayaran Sandbox hanya simulasi. Belum ada pesanan nyata, perubahan stok, atau pengiriman otomatis.';
          if (notifHint)
            notifHint.innerHTML =
              'Email receipt Sandbox akan dikirim <strong>hanya jika</strong> pembayaran terverifikasi, domain email sudah diverifikasi, dan pengiriman email diaktifkan oleh admin. Tombol WhatsApp pada email membuka chat dengan nomor pesanan terisi; tidak mengirim pesan otomatis. Simpan Order ID jika email tidak diterima.';
        }
        let popupAvailable = true;
        try {
          await loadSnap(cfg.clientKey, cfg.snapScript);
        } catch {
          popupAvailable = false;
        }
        sandboxReady = true;
        configMessage.textContent = popupAvailable
          ? `Konfigurasi ${modeName} terbaca. Key baru akan diuji oleh Midtrans saat tombol pembayaran ditekan.`
          : `Konfigurasi ${modeName} terbaca, tetapi popup Snap.js tidak dapat dimuat. Jika token berhasil dibuat, gunakan tautan pembayaran alternatif.`;
        updateButtons();
      })
      .catch((e) => {
        configMessage.textContent = e.message;
      });
    // (a) Cari wilayah: ketik 5 angka kode pos (atau nama kecamatan sebagai cadangan) → GET /api/areas (Biteship) → pembeli
    // memilih satu hasil → provinsi, kota/kabupaten, dan kecamatan terisi otomatis (kolom baca-saja); kelurahan diisi pembeli.
    const areaName = $('#areaName');
    const placeFields = ['province', 'city', 'district'];
    const clearPlace = () =>
      placeFields.forEach((n) => {
        const el = checkoutForm.elements.namedItem(n);
        if (el) el.value = '';
      });
    // Kolom kode pos hanya menerima angka (maksimal 5); karakter lain dibuang saat mengetik atau menempel.
    area?.addEventListener('input', () => {
      const bersih = area.value.replace(/\D/g, '').slice(0, 5);
      if (bersih !== area.value) area.value = bersih;
    });
    $('#areaFallback')?.addEventListener('click', () => {
      const box = $('#areaNameBox');
      box.hidden = !box.hidden;
      if (!box.hidden) areaName.focus();
    });
    const startAreaSearch = (q, kind) => {
      reset();
      clearPlace();
      clearTimeout(searchTimer);
      const seq = ++searchSeq;
      if (kind === 'postal' ? q.length < 5 : q.length < 3) {
        areaStatus.textContent =
          kind === 'postal' ? 'Ketik 5 angka kode pos.' : 'Ketik minimal 3 huruf nama kecamatan.';
        return;
      }
      areaStatus.textContent = 'Mencari wilayah…';
      searchTimer = setTimeout(async () => {
        try {
          const data = await apiJson(await fetch('/api/areas?q=' + encodeURIComponent(q)));
          if (seq !== searchSeq) return;
          const arr = data.areas || [];
          results.innerHTML =
            arr
              .map(
                (a, i) =>
                  `<button type="button" data-area-index="${i}"><strong>${esc(a.name)}</strong><span>${esc(a.postalCode)}</span></button>`
              )
              .join('') ||
            '<p>Tidak ada wilayah cocok. Periksa kode pos, atau cari dengan nama kecamatan.</p>';
          results.hidden = false;
          $$('[data-area-index]', results).forEach((button) =>
            button.addEventListener('click', () => {
              selectedArea = arr[Number(button.dataset.areaIndex)];
              // Kode pos, provinsi, kota/kabupaten, dan kecamatan dari hasil pilihan; kelurahan tetap diisi pembeli.
              if (/^\d{5}$/.test(selectedArea.postalCode)) area.value = selectedArea.postalCode;
              const isi = {
                province: selectedArea.province,
                city: selectedArea.city,
                district: selectedArea.district
              };
              for (const n of placeFields) checkoutForm.elements.namedItem(n).value = isi[n] || '';
              results.hidden = true;
              areaStatus.textContent = `Wilayah terpilih · ${selectedArea.name}. Lengkapi kelurahan.`;
              checkoutForm.elements.namedItem('village')?.focus();
              resetRateOnly();
              resultBox.innerHTML = '<p>Pilih "Cek ongkir" untuk menampilkan layanan pengiriman.</p>';
            })
          );
          areaStatus.textContent = `${arr.length} wilayah ditemukan.`;
        } catch (e) {
          if (seq === searchSeq) {
            results.hidden = false;
            results.textContent = e.message;
            areaStatus.textContent = 'Gagal mencari area.';
          }
        }
      }, 360);
    };
    area?.addEventListener('input', () => startAreaSearch(area.value.trim(), 'postal'));
    areaName?.addEventListener('input', () => startAreaSearch(areaName.value.trim(), 'name'));
    // (b) Hitung ongkir: POST /api/shipping/rates cuma kirim id produk + id wilayah; server bikin quote ongkir yang berlaku 3 menit
    getRates?.addEventListener('click', async () => {
      if (!p) return;
      if (!visitorCsrf) {
        toast('Masuk dengan Google dulu untuk membeli unit ini.');
        return;
      }
      if (!selectedArea) {
        toast('Ketik kode pos lalu pilih wilayah dari hasilnya terlebih dahulu.');
        area.focus();
        return;
      }
      const seq = ++rateSeq;
      getRates.disabled = true;
      getRates.textContent = 'Sedang menghitung…';
      resetRateOnly();
      resultBox.innerHTML = '<p>Menghitung biaya pengiriman…</p>';
      try {
        const data = await apiJson(
          await fetch('/api/shipping/rates', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-visitor-csrf': visitorCsrf },
            body: JSON.stringify({ productId: p.id, destinationAreaId: selectedArea.id })
          })
        );
        if (seq !== rateSeq) return;
        const prices = data.pricing || [];
        if (!prices.length) {
          resultBox.innerHTML =
            '<p>Tidak ada layanan pengiriman yang tersedia untuk rute ini. Coba wilayah lain.</p>';
          return;
        }
        resultBox.innerHTML =
          `<p class="rate-source">${prices.length} PILIHAN PENGIRIMAN</p>` +
          prices
            .map(
              (r, i) =>
                `<label class="shipping-option"><input type="radio" name="shipping" value="${i}" ${i === 0 ? 'checked' : ''}><span><strong>${esc(r.courierName)} ${esc(r.serviceName)}</strong><small>${esc(r.duration || 'Estimasi belum tersedia')}</small></span><b>${rupiah(r.price)}</b></label>`
            )
            .join('') +
          '<p class="checkout-hint">Quote berlaku 3 menit. Periksa kembali jika kedaluwarsa.</p>';
        // Simpan pilihan layanan ongkir yang diklik, update tampilan ongkir dan total.
        const setRate = (i) => {
          selectedRate = prices[i];
          shipping.textContent = rupiah(selectedRate.price);
          total.textContent = rupiah(p.price + selectedRate.price);
          updateButtons();
        };
        setRate(0);
        $$('[name="shipping"]', resultBox).forEach((b) =>
          b.addEventListener('change', () => setRate(Number(b.value)))
        );
      } catch (e) {
        resultBox.innerHTML = `<p class="error-message">${esc(e.message)}</p>`;
      } finally {
        getRates.disabled = false;
        getRates.textContent = 'Segarkan ongkir';
      }
    });
    // (d) Status pembayaran: tampilkan pesan, lalu tanya server yang nanya ke Midtrans (browser nggak dipercaya)
    function show(text, style = '') {
      message.className = 'payment-status ' + style;
      message.textContent = text;
    }
    // (e) Toast "kamera berhasil dipesan" di tengah-bawah layar: baru muncul setelah server memverifikasi LUNAS ke Midtrans.
    // Sudah login → pindah ke halaman Pesanan; belum login → info detail order dikirim lewat email, lalu ke Beranda.
    let paidShown = false;
    async function showPaidPopup(orderId) {
      if (paidShown) return;
      paidShown = true;
      const me = await meReady;
      const loggedIn = Boolean(me && me.user);
      const dest = loggedIn ? 'orders.html' : '/';
      const box = document.createElement('div');
      box.className = 'paid-toast';
      box.setAttribute('role', 'status');
      box.setAttribute('aria-live', 'polite');
      const title = document.createElement('strong');
      title.textContent = 'Kamera berhasil dipesan';
      const text = document.createElement('span');
      text.textContent = loggedIn
        ? `Order ${orderId} sudah masuk ke halaman Pesanan. Kamu akan diarahkan sebentar lagi.`
        : `Detail order ${orderId} dikirim lewat email (cek Gmail kamu). Kamu akan diarahkan ke beranda sebentar lagi.`;
      const go = document.createElement('a');
      go.href = dest;
      go.className = 'paid-toast-link';
      go.textContent = loggedIn ? 'Lihat pesanan' : 'Ke beranda';
      box.append(title, text, go);
      document.body.append(box);
      requestAnimationFrame(() => box.classList.add('is-visible'));
      setTimeout(() => location.assign(dest), 5000);
    }
    // Tanya status terbaru ke server (yang nanya ke Midtrans); kalau lunas, tampilin pesan + info status receipt, lalu munculin popup berhasil.
    async function checkStatus(orderId) {
      show(`Memeriksa status langsung dari ${modeName}…`);
      try {
        const d = await apiJson(
          await fetch(`/api/midtrans/orders/${encodeURIComponent(orderId)}/status`, { cache: 'no-store' })
        );
        const st = d.order.status;
        if (st === 'paid') {
          const state = d.order.emailReceipt || 'not_sent';
          const detail = d.order.receiptMessage ? ` Detail email: ${d.order.receiptMessage}` : '';
          const note =
            state === 'accepted'
              ? ' Receipt diterima Resend (belum tentu masuk Inbox).'
              : state === 'failed'
                ? ` Email gagal. Cek Admin dan Resend sebelum mencoba ulang.${detail}`
                : state === 'sending'
                  ? ' Email sedang diproses.'
                  : ` Email belum terkirim.${detail || (d.emailReady === false ? ' Konfigurasi belum siap: ' + (d.emailMissing || []).join(', ') : ' Cek konfigurasi Resend dan alamat penerima di Admin.')}`;
          show(
            liveMode
              ? `Pembayaran terverifikasi: LUNAS. Order: ${orderId}.${note}`
              : `Pembayaran Sandbox terverifikasi: LUNAS. Order: ${orderId}. Ini bukan pembayaran nyata.${note}`,
            'payment-ok'
          );
          showPaidPopup(orderId);
        } else if (st === 'pending' || st === 'review')
          show(
            `Status pembayaran: ${st.toUpperCase()}. Order: ${orderId}. Coba cek lagi setelah menyelesaikan ${liveMode ? 'pembayaran' : 'simulasi'}.`,
            'payment-pending'
          );
        else show(`Status transaksi: ${st.toUpperCase()}. Order: ${orderId}.`, 'payment-pending');
      } catch (e) {
        show(`Status belum dapat diverifikasi: ${e.message}. Order: ${orderId}.`, 'payment-pending');
      }
    }
    // (c) Bayar: POST /api/midtrans/create-checkout → server bikin transaksi → buka popup Snap. Hasil popup BUKAN bukti lunas
    async function startPayment(route, body) {
      if (working || !sandboxReady) return;
      if (!visitorCsrf) {
        toast('Masuk dengan Google dulu untuk membeli unit ini.');
        return;
      }
      working = true;
      updateButtons();
      show('Meminta token pembayaran dari server…');
      try {
        const d = await apiJson(
          await fetch(route, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-visitor-csrf': visitorCsrf },
            body: JSON.stringify(body)
          })
        );
        lastOrder = d.orderId;
        try {
          sessionStorage.setItem(lastOrderKey, lastOrder);
        } catch {}
        const statusButton = $('#checkPaymentStatus');
        statusButton.hidden = false;
        statusButton.disabled = false;
        const alternative = $('#midtransRedirectFallback');
        if (alternative && /^https:\/\/app(\.sandbox)?\.midtrans\.com\//.test(d.redirectUrl || '')) {
          alternative.href = d.redirectUrl;
          alternative.hidden = false;
        }
        show(`Order: ${d.orderId} · ${rupiah(d.amount)}. Buka pilihan pembayaran…`);
        if (window.snap?.pay) {
          window.snap.pay(d.token, {
            onSuccess: () => checkStatus(d.orderId),
            onPending: () => checkStatus(d.orderId),
            onError: () =>
              show(
                `Jendela pembayaran mengalami masalah. Order: ${d.orderId}. Gunakan tautan alternatif atau Periksa status.`,
                'payment-pending'
              ),
            onClose: () =>
              show(
                `Jendela pembayaran ditutup. Jika pembayaran sudah dilakukan, periksa status order ${d.orderId}.`,
                'payment-pending'
              )
          });
        } else
          show(
            'Popup Snap.js tidak tersedia. Klik "Buka halaman pembayaran Midtrans" di bawah untuk melanjutkan pembayaran.',
            'payment-pending'
          );
      } catch (e) {
        if (e.retryAfterSec) {
          setCooldown(e.retryAfterSec);
        } else {
          show(e.message, 'payment-error');
        }
      } finally {
        working = false;
        updateButtons();
      }
    }
    $('#checkPaymentStatus')?.addEventListener('click', () => {
      if (lastOrder) checkStatus(lastOrder);
    });
    // Kirim form: validasi bawaan browser, email diketik dua kali, dan peringatan salah ketik domain (gmial.com → gmail.com)
    checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!p || !selectedArea || !selectedRate) {
        show('Pilih wilayah dan cek ongkir sebelum pembayaran.', 'payment-error');
        return;
      }
      if (!checkoutForm.reportValidity()) return;
      const fieldEmail = checkoutForm.elements.namedItem('email'),
        fieldConfirm = checkoutForm.elements.namedItem('emailConfirm');
      for (const n of ['name', 'phone', 'email', 'emailConfirm']) showFieldProblem(n);
      if (!checkoutForm.reportValidity()) return;
      const domain = fieldEmail.value.trim().toLowerCase().split('@')[1];
      const typo = {
        'gmial.com': 'gmail.com',
        'gamil.com': 'gmail.com',
        'gmail.co': 'gmail.com',
        'gmail.con': 'gmail.com',
        'yaho.com': 'yahoo.com',
        'yahoo.co': 'yahoo.com',
        'outlok.com': 'outlook.com'
      };
      if (
        typo[domain] &&
        !confirm(
          `Kamu menulis @${domain}. Apakah maksudnya @${typo[domain]}? Pilih Batal untuk memperbaiki, OK hanya jika alamat tadi memang benar.`
        )
      )
        return;
      const fd = new FormData(checkoutForm);
      startPayment('/api/midtrans/create-checkout', {
        productId: p.id,
        destinationAreaId: selectedArea.id,
        shippingQuoteId: selectedRate.quoteId,
        name: String(fd.get('name') || ''),
        phone: String(fd.get('phone') || ''),
        email: String(fd.get('email') || ''),
        emailConfirm: String(fd.get('emailConfirm') || ''),
        address: String(fd.get('address') || ''),
        postalCode: String(fd.get('postalCode') || ''),
        province: String(fd.get('province') || ''),
        city: String(fd.get('city') || ''),
        district: String(fd.get('district') || ''),
        village: String(fd.get('village') || ''),
        turnstileToken: window.yrTurnstileToken || ''
      });
    });
    // Anti-bot Cloudflare Turnstile: cuma dimuat kalau site key diatur di server
    fetch('/api/security/config', { cache: 'no-store' })
      .then((r) => r.json())
      .then((cfg) => {
        if (!cfg.turnstileEnabled || !cfg.siteKey) return;
        const mount = $('#turnstileMount');
        mount.hidden = false;
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.onload = () =>
          window.turnstile?.render(mount, {
            sitekey: cfg.siteKey,
            callback: (token) => {
              window.yrTurnstileToken = token;
            },
            'expired-callback': () => {
              window.yrTurnstileToken = '';
            }
          });
        document.head.appendChild(script);
      })
      .catch(() => {});
    updateButtons();
  }
  // ===== 9. EFEK MUNCUL SAAT SCROLL (versi ringan; efek utama ada di js/effects/scroll-reveal.js) =====
  // Efek muncul saat scroll dipasang bertahap dan menghormati pengaturan kurangi gerak.
  const reveals = $$(
    '.item-card,.section-top,.lower-split,.guide-preview,.hero-duo,.gallery-cell,.guide-block'
  );
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const en of entries)
          if (en.isIntersecting) {
            en.target.classList.add('visible');
            observer.unobserve(en.target);
          }
      },
      { threshold: 0.06 }
    );
    reveals.forEach((x) => {
      x.classList.add('reveal-on-scroll');
      observer.observe(x);
    });
  }
})();
