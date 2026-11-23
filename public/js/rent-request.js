// MVC: VIEW — logika dan tampilan di browser.
/* Pengajuan rental: kalender pilih tanggal ambil/kembali → formulir → pesan WhatsApp siap kirim.
   Rental tetap cuma INFORMASI: nggak ada booking, pembayaran, atau data yang disimpan di server. Ketersediaan dikonfirmasi admin lewat WhatsApp.
   Nomor WhatsApp admin dari window.YR_WA (diisi worker dari YUNGROLL_WA_NUMBER, cuma kalau valid). */
(() => {
  const cal = document.getElementById('rentCal');
  const form = document.getElementById('rentForm');
  if (!cal || !form) return;

  const rentals = window.YR_RENTALS || [];
  const MONTHS = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember'
  ];
  const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  const MAX_MONTHS_AHEAD = 6;
  const pad = (n) => String(n).padStart(2, '0');
  // Ubah objek Date jadi kunci teks "2026-11-06" (dipakai buat nyimpen/bandingin tanggal di state).
  const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  // Kebalikan dari key(): ubah "2026-11-06" balik jadi objek Date.
  const parse = (k) => {
    const [y, m, d] = k.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  // Format tanggal buat ditampilkan ke pengguna, misal "6 Nov 2026".
  const pretty = (k) => {
    const d = parse(k);
    return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
  };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = key(today);

  let view = new Date(today.getFullYear(), today.getMonth(), 1);
  let start = '';
  let end = '';

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const fStart = form.elements.start;
  const fEnd = form.elements.end;
  const say = form.querySelector('[data-rent-msg]');
  // Tampilin pesan status (error warna merah, oke warna normal) di bawah formulir.
  const message = (text, bad) => {
    say.textContent = text;
    say.dataset.state = bad ? 'error' : 'ok';
  };

  // Gambar ulang kalender bulan yang lagi dibuka: tombol navigasi bulan, grid tanggal, dan tandai tanggal ambil/kembali yang dipilih.
  function draw() {
    cal.replaceChildren();
    const head = el('div', 'rent-cal-head');
    const prev = el('button', 'rent-cal-nav', '←');
    prev.type = 'button';
    prev.setAttribute('aria-label', 'Bulan sebelumnya');
    const next = el('button', 'rent-cal-nav', '→');
    next.type = 'button';
    next.setAttribute('aria-label', 'Bulan berikutnya');
    const first = new Date(today.getFullYear(), today.getMonth(), 1);
    const last = new Date(today.getFullYear(), today.getMonth() + MAX_MONTHS_AHEAD, 1);
    prev.disabled = view <= first;
    next.disabled = view >= last;
    prev.onclick = () => {
      view = new Date(view.getFullYear(), view.getMonth() - 1, 1);
      draw();
    };
    next.onclick = () => {
      view = new Date(view.getFullYear(), view.getMonth() + 1, 1);
      draw();
    };
    const title = el('strong', 'rent-cal-title', `${MONTHS[view.getMonth()]} ${view.getFullYear()}`);
    title.setAttribute('aria-live', 'polite');
    head.append(prev, title, next);

    const grid = el('div', 'rent-cal-grid');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', `Tanggal ${MONTHS[view.getMonth()]} ${view.getFullYear()}`);
    DAYS.forEach((d) => {
      const h = el('span', 'rent-cal-dow', d);
      h.setAttribute('aria-hidden', 'true');
      grid.append(h);
    });
    const offset = (new Date(view.getFullYear(), view.getMonth(), 1).getDay() + 6) % 7; // Senin = 0
    for (let i = 0; i < offset; i += 1) grid.append(el('span'));
    const total = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (let day = 1; day <= total; day += 1) {
      const d = new Date(view.getFullYear(), view.getMonth(), day);
      const k = key(d);
      const b = el('button', 'rent-cal-day', String(day));
      b.type = 'button';
      b.setAttribute('aria-label', `${day} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`);
      b.disabled = k < todayKey;
      if (k === todayKey) b.classList.add('is-today');
      if (start && k === start) b.classList.add('is-edge');
      if (end && k === end) b.classList.add('is-edge');
      if (start && end && k > start && k < end) b.classList.add('is-range');
      b.setAttribute('aria-pressed', String(k === start || k === end));
      b.onclick = () => {
        if (!start || end || k < start) {
          start = k;
          end = '';
        } else {
          end = k;
        }
        fStart.value = start ? pretty(start) : '';
        fEnd.value = end ? pretty(end) : '';
        message(end ? '' : 'Pilih tanggal kembali.', false);
        draw();
        cal
          .querySelector(`[aria-label="${day} ${MONTHS[d.getMonth()]} ${d.getFullYear()}"]`)
          ?.focus({ preventScroll: true });
      };
      grid.append(b);
    }
    cal.append(head, grid);
  }

  const select = form.elements.camera;
  rentals.forEach((r) => select.append(new Option(`${r.brand} ${r.model}`, `${r.brand} ${r.model}`)));

  // Kirim pengajuan: validasi semua isian dulu, baru susun teks pesan dan buka WhatsApp (nggak ada yang disimpan di server).
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.elements.name.value.trim();
    const phone = form.elements.phone.value.replace(/[^\d+]/g, '');
    if (!start || !end) return message('Pilih tanggal ambil dan tanggal kembali di kalender dulu.', true);
    if (!select.value) return message('Pilih kamera yang ingin disewa.', true);
    if (name.length < 2) return message('Isi nama kamu.', true);
    if (!/^\+?\d{9,15}$/.test(phone))
      return message('Isi nomor WhatsApp yang valid, contoh 0812xxxxxxx.', true);
    if (!form.elements.jogja.checked)
      return message(
        'Rental saat ini hanya untuk warga Yogyakarta. Centang jika kamu berada di Yogyakarta.',
        true
      );
    const wa = String(window.YR_WA || '');
    if (!/^62\d{9,13}$/.test(wa))
      return message('Kontak WhatsApp admin belum diatur. Coba lagi nanti.', true);
    const days = Math.max(1, Math.round((parse(end) - parse(start)) / 86400000)); // 1 hari = ambil hari ini, balik besoknya jam yang sama (bukan hitung tanggal inklusif)
    const note = form.elements.note.value.trim();
    const text = [
      'Halo Yungroll.',
      'saya mau mengajukan rental digicam',
      select.value,
      `Tanggal: ${pretty(start)} – ${pretty(end)} (${days} hari)`,
      `Nama: ${name}`,
      `WhatsApp: ${phone}`,
      'Lokasi: Yogyakarta',
      note ? `Catatan: ${note}` : '',
      '(Pengajuan dari website, menunggu konfirmasi ketersediaan.)'
    ]
      .filter(Boolean)
      .join('\n');
    window.open(`https://wa.me/${wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    message('WhatsApp terbuka dengan pesan pengajuan. Kirim pesannya agar admin bisa mengonfirmasi.', false);
  });

  draw();
})();
