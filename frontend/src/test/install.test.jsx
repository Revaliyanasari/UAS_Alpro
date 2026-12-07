import { describe, it, expect } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../App.jsx';
import { detectEnvironment, pickStatus } from '../pwa/installPrompt.js';
import copy from '../content/install-guide.json';

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

const UA = {
  android: 'Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0 Mobile/15E148 Safari/604.1',
  whatsapp: 'Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0 Mobile Safari/537.36 WhatsApp/2.23',
  laptop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36 Edg/120.0',
};
const nav = (userAgent, extra = {}) => ({ userAgent, serviceWorker: {}, ...extra });
const win = ({ standalone = false, secure = true } = {}) => ({
  isSecureContext: secure,
  matchMedia: () => ({ matches: standalone }),
});

describe('deteksi perangkat untuk instal', () => {
  it('mengenali Android, iPhone, dan laptop', () => {
    expect(detectEnvironment(nav(UA.android), win()).platform).toBe('android');
    expect(detectEnvironment(nav(UA.iphone), win()).platform).toBe('ios');
    expect(detectEnvironment(nav(UA.laptop), win()).platform).toBe('desktop');
    // iPad modern mengaku Mac tetapi punya layar sentuh
    expect(detectEnvironment(nav('Mozilla/5.0 (Macintosh)', { platform: 'MacIntel', maxTouchPoints: 5 }), win()).platform).toBe('ios');
  });

  it('memilih pesan status yang sesuai', () => {
    const status = (n, w, install) => pickStatus(detectEnvironment(n, w), install);
    expect(status(nav(UA.android), win({ standalone: true }))).toBe('installed');
    expect(status(nav(UA.android), win({ secure: false }))).toBe('insecure');
    expect(status(nav(UA.whatsapp), win())).toBe('inAppBrowser');
    expect(status({ userAgent: UA.android }, win())).toBe('noServiceWorker');
    expect(status(nav(UA.android), win(), { canPrompt: true })).toBe('ready');
    expect(status(nav(UA.iphoneChrome), win())).toBe('iosOtherBrowser');
    expect(status(nav(UA.laptop), win())).toBe('desktop');
    expect(status(nav(UA.android), win())).toBeNull(); // cukup langkah manual
    expect(status(nav(UA.iphone), win())).toBeNull();
    expect(status(nav(UA.android), win(), { installedNow: true })).toBe('installed');
  });

  it('setiap kunci status punya teks di file konten', () => {
    for (const key of ['installed', 'insecure', 'inAppBrowser', 'noServiceWorker', 'ready', 'iosOtherBrowser', 'desktop', 'accepted', 'dismissed']) {
      expect(copy.status[key], key).toBeTruthy();
    }
  });
});

describe('halaman Cara Instal Aplikasi', () => {
  it('tombol di halaman utama membuka panduan, dan tombol kembali menuju halaman utama', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(screen.getByRole('link', { name: 'Cara Instal Aplikasi' }));
    expect(screen.getByRole('heading', { name: 'Cara Instal Aplikasi' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: copy.nav.home }));
    expect(screen.getByRole('heading', { name: 'Algebra Adventure' })).toBeInTheDocument();
  });

  it('panduan Android & iPhone terpisah, langkah bisa dipilih dengan tombol dan ketukan', async () => {
    const user = userEvent.setup();
    renderAt('/instal');
    const android = copy.guides.android.steps;
    const ios = copy.guides.ios.steps;

    // Bawaan (jsdom bukan iPhone) → tab Android
    expect(screen.getByRole('tab', { name: copy.tabs.android })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByRole('listitem')).toHaveLength(android.length);
    expect(screen.getByText('Langkah 1 dari 6')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: copy.nav.prev })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: copy.nav.next }));
    expect(screen.getByText('Langkah 2 dari 6')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: android[1].text })).toBeInTheDocument();

    // Ketuk langsung langkah terakhir
    await user.click(screen.getByRole('button', { name: new RegExp(android[5].text.slice(0, 20)) }));
    expect(screen.getByText('Langkah 6 dari 6')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: copy.nav.next })).toBeDisabled();

    // Pindah ke iPhone → mulai dari langkah 1, 5 langkah Safari
    await user.click(screen.getByRole('tab', { name: copy.tabs.ios }));
    expect(screen.getByRole('tab', { name: copy.tabs.ios })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByRole('listitem')).toHaveLength(ios.length);
    expect(screen.getByText('Langkah 1 dari 5')).toBeInTheDocument();
    expect(screen.getByText(ios[1].text)).toBeInTheDocument();
  });

  it('tab bisa dipindah dengan panah keyboard', async () => {
    const user = userEvent.setup();
    renderAt('/instal');
    screen.getByRole('tab', { name: copy.tabs.android }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: copy.tabs.ios })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: copy.tabs.ios })).toHaveFocus();
  });

  it('tombol "Pasang sekarang" hanya muncul bila browser menawarkan instal, dan memanggil dialog asli browser', async () => {
    const user = userEvent.setup();
    renderAt('/instal');
    expect(screen.queryByRole('button', { name: copy.status.installNow })).not.toBeInTheDocument();

    // jsdom tidak punya service worker → beri tanda dukungan agar status 'ready' bisa muncul
    Object.defineProperty(window.navigator, 'serviceWorker', { value: {}, configurable: true });
    renderAt('/instal');
    let prompted = false;
    const event = new Event('beforeinstallprompt');
    event.prompt = () => {
      prompted = true;
      return Promise.resolve();
    };
    event.userChoice = Promise.resolve({ outcome: 'accepted' });
    act(() => window.dispatchEvent(event));

    const [button] = screen.getAllByRole('button', { name: copy.status.installNow });
    await user.click(button);
    expect(prompted).toBe(true);
    expect(await screen.findByText(copy.status.accepted)).toBeInTheDocument();
    delete window.navigator.serviceWorker;
  });
});
