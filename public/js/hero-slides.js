// MVC: VIEW — logika dan tampilan di browser.
/* Pilih foto hero beranda (murni, tanpa DOM, bisa dites di Node).
   Foto contoh dikelompokkan per kategori; tiap halaman dimuat diambil SATU foto acak dari tiap kategori,
   urutan kategorinya diacak (kategori pertama = foto tengah). Hasilnya lima foto dari lima kategori. */
const f = (...nums) => nums.map((n) => `photos/hasil-${String(n).padStart(2, '0')}.jpeg`);
export const HERO_CATEGORIES = {
  pantai: f(20, 10, 18, 13, 4, 9, 8, 6, 2),
  potret: f(19, 17, 15, 21, 7, 16),
  kucing: f(23, 12),
  makanan: f(24, 14, 11),
  suasana: f(22, 3, 5)
};

// Acak urutan daftar (algoritma Fisher-Yates); rand bisa diganti pas tes biar hasilnya bisa ditebak.
export function shuffle(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Ambil 5 foto hero: urutan kategori diacak, lalu satu foto acak diambil dari tiap kategori.
export function pickHeroPhotos(rand = Math.random) {
  return shuffle(Object.keys(HERO_CATEGORIES), rand).map((cat) => {
    const list = HERO_CATEGORIES[cat];
    return list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
  });
}
