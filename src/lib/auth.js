/* Autentikasi admin: password, sesi di database, cookie, dan token CSRF.
   Alur login: cocokkan password (passwordMatches) → buat sesi di tabel admin_sessions → kirim cookie HttpOnly.
   Setiap aksi tulis admin memanggil requireAdmin(req, env, true): cek sesi + token CSRF + same-origin. */
import {cookieValue,epoch,err,isLocal,requireSameOrigin} from './http.js';

// Membuat header Set-Cookie sesi admin (HttpOnly, SameSite=Strict, Secure di server online).
export function sessionCookie(req,sid='',clear=false){const local=isLocal(req),name=local?'yr_admin_dev':'__Host-yr_admin';return `${name}=${sid}; Path=/; HttpOnly; SameSite=Strict; ${local?'':'Secure; '}Max-Age=${clear?0:28800}`;}
// Mencari sesi admin yang masih berlaku di database dari cookie; null bila tidak ada.
export async function adminSession(req,env){const sid=cookieValue(req,isLocal(req)?'yr_admin_dev':'__Host-yr_admin');if(!/^[a-f0-9-]{36}$/.test(sid))return null;return env.DB.prepare('SELECT id,csrf,expires_at FROM admin_sessions WHERE id=? AND expires_at>?').bind(sid,epoch()).first();}
// Penjaga rute admin. write=true (aksi tulis) juga wajib: same-origin + token CSRF yang cocok.
export async function requireAdmin(req,env,write=false){const s=await adminSession(req,env);if(!s)throw err('Sesi habis. Silakan login.',401);if(write){requireSameOrigin(req);if(req.headers.get('x-admin-csrf')!==s.csrf)throw err('Token CSRF tidak sesuai. Login ulang.',403);}return s;}
// Hash SHA-512 teks (dipakai membandingkan password dan memeriksa tanda tangan webhook).
export async function sha512(value){const data=new TextEncoder().encode(value);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-512',data))).map(x=>x.toString(16).padStart(2,'0')).join('');}
// Membandingkan password dengan cara waktu-konstan (hash dulu, lalu XOR) supaya sulit ditebak.
export async function passwordMatches(candidate,correct){if(typeof candidate!=='string'||candidate.length>300||typeof correct!=='string')return false;const [a,b]=await Promise.all([sha512(candidate),sha512(correct)]);let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
// Apakah password admin sudah diatur dan cukup panjang (10 karakter lokal, 14 online).
export function adminConfigured(env,req){const minimum=req&&isLocal(req)?10:14;return Boolean(env.ADMIN_PASSWORD?.length>=minimum&&!/^(?:ISI_|GANTI_|TEMPEL_|PASSWORD_|CHANGE_ME|YOUR_)/i.test(env.ADMIN_PASSWORD));}
