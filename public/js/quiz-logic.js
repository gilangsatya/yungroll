// MVC: VIEW — logika dan tampilan di browser.
/* Logika rekomendasi kuis (murni, tanpa DOM, bisa dites di Node).
   Skor tiap unit: +3 kalau unit itu menghasilkan foto yang dipilih, +1 kalau mereknya sama dengan foto,
   +2 kalau sesuai merek favorit. Kalau merek favorit dipilih, unit merek lain nggak ikut direkomendasikan. */
export function recommend(photos, products, pickedIds, brand, limit = 3) {
  const picked = photos.filter((p) => pickedIds.includes(p.id));
  const ready = products.filter((p) => p.status === 'Ready');
  const scored = ready
    .filter((p) => !brand || p.brand === brand)
    .map((p) => {
      let score = brand ? 2 : 0;
      for (const ph of picked) {
        if ((ph.products || []).includes(p.id)) score += 3;
        else if (ph.brand && ph.brand === p.brand) score += 1;
      }
      return { product: p, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.product.price - b.product.price);
  return scored.slice(0, limit);
}
