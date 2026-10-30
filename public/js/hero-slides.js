/* Foto untuk hero beranda (murni, tanpa DOM, bisa diuji di Node).
   Lima contoh hasil foto, urutan awal [tengah, kanan, ..., kiri]. Diambil dari `shots` unit berstatus Ready
   (satu foto per unit dulu, baru foto kedua dst.); kekurangannya diisi foto contoh bawaan. */
export const HERO_COUNT = 5;
export const FALLBACK_PHOTOS = ['photos/hasil-20.jpeg', 'photos/hasil-14.jpeg', 'photos/hasil-07.jpeg', 'photos/hasil-17.jpeg', 'photos/hasil-21.jpeg'];

export function buildHeroPhotos(products, count = HERO_COUNT) {
  const ready = (Array.isArray(products) ? products : []).filter((p) => p && p.status === 'Ready');
  const picked = [];
  for (let round = 0; picked.length < count && round < 6; round++) {
    for (const p of ready) {
      const shot = (p.shots || [])[round];
      if (shot && !picked.includes(shot) && picked.length < count) picked.push(shot);
    }
  }
  for (const f of FALLBACK_PHOTOS) if (picked.length < count && !picked.includes(f)) picked.push(f);
  return picked;
}
