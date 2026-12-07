import { test, expect } from '@playwright/test';

// Panduan "Cara Instal Aplikasi": dibuka dari halaman utama, dua tab terpisah, langkah bisa dipilih,
// tidak ada gulir ke samping di 360 px maupun 1440 px. Tangkapan layar disimpan untuk diperiksa manual.
const SHOTS = process.env.SHOTS_DIR;

test('panduan instal: buka dari halaman utama, Android & iPhone, kembali', async ({ page }, info) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Cara Instal Aplikasi' }).click();
  await expect(page.getByRole('heading', { name: 'Cara Instal Aplikasi' })).toBeVisible();
  await expect(page).toHaveURL(/\/instal$/);

  // Tab Android (bawaan) — Berikutnya via sentuh/klik
  await expect(page.getByRole('tab', { name: 'Android' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('Langkah 1 dari 6')).toBeVisible();
  await page.getByRole('button', { name: 'Berikutnya' }).click();
  await page.getByRole('button', { name: 'Berikutnya' }).click();
  await expect(page.getByText('Langkah 3 dari 6')).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/instal-android-${info.project.name}.png`, fullPage: true });

  // Tidak ada gulir ke samping
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  // Tab iPhone lewat keyboard (panah kanan)
  await page.getByRole('tab', { name: 'Android' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'iPhone (iOS)' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('Langkah 1 dari 5')).toBeVisible();
  await page.getByRole('button', { name: /Ketuk tombol Bagikan/ }).click();
  await expect(page.getByText('Langkah 2 dari 5')).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/instal-ios-${info.project.name}.png`, fullPage: true });

  // Ikon aplikasi asli tampil di langkah terakhir (layar utama)
  await page.getByRole('button', { name: /Selesai! Ikon/ }).click();
  const iconOk = await page.locator('svg[role="img"] image').first().evaluate((el) => el.getAttribute('href'));
  expect(iconOk).toMatch(/icons\/icon-192\.png$/);
  const res = await page.request.get(iconOk);
  expect(res.ok()).toBe(true);

  // Kembali ke halaman utama
  await page.getByRole('link', { name: 'Kembali ke Halaman Utama' }).click();
  await expect(page.getByRole('heading', { name: 'Algebra Adventure' })).toBeVisible();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/beranda-${info.project.name}.png` });
});
