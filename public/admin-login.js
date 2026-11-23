// MVC: VIEW — logika dan tampilan di browser.
/* Halaman login admin: cek sesi (GET /api/admin/session); kalau sudah login langsung ke dashboard,
   kalau belum kirim password (POST /api/admin/login). Cookie sesi dibuat server (HttpOnly), bukan oleh skrip ini. */
'use strict';
(async () => {
  const form = document.getElementById('loginForm'),
    message = document.getElementById('loginMessage'),
    btn = document.getElementById('loginButton');
  try {
    const r = await fetch('/api/admin/session', { cache: 'no-store' });
    const d = await r.json();
    if (d.authenticated) {
      location.replace('/admin.html');
      return;
    }
    if (!d.configured)
      message.textContent =
        'Admin belum aktif. Isi ADMIN_PASSWORD di .dev.vars (lokal) atau Wrangler Secrets (cloud), lalu coba lagi.';
  } catch {
    message.textContent = 'Server belum bisa dihubungi. Pastikan npm run dev berjalan.';
  }
  if (new URLSearchParams(location.search).get('reason') === 'session')
    message.textContent =
      'Sesi admin tidak ditemukan atau sudah berakhir. Masuk lagi di alamat yang sama (127.0.0.1 atau localhost).';
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    btn.disabled = true;
    btn.textContent = 'Memverifikasi…';
    message.textContent = '';
    try {
      const r = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: form.elements.namedItem('password').value })
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error || 'Login gagal.');
      location.replace('/admin.html');
    } catch (e) {
      message.textContent = e.message;
      btn.disabled = false;
      btn.textContent = 'Masuk ke dashboard →';
    }
  });
})();
