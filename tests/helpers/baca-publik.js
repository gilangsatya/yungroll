// Pembaca berkas public/ khusus untuk tes kontrak.
// HTML dan CSS sekarang diformat per baris (mudah dibaca), sedangkan tes kontrak mencocokkan teks yang rapat.
// Jadi sebelum dicocokkan, format dirapatkan lagi di sini. Isi berkasnya tidak diubah, hanya salinan di memori.
import { readFileSync } from 'node:fs';

// HTML: rapatkan atribut yang dipecah, tag penutup yang terpotong, dan baris antar tag/teks.
// Baris baru setelah tag lalu teks = tanpa spasi; teks lalu tag pembuka = satu spasi (itu spasi aslinya).
export function rapatkanHtml(teks) {
  return teks
    .replace(/<([a-zA-Z][^\s>]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g, (_, tag, atribut) => {
      const rapi = atribut
        .replace(/\s*\n\s*/g, ' ')
        .replace(/\s+\/$/, '/')
        .replace(/\s+$/, '');
      return '<' + tag + rapi + '>';
    })
    .replace(/<\/([a-zA-Z0-9-]+)\s+>/g, '</$1>')
    .replace(/>\s*\n\s*(?=[^<\s])/g, '>')
    .replace(/([^>\s])\s*\n\s*(?=<[a-zA-Z])/g, '$1 ')
    .replace(/\s*\n\s*(?=<\/)/g, '')
    .replace(/>\s*\n\s*</g, '><')
    .replace(/\n\s*/g, ' ');
}

// CSS: hapus spasi dan baris di sekitar { } ; : , > sehingga kembali ke bentuk rapat.
export function rapatkanCss(teks) {
  return teks
    .replace(/\s*\n\s*/g, ' ')
    .replace(/\s*([{};,])\s*/g, '$1')
    .replace(/\s*:\s*/g, ':')
    .replace(/\s*>\s*/g, '>')
    .replace(/\s+!important/g, '!important')
    .replace(/'/g, '"')
    .replace(/(?<![\d.])0\.(\d)/g, '.$1')
    .replace(/;}/g, '}')
    .trim();
}

// Baca berkas di public/ (path relatif terhadap akar yang diberikan). HTML dan CSS dirapatkan, lainnya apa adanya.
export function bacaPublik(path, akar) {
  const isi = readFileSync(new URL(path, akar), 'utf8');
  if (path.endsWith('.html')) return rapatkanHtml(isi);
  if (path.endsWith('.css')) return rapatkanCss(isi);
  return isi;
}
