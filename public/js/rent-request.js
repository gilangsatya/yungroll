// MVC: VIEW — logika dan tampilan di browser.
/* Pengajuan rental: pilih unit → kalender tanggal ambil/kembali → ringkasan → pesan WhatsApp siap kirim (atau disalin).
   Rental tetap cuma INFORMASI: nggak ada booking, pembayaran, atau data yang disimpan di server. Ketersediaan dikonfirmasi admin lewat WhatsApp.
   Nomor WhatsApp admin dari window.YR_WA (diisi worker dari YUNGROLL_WA_NUMBER, cuma kalau valid).
   Aturan tanggal (satu aturan untuk kalender, validasi, ringkasan, dan pesan): 1 hari = ambil hari ini, kembali besok.
   Tanggal kembali paling cepat sehari setelah tanggal ambil, dan "hari ini" dihitung menurut zona waktu Asia/Jakarta. */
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
  // Durasi dalam hari antara dua kunci tanggal (ambil → kembali). Dipakai di semua tempat supaya angkanya selalu sama.
  const duration = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  // Hari ini menurut Asia/Jakarta (bukan zona waktu perangkat), lalu dijadikan Date tengah malam lokal untuk hitungan kalender.
  const todayKey = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
  const today = parse(todayKey);

  let view = new Date(today.getFullYear(), today.getMonth(), 1);
  let start = '';
  let end = '';
  // Tombol navigasi bulan yang harus mendapat fokus lagi setelah kalender digambar ulang (fokus keyboard tidak boleh hilang).
  let pendingFocus = '';

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const fStart = form.elements.start;
  const fEnd = form.elements.end;
  const select = form.elements.camera;
  const say = form.querySelector('[data-rent-msg]');
  const summary = form.querySelector('[data-rent-summary]');
  // Tampilin pesan status (error warna merah, oke warna normal) di bawah formulir.
  const message = (text, bad) => {
    say.textContent = text;
    say.dataset.state = bad ? 'error' : 'ok';
  };
  // Ringkasan pengajuan: isinya sama dengan pesan WhatsApp, jadi pengunjung tahu persis apa yang akan dikirim.
  function renderSummary() {
    if (!summary) return;
    const rows = [
      ['Unit', select.value || 'Belum dipilih'],
      ['Tanggal ambil', start ? pretty(start) : 'Belum dipilih'],
      ['Tanggal kembali', end ? pretty(end) : 'Belum dipilih'],
      ['Durasi', start && end ? `${duration(start, end)} hari` : '—']
    ];
    summary.replaceChildren(
      ...rows.flatMap(([label, value]) => {
        const dd = el('dd', '', value);
        if (value === 'Belum dipilih' || value === '—') dd.className = 'is-empty';
        return [el('dt', '', label), dd];
      })
    );
  }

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
      pendingFocus = 'prev';
      draw();
    };
    next.onclick = () => {
      view = new Date(view.getFullYear(), view.getMonth() + 1, 1);
      pendingFocus = 'next';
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
        // Tanggal kembali tidak boleh sama dengan tanggal ambil. Tombolnya tetap bisa difokus, jadi pilihan tidak hilang.
        if (start && !end && k === start) {
          message(
            'Tanggal kembali paling cepat sehari setelah tanggal ambil. Pilih tanggal setelahnya.',
            true
          );
          return;
        }
        if (!start || end || k < start) {
          start = k;
          end = '';
        } else {
          end = k;
        }
        fStart.value = start ? pretty(start) : '';
        fEnd.value = end ? pretty(end) : '';
        message(end ? '' : 'Pilih tanggal kembali, paling cepat sehari setelah tanggal ambil.', false);
        renderSummary();
        draw();
        cal
          .querySelector(`[aria-label="${day} ${MONTHS[d.getMonth()]} ${d.getFullYear()}"]`)
          ?.focus({ preventScroll: true });
      };
      grid.append(b);
    }
    cal.append(head, grid);
    if (pendingFocus) {
      // Kalau tombol yang barusan ditekan jadi nonaktif (sudah di ujung rentang bulan), fokus pindah ke tombol di sebelahnya.
      const wanted = pendingFocus === 'prev' ? prev : next;
      (wanted.disabled ? (wanted === prev ? next : prev) : wanted).focus({ preventScroll: true });
      pendingFocus = '';
    }
  }

  rentals.forEach((r) => select.append(new Option(`${r.brand} ${r.model}`, `${r.brand} ${r.model}`)));
  select.addEventListener('change', renderSummary);

  // Tombol "Ajukan sewa" di kartu unit: pilih unitnya di formulir lalu bawa pengunjung ke bagian tanggal.
  document.getElementById('rentalProducts')?.addEventListener('click', (e) => {
    const link = e.target.closest('[data-rent-pick]');
    if (!link) return;
    const unit = rentals.find((r) => r.id === link.dataset.rentPick);
    if (!unit) return;
    e.preventDefault();
    select.value = `${unit.brand} ${unit.model}`;
    renderSummary();
    message(`Unit dipilih: ${unit.brand} ${unit.model}. Pilih tanggal ambil dan kembali di kalender.`, false);
    const title = document.getElementById('reqTitle');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    title?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    title?.focus({ preventScroll: true });
  });

  // Validasi semua isian lalu susun teks pesan. Dipakai tombol Buka WhatsApp dan Salin pesan, jadi aturannya selalu sama.
  function buildRequest() {
    const name = form.elements.name.value.trim();
    const phone = form.elements.phone.value.replace(/[^\d+]/g, '');
    if (!start || !end) return { error: 'Pilih tanggal ambil dan tanggal kembali di kalender dulu.' };
    if (duration(start, end) < 1)
      return { error: 'Tanggal kembali paling cepat sehari setelah tanggal ambil.' };
    if (!select.value) return { error: 'Pilih kamera yang ingin disewa.' };
    if (name.length < 2) return { error: 'Isi nama kamu.' };
    if (!/^\+?\d{9,15}$/.test(phone)) return { error: 'Isi nomor WhatsApp yang valid, contoh 0812xxxxxxx.' };
    if (!form.elements.jogja.checked)
      return {
        error: 'Rental saat ini hanya untuk warga Yogyakarta. Centang jika kamu berada di Yogyakarta.'
      };
    const note = form.elements.note.value.trim();
    const text = [
      'Halo yungroll, saya mau mengajukan rental digicam.',
      `Unit: ${select.value}`,
      `Tanggal ambil: ${pretty(start)}`,
      `Tanggal kembali: ${pretty(end)}`,
      `Durasi: ${duration(start, end)} hari`,
      `Nama: ${name}`,
      `WhatsApp: ${phone}`,
      'Lokasi: Yogyakarta',
      note ? `Catatan: ${note}` : '',
      '(Pengajuan dari website, menunggu konfirmasi ketersediaan dari admin.)'
    ]
      .filter(Boolean)
      .join('\n');
    return { text };
  }

  // Buka WhatsApp dengan pesan terisi (nggak ada yang disimpan atau dikirim ke server).
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const req = buildRequest();
    if (req.error) return message(req.error, true);
    const wa = String(window.YR_WA || '');
    if (!/^62\d{9,13}$/.test(wa))
      return message(
        'Kontak WhatsApp admin belum diatur. Gunakan Salin pesan, lalu kirim lewat chat admin.',
        true
      );
    window.open(`https://wa.me/${wa}?text=${encodeURIComponent(req.text)}`, '_blank', 'noopener');
    message(
      'WhatsApp terbuka dengan pesan pengajuan. Pengajuan baru terkirim setelah kamu menekan Kirim; lalu tunggu konfirmasi admin.',
      false
    );
  });

  // Cadangan kalau WhatsApp tidak terbuka: salin pesan yang sama persis ke clipboard.
  form.querySelector('[data-rent-copy]')?.addEventListener('click', async () => {
    const req = buildRequest();
    if (req.error) return message(req.error, true);
    try {
      await navigator.clipboard.writeText(req.text);
      message('Pesan disalin. Tempel di chat WhatsApp admin, kirim, lalu tunggu konfirmasi.', false);
    } catch {
      message(
        'Pesan tidak bisa disalin otomatis. Gunakan Buka WhatsApp, atau catat ringkasan di atas.',
        true
      );
    }
  });

  renderSummary();
  draw();
})();
