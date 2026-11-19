// MVC: VIEW — logika dan tampilan di browser.
/* Data kuis "Which result do you like?". Nanti bisa diisi dari dashboard admin (window.YR_QUIZ menimpa data ini).
   Pemetaan foto → unit di bawah mengikuti contoh hasil foto di data demo, BUKAN klaim kamera yang memotret. */
export default {
  demo: true,
  brands: ['Canon', 'Sony', 'Nikon', 'Fujifilm'],
  /* products = id unit yang menghasilkan foto itu (nilai 3), brand = merek yang sama (nilai 1). label cuma buat admin, nggak tampil ke pengunjung. */
  photos: [
    {
      id: 'p1',
      src: 'photos/hasil-16.jpeg',
      label: 'Contoh foto 1',
      brand: 'Canon',
      products: ['a620-silver-02']
    },
    {
      id: 'p2',
      src: 'photos/hasil-19.jpeg',
      label: 'Contoh foto 2',
      brand: 'Nikon',
      products: ['s200-silver-01']
    },
    {
      id: 'p3',
      src: 'photos/hasil-10.jpeg',
      label: 'Contoh foto 3',
      brand: 'Sony',
      products: ['w810-black-02']
    },
    {
      id: 'p4',
      src: 'photos/hasil-18.jpeg',
      label: 'Contoh foto 4',
      brand: 'Sony',
      products: ['w810-black-02']
    },
    {
      id: 'p5',
      src: 'photos/hasil-06.jpeg',
      label: 'Contoh foto 5',
      brand: 'Sony',
      products: ['w810-black-01']
    },
    {
      id: 'p6',
      src: 'photos/hasil-03.jpeg',
      label: 'Contoh foto 6',
      brand: 'Fujifilm',
      products: ['f710-silver-02']
    },
    {
      id: 'p7',
      src: 'photos/hasil-21.jpeg',
      label: 'Contoh foto 7',
      brand: 'Fujifilm',
      products: ['f710-silver-01']
    },
    {
      id: 'p8',
      src: 'photos/hasil-14.jpeg',
      label: 'Contoh foto 8',
      brand: 'Nikon',
      products: ['s200-silver-01']
    },
    {
      id: 'p9',
      src: 'photos/hasil-15.jpeg',
      label: 'Contoh foto 9',
      brand: 'Fujifilm',
      products: ['f710-silver-02']
    },
    {
      id: 'p10',
      src: 'photos/hasil-02.jpeg',
      label: 'Contoh foto 10',
      brand: 'Canon',
      products: ['a620-silver-01']
    }
  ],
  texts: {
    pickTitle: 'Which result do you like?',
    pickHint: 'Pilih foto yang paling kamu suka, boleh lebih dari satu.',
    resultTitle: 'Cameras you might like',
    resultHint: 'Berdasarkan foto yang kamu pilih.',
    emptyText: 'Belum ada unit yang cocok tersedia saat ini. Lihat katalog untuk pilihan lain.'
  }
};
