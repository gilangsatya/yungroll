// MVC: MODEL — data unit rental (informasi saja).
// Data unit rental (cuma informasi, harga contoh). Dikirim ke browser lewat /data.js sebagai window.YR_RENTALS. Nggak ada booking atau pembayaran.
// "shots" = foto hasil foto kamera sebagai referensi (dipakai ulang dari foto produk dengan brand/model sama di seed-cameras.json), bukan stok nyata.
export const rentals = [
  {
    id: 'rent-a620',
    brand: 'Canon',
    model: 'PowerShot A620',
    rate: 110000,
    status: 'Tersedia',
    img: 'cameras/canon-powershot-s100-black.webp',
    category: 'Pocket classic',
    shots: ['photos/hasil-16.jpeg', 'photos/hasil-07.jpeg']
  },
  {
    id: 'rent-w810',
    brand: 'Sony',
    model: 'Cyber-shot DSC-W810',
    rate: 95000,
    status: 'Tersedia',
    img: 'cameras/sony-cybershot-violet.webp',
    category: 'Everyday zoom',
    shots: ['photos/hasil-18.jpeg', 'photos/hasil-13.jpeg', 'photos/hasil-10.jpeg']
  },
  {
    id: 'rent-s200',
    brand: 'Nikon',
    model: 'COOLPIX S200',
    rate: 90000,
    status: 'Terjadwal',
    img: 'cameras/nikon-coolpix-silver-mini.png',
    category: 'Slim & simple',
    shots: ['photos/hasil-14.jpeg', 'photos/hasil-04.jpeg', 'photos/hasil-19.jpeg']
  }
];
