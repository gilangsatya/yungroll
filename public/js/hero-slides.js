/* Isi carousel hero beranda (murni, tanpa DOM, bisa diuji di Node).
   Unit berstatus Ready bergantian dengan satu contoh hasil foto (shots) milik unit yang sama.
   Bila tidak ada unit Ready, pakai aset demo kamera yang sudah ada. */
export const DEMO_SLIDES = [
  { kind: 'unit', img: 'cameras/nikon-coolpix-black.png', name: 'Nikon Coolpix', price: 'Aset demo' },
  { kind: 'unit', img: 'cameras/canon-ixus-silver.png', name: 'Canon IXUS', price: 'Aset demo' },
  { kind: 'unit', img: 'cameras/sony-cybershot-violet.webp', name: 'Sony Cyber-shot', price: 'Aset demo' },
];

const rupiah = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

export function buildHeroSlides(products, limit = 4) {
  const ready = (Array.isArray(products) ? products : []).filter((p) => p && p.status === 'Ready' && p.img).slice(0, limit);
  if (!ready.length) return DEMO_SLIDES;
  const slides = [];
  for (const p of ready) {
    const name = `${p.brand || ''} ${p.model || ''}`.trim();
    slides.push({ kind: 'unit', img: p.img, name, price: Number.isFinite(p.price) ? rupiah(p.price) : '' });
    const shot = (p.shots || [])[0];
    if (shot) slides.push({ kind: 'shot', img: shot, name });
  }
  return slides;
}
