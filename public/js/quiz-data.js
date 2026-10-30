/* Data kuis "Bantu saya memilih kamera". Nanti diisi dari dashboard admin (window.YR_QUIZ menimpa data ini).
   Isi di bawah hanya CONTOH: foto dan pemetaan kamera belum nyata, jangan dipakai sebagai klaim karakter kamera. */
export default {
  demo: true,
  /* Pilihan merek di sisi kanan. "Tidak masalah" selalu ditambahkan oleh kuis. */
  brands: ['Canon', 'Sony', 'Nikon', 'Fujifilm'],
  /* Foto hasil jepretan. products = id unit yang menghasilkan foto itu (nilai 3), brand = merek yang sama (nilai 1). */
  photos: [
    { id: 'p1', src: 'photo-coast.svg', label: 'Pesisir yang tenang', brand: 'Canon', products: ['a620-silver-01'] },
    { id: 'p2', src: 'photo-sunset.svg', label: 'Senja hangat', brand: 'Sony', products: ['w810-black-01'] },
    { id: 'p3', src: 'photo-portrait.svg', label: 'Potret lembut', brand: 'Nikon', products: ['s200-silver-01'] },
    { id: 'p4', src: 'photo-street.svg', label: 'Jalanan siang hari', brand: 'Fujifilm', products: ['f710-silver-01'] },
    { id: 'p5', src: 'photo-flower.svg', label: 'Warna dekat dan tajam', brand: 'Canon', products: ['a620-silver-02'] },
    { id: 'p6', src: 'photo-sunset.svg', label: 'Cahaya sore', brand: 'Sony', products: ['w810-black-02'] },
  ],
  texts: {
    title: 'Baru pertama kali pakai digicam?',
    firstTime: 'Ya, baru pertama kali',
    experienced: 'Sudah pernah, langsung lihat katalog',
    pickTitle: 'Foto seperti apa yang kamu suka?',
    pickHint: 'Pilih sampai 3 foto. Kami carikan kamera yang cocok.',
    brandTitle: 'Ada merek favorit?',
    resultTitle: 'Rekomendasi untukmu',
    emptyText: 'Belum ada unit yang cocok tersedia saat ini. Lihat katalog untuk pilihan lain.',
  },
};
