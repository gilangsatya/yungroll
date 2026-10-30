/* Transisi halaman: meredam AbortError saat view transition dilewati. */
/* ---------- Transisi halaman (@view-transition di CSS) ----------
   Browser melewati transisi bila tab tersembunyi atau navigasi terlalu cepat; tangani
   promise-nya agar tidak muncul "AbortError: Transition was skipped" di konsol. */
const quietTransition = (e) => {
  const vt = e.viewTransition;
  if (!vt) return;
  [vt.ready, vt.finished, vt.updateCallbackDone].forEach((p) => p?.catch(() => {}));
};
addEventListener('pageswap', quietTransition);
addEventListener('pagereveal', quietTransition);
