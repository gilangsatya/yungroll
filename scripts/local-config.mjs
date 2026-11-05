import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(root, '.dev.vars.example');
const config = resolve(root, '.dev.vars');
const mode = process.argv[2] || 'init';

if (mode === 'init') {
  if (!existsSync(config)) {
    writeFileSync(config, readFileSync(source), { flag: 'wx', mode: 0o600 });
    console.log('OK: .dev.vars dibuat. Isi ADMIN_PASSWORD di file ini (bukan di .example).');
  } else {
    console.log('OK: .dev.vars sudah ada. Tidak diubah atau ditimpa.');
  }
  process.exit(0);
}

if (mode === 'check') {
  if (!existsSync(config)) {
    console.error('BELUM SIAP: .dev.vars belum ada. Jalankan setup.cmd.');
    process.exit(1);
  }
  const body = readFileSync(config, 'utf8');
  const found = body.match(/^\s*ADMIN_PASSWORD=(.*)\r?$/m);
  const password = found?.[1]?.trim() ?? '';
  if (password.length < 10 || /^(ISI_|GANTI_|PASSWORD_|ADMIN_PASSWORD|CHANGE_ME|YOUR_)/i.test(password)) {
    console.error(
      'BELUM SIAP: isi ADMIN_PASSWORD unik (minimal 10 karakter (khusus lokal)) di .dev.vars, bukan .dev.vars.example.'
    );
    process.exit(1);
  }
  if (
    /^\s*(BITESHIP_API_KEY|MIDTRANS_SERVER_KEY|MIDTRANS_CLIENT_KEY|RESEND_API_KEY)\s*=.*(ISI_|GANTI_|YOUR_)/im.test(
      body
    )
  ) {
    console.log('CATATAN: masih ada placeholder API. Admin dapat dites; payment/email belum dikonfigurasi.');
  }
  const enabled = /^\s*ENABLE_SANDBOX_EMAIL=true\s*$/im.test(body);
  const resend = /^\s*RESEND_API_KEY=re_[A-Za-z0-9_-]{10,}\s*$/im.test(body);
  const wa = /^\s*YUNGROLL_WA_NUMBER=62[0-9]{9,13}\s*$/im.test(body);
  const sender = /^\s*RECEIPT_FROM=.+<[^<> ]+@[^<> ]+>\s*$/im.test(body);
  if (!enabled || !resend || !wa || !sender) {
    console.log(
      'INFO: email belum siap. Cek ENABLE_SANDBOX_EMAIL, RESEND_API_KEY, RECEIPT_FROM, YUNGROLL_WA_NUMBER di .dev.vars.'
    );
  } else {
    console.log(
      'OK: konfigurasi email lokal terisi (belum membuktikan domain Resend verified / email terkirim).'
    );
  }
  console.log('OK: password admin sudah terisi. Nilai rahasia tidak ditampilkan.');
  process.exit(0);
}
console.error('Mode tidak dikenal:', mode);
process.exit(2);
