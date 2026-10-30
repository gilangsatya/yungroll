/* Data kuis "Which result do you like?". Nanti diisi dari dashboard admin (window.YR_QUIZ menimpa data ini).
   Pemetaan foto → unit di bawah mengikuti contoh hasil foto pada data demo, BUKAN klaim kamera pemotret sebenarnya. */
export default {
  demo: true,
  brands: ['Canon', 'Sony', 'Nikon', 'Fujifilm'],
  /* products = id unit yang menghasilkan foto itu (nilai 3), brand = merek yang sama (nilai 1). label hanya untuk admin, tidak tampil ke pengunjung. */
  photos: [
    { id: 'p1', src: 'photos/hasil-01.jpeg', label: 'Contoh foto 1', brand: 'Canon', products: ['a620-silver-01','a620-silver-02','s200-silver-02'] },
    { id: 'p2', src: 'photos/hasil-02.jpeg', label: 'Contoh foto 2', brand: 'Canon', products: ['a620-silver-01','s200-silver-01','f710-silver-02'] },
    { id: 'p3', src: 'photos/hasil-03.jpeg', label: 'Contoh foto 3', brand: 'Sony', products: ['w810-black-01','w810-black-02'] },
    { id: 'p4', src: 'photos/hasil-04.jpeg', label: 'Contoh foto 4', brand: 'Fujifilm', products: ['f710-silver-01','a620-silver-02'] },
    { id: 'p5', src: 'photos/hasil-05.jpeg', label: 'Contoh foto 5', brand: 'Sony', products: ['w810-black-01','f710-silver-02'] },
    { id: 'p6', src: 'photos/hasil-06.jpeg', label: 'Contoh foto 6', brand: 'Canon', products: ['a620-silver-01','w810-black-02'] },
    { id: 'p7', src: 'photos/hasil-07.jpeg', label: 'Contoh foto 7', brand: 'Nikon', products: ['s200-silver-01','s200-silver-02'] },
    { id: 'p8', src: 'photos/hasil-08.jpeg', label: 'Contoh foto 8', brand: 'Nikon', products: ['s200-silver-01','f710-silver-02'] },
    { id: 'p9', src: 'photos/hasil-09.jpeg', label: 'Contoh foto 9', brand: 'Sony', products: ['w810-black-01','a620-silver-02','s200-silver-02'] },
    { id: 'p10', src: 'photos/hasil-10.jpeg', label: 'Contoh foto 10', brand: 'Fujifilm', products: ['f710-silver-01','w810-black-02'] },
  ],
  texts: {
    pickTitle: 'Which result do you like?',
    pickHint: 'Pilih foto yang paling kamu suka, boleh lebih dari satu.',
    resultTitle: 'Cameras you might like',
    resultHint: 'Berdasarkan foto yang kamu pilih.',
    emptyText: 'Belum ada unit yang cocok tersedia saat ini. Lihat katalog untuk pilihan lain.',
  },
};
