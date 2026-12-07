import { useSyncExternalStore } from 'react';

/**
 * Dukungan instal aplikasi (PWA) untuk halaman "Cara Instal Aplikasi".
 *
 * 1. Chrome/Edge (Android & laptop) mengirim event `beforeinstallprompt` SEKALI, sering sebelum React selesai
 *    dirender. Karena itu pendengarnya dipasang saat modul ini dimuat (diimpor di main.jsx), dan event-nya disimpan
 *    agar tombol "Pasang sekarang" bisa memunculkan dialog instal asli milik browser.
 *    Kita TIDAK memanggil e.preventDefault(), jadi tawaran instal bawaan Chrome tetap muncul seperti sebelumnya.
 * 2. Safari iPhone tidak punya event itu → siswa mengikuti langkah manual (Bagikan → Tambahkan ke Layar Utama).
 * 3. detectEnvironment() menebak jenis perangkat & browser agar halaman menampilkan panduan yang cocok,
 *    atau alternatif bila pemasangan tidak mungkin (bukan HTTPS, browser dalam aplikasi lain, dsb.).
 */

let deferredPrompt = null; // event beforeinstallprompt yang belum dipakai
let installedNow = false; // event appinstalled sudah terjadi di sesi ini
let snapshot = { canPrompt: false, installedNow: false };
const listeners = new Set();

function emit() {
  snapshot = { canPrompt: deferredPrompt !== null, installedNow };
  listeners.forEach((listener) => listener());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    deferredPrompt = event;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installedNow = true;
    emit();
  });
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Hook React: { canPrompt, installedNow } — ikut berubah saat event browser datang. */
export function useInstallPrompt() {
  return useSyncExternalStore(subscribe, () => snapshot);
}

/**
 * Munculkan dialog instal asli browser.
 * Hasil: 'accepted' | 'dismissed' | 'unavailable' (tidak ada event tersimpan).
 * Event hanya boleh dipakai sekali, jadi setelahnya dibuang.
 */
export async function promptInstall() {
  if (!deferredPrompt) return 'unavailable';
  const event = deferredPrompt;
  deferredPrompt = null;
  emit();
  try {
    await event.prompt();
    const choice = await event.userChoice;
    return choice?.outcome === 'accepted' ? 'accepted' : 'dismissed';
  } catch {
    return 'unavailable';
  }
}

// Browser bawaan aplikasi lain (WhatsApp, Instagram, Facebook, LINE, TikTok, WebView Android): tidak bisa instal.
const IN_APP = /FBAN|FBAV|Instagram|Line\/|WhatsApp|TikTok|musical_ly|; wv\)/i;
// Browser lain di iPhone (Chrome, Firefox, Edge, Opera versi iOS).
const IOS_OTHER = /CriOS|FxiOS|EdgiOS|OPiOS/;

/**
 * Kenali perangkat & browser. Parameter bisa diganti saat uji.
 * Hasil:
 *  - platform: 'android' | 'ios' | 'desktop'
 *  - standalone: aplikasi sedang dibuka sebagai aplikasi terpasang
 *  - secure: alamat HTTPS (atau localhost) — syarat wajib service worker & instal
 *  - serviceWorker: browser mendukung service worker
 *  - inAppBrowser, iosOtherBrowser: kasus yang perlu pindah browser dulu
 */
export function detectEnvironment(nav = globalThis.navigator, win = globalThis.window) {
  const ua = nav?.userAgent ?? '';
  // iPad modern mengaku sebagai Mac; bedanya: punya layar sentuh.
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (nav?.platform === 'MacIntel' && nav?.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const standalone = Boolean(win?.matchMedia?.('(display-mode: standalone)')?.matches) || nav?.standalone === true;
  return {
    platform: isIOS ? 'ios' : isAndroid ? 'android' : 'desktop',
    standalone,
    secure: win?.isSecureContext !== false,
    serviceWorker: Boolean(nav && 'serviceWorker' in nav),
    inAppBrowser: IN_APP.test(ua),
    iosOtherBrowser: isIOS && IOS_OTHER.test(ua),
  };
}

/**
 * Pilih SATU pesan status untuk ditampilkan (kunci di content/install-guide.json → status).
 * Urutan penting: kasus yang menghalangi instal diperiksa lebih dulu.
 */
export function pickStatus(env, { canPrompt = false, installedNow = false } = {}) {
  if (env.standalone || installedNow) return 'installed';
  if (!env.secure) return 'insecure';
  if (env.inAppBrowser) return 'inAppBrowser';
  if (!env.serviceWorker) return 'noServiceWorker';
  if (canPrompt) return 'ready';
  if (env.iosOtherBrowser) return 'iosOtherBrowser';
  if (env.platform === 'desktop') return 'desktop';
  return null; // Android/iPhone biasa: cukup ikuti langkah manual
}
