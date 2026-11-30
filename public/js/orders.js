// MVC: VIEW — logika dan tampilan di browser.
// YUNGROLL: halaman "My Orders" (akun Pembeli lewat login Google; wajib untuk membeli sejak SRS Revisi 6). Cuma baca /api/me dan /api/my/orders; nggak ada data pribadi lain di browser.
// Satu fungsi (IIFE); aman dimuat di halaman mana pun karena langsung berhenti kalau #ordersBox nggak ada.
(() => {
  'use strict';
  const box = document.getElementById('ordersBox');
  if (!box) return;
  const actions = document.getElementById('ordersActions');
  const rupiah = (n) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(
      n
    );
  const STATUS = {
    paid: ['Lunas', 'is-paid'],
    pending: ['Menunggu pembayaran', 'is-wait'],
    review: ['Ditinjau', 'is-wait'],
    cancel: ['Dibatalkan', ''],
    deny: ['Ditolak', ''],
    expire: ['Kedaluwarsa', ''],
    failure: ['Gagal', ''],
    failed: ['Gagal', ''],
    refund: ['Dikembalikan', ''],
    partial_refund: ['Sebagian dikembalikan', '']
  };
  const RECEIPT = {
    accepted: 'Receipt dikirim ke email',
    sending: 'Receipt sedang dikirim',
    failed: 'Receipt gagal dikirim',
    not_sent: 'Receipt belum dikirim'
  };
  // Bikin satu elemen berisi teks (textContent, bukan HTML mentah) supaya isi pesanan nggak bisa menyisipkan HTML.
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const toast = (m) => {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = m;
    t.classList.add('is-visible');
    setTimeout(() => t.classList.remove('is-visible'), 3600);
  };
  const json = async (r) => {
    try {
      return await r.json();
    } catch {
      return {};
    }
  };
  // Belum login: tampilin ajakan masuk dengan Google (atau pemberitahuan kalau fitur ini belum diaktifkan server).
  function showLogin(googleEnabled) {
    box.replaceChildren();
    actions.hidden = true;
    box.append(
      el(
        'p',
        'account-note',
        googleEnabled
          ? 'Masuk dengan Google untuk membeli kamera dan melihat riwayat pesananmu.'
          : 'Login Google belum diaktifkan di situs ini, jadi pembelian belum dapat dilakukan.'
      )
    );
    if (googleEnabled) {
      const a = el('a', 'v3-btn v3-btn-primary account-cta', 'Masuk dengan Google');
      a.href = '/api/auth/google/start?return=' + encodeURIComponent('/orders.html');
      box.append(a);
    }
  }
  // Sudah login: tampilin daftar pesanan akun ini, plus tombol logout dan hapus akun.
  function showOrders(user, orders, csrf) {
    box.replaceChildren(el('p', 'account-note', 'Masuk sebagai ' + user.name + ' (' + user.email + ').'));
    if (!orders.length)
      box.append(
        el(
          'p',
          'account-note',
          'Belum ada pesanan yang tertaut ke akun ini. Pesanan baru yang kamu buat saat masuk akan tampil di sini.'
        )
      );
    const list = el('div', 'order-list');
    for (const o of orders) {
      const [label, cls] = STATUS[o.status] || [o.status, ''],
        item = el('article', 'order-item');
      item.append(
        el('strong', null, o.productName || 'Unit kamera'),
        el('span', 'order-status ' + cls, label),
        el(
          'small',
          null,
          rupiah(o.amount) +
            ' · ' +
            new Date(o.createdAt).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            })
        ),
        el(
          'small',
          null,
          'Order ID: ' + o.orderId + (o.status === 'paid' ? ' · ' + (RECEIPT[o.emailReceipt] || '') : '')
        )
      );
      list.append(item);
    }
    box.append(list);
    actions.hidden = false;
    document.getElementById('logoutBtn').onclick = async () => {
      const r = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'x-visitor-csrf': csrf },
        credentials: 'same-origin'
      });
      if (r.ok) location.href = '/';
      else toast('Gagal keluar. Muat ulang halaman.');
    };
    document.getElementById('deleteAccountBtn').onclick = async () => {
      if (
        !confirm(
          'Hapus akunmu? Pesanan tetap tercatat di YUNGROLL tetapi tidak lagi tertaut ke akun ini. Tindakan ini tidak bisa dibatalkan.'
        )
      )
        return;
      const r = await fetch('/api/me', {
        method: 'DELETE',
        headers: { 'x-visitor-csrf': csrf },
        credentials: 'same-origin'
      });
      if (r.ok) location.href = '/';
      else toast((await json(r)).error || 'Gagal menghapus akun.');
    };
  }
  // Jalan begitu halaman dibuka: cek status login dulu (/api/me), baru ambil daftar pesanan kalau memang sudah login.
  (async () => {
    try {
      const me = await json(await fetch('/api/me', { credentials: 'same-origin' }));
      if (!me.user) {
        showLogin(me.googleEnabled);
        return;
      }
      const r = await fetch('/api/my/orders', { credentials: 'same-origin' }),
        d = await json(r);
      if (!r.ok) throw Error(d.error || 'Gagal memuat pesanan.');
      showOrders(me.user, d.orders || [], me.csrf);
    } catch (e) {
      box.replaceChildren(el('p', 'account-note', e.message || 'Gagal memuat pesanan. Coba lagi.'));
    }
  })();
})();
