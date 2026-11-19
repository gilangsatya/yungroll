// MVC: VIEW — logika dan tampilan di browser.
/* Transisi halaman: redam AbortError waktu view transition dilewati. */
/* ---------- Transisi halaman (@view-transition di CSS) ----------
   Browser melewati transisi kalau tab disembunyikan atau navigasi terlalu cepat; promise-nya ditangkap
   biar nggak muncul "AbortError: Transition was skipped" di konsol. */
const quietTransition = (e) => {
  const vt = e.viewTransition;
  if (!vt) return;
  [vt.ready, vt.finished, vt.updateCallbackDone].forEach((p) => p?.catch(() => {}));
};
addEventListener('pageswap', quietTransition);
addEventListener('pagereveal', quietTransition);
