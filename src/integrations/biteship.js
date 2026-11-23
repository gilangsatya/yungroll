// MVC: LAYANAN LUAR — dipanggil oleh Controller; bukan Model, View, atau Controller.
/* Ongkir Biteship: panggil API dan sederhanakan data wilayah.
   API key cuma ada di server (env.BITESHIP_API_KEY), nggak pernah dikirim ke browser. */
import { err } from '../lib/http.js';

// Pemanggil dasar API Biteship (token di server, timeout 15 detik, error disederhanakan).
export async function biteship(env, route, method = 'GET', body) {
  const key = (env.BITESHIP_API_KEY || '').trim().replace(/^Bearer\s+/i, '');
  if (!key || key.startsWith('ISI_')) throw err('Token Biteship belum diatur.', 503);
  const base = (env.BITESHIP_BASE_URL || 'https://api.biteship.com').replace(/\/$/, '');
  let r;
  try {
    r = await fetch(base + route, {
      method,
      headers: { Authorization: key, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15000)
    });
  } catch {
    throw err('Gagal menghubungi Biteship.', 502);
  }
  let d;
  try {
    d = await r.json();
  } catch {
    throw err('Respons Biteship tidak dapat dibaca.', 502);
  }
  if (!r.ok || d.success === false) {
    console.error('Biteship upstream HTTP', r.status);
    throw err(
      r.status === 400
        ? String(d.error || d.message || 'Wilayah tidak valid.').slice(0, 160)
        : 'Layanan Biteship sedang bermasalah.',
      r.status === 400 ? 400 : 502
    );
  }
  return d;
}
// Sederhanakan satu wilayah Biteship jadi id, nama, kode pos, dan wilayah administratif.
export function normalizeArea(a) {
  return {
    id: String(a.id || ''),
    name: String(a.name || ''),
    postalCode: String(a.postal_code || ''),
    province: String(a.administrative_division_level_1_name || ''),
    city: String(a.administrative_division_level_2_name || ''),
    district: String(a.administrative_division_level_3_name || '')
  };
}
