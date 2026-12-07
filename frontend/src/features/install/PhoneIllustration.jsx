import copy from '../../content/install-guide.json';
import styles from './PhoneIllustration.module.css';

const ART = copy.illustration;
const APP_ICON = `${import.meta.env.BASE_URL}icons/icon-192.png`;

// Kerangka HP: 200 × 400 satuan. Layar: x 12–188, y 16–384.
const SCREEN = { x: 12, y: 16, w: 176, h: 368 };

/** Lingkaran sorot: menandai bagian yang harus diketuk siswa. */
function Highlight({ cx, cy, r = 16 }) {
  return (
    <g className={styles.highlight}>
      <circle cx={cx} cy={cy} r={r} className={styles.ring} />
      <circle cx={cx} cy={cy} r={4} className={styles.tap} />
    </g>
  );
}

/** Isi halaman Algebra Adventure di dalam layar (judul + ubin aljabar dengan warna tetap). */
function SitePage({ top }) {
  return (
    <g>
      <text x="100" y={top + 34} textAnchor="middle" className={styles.siteTitle}>
        {ART.siteTitle}
      </text>
      <rect x="40" y={top + 52} width="44" height="44" rx="4" className={styles.tileX2} />
      <rect x="90" y={top + 52} width="14" height="44" rx="3" className={styles.tileX} />
      <rect x="108" y={top + 52} width="14" height="44" rx="3" className={styles.tileX} />
      <rect x="128" y={top + 52} width="14" height="14" rx="3" className={styles.tile1} />
      <rect x="146" y={top + 52} width="14" height="14" rx="3" className={styles.tile1} />
      <rect x="40" y={top + 112} width="120" height="26" rx="10" className={styles.siteButton} />
      <rect x="40" y={top + 148} width="120" height="8" rx="4" className={styles.line} />
      <rect x="40" y={top + 164} width="90" height="8" rx="4" className={styles.line} />
    </g>
  );
}

/** Kolom alamat. Android: di atas + menu ⋮. iPhone (Safari): di bawah + bilah alat dengan tombol Bagikan. */
function AndroidChrome({ host }) {
  return (
    <g>
      <rect x={SCREEN.x} y={SCREEN.y + 14} width={SCREEN.w} height="34" className={styles.toolbar} />
      <rect x="22" y="36" width="134" height="22" rx="11" className={styles.address} />
      <text x="32" y="51" className={styles.addressText}>{host}</text>
      <circle cx="172" cy="40" r="2" className={styles.dots} />
      <circle cx="172" cy="47" r="2" className={styles.dots} />
      <circle cx="172" cy="54" r="2" className={styles.dots} />
    </g>
  );
}

function IosSafari({ host }) {
  return (
    <g>
      <rect x={SCREEN.x} y="318" width={SCREEN.w} height="66" className={styles.toolbar} />
      <rect x="24" y="324" width="152" height="22" rx="8" className={styles.address} />
      <text x="100" y="339" textAnchor="middle" className={styles.addressText}>{host}</text>
      {/* Tombol Bagikan: kotak dengan panah ke atas, di tengah bilah alat */}
      <g className={styles.shareIcon}>
        <path d="M93 362v10h14v-10" />
        <path d="M100 368v-14M95 358l5-5 5 5" />
      </g>
      <path d="M40 364l-5 4 5 4" className={styles.shareIcon} />
      <path d="M62 364l5 4-5 4" className={styles.shareIcon} />
      <rect x="132" y="358" width="12" height="12" rx="2" className={styles.shareIcon} />
      <rect x="156" y="360" width="12" height="10" rx="2" className={styles.shareIcon} />
    </g>
  );
}

/** Layar utama HP: deretan ikon, salah satunya Algebra Adventure (ikon asli aplikasi). */
function HomeScreen() {
  const slots = [];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      if (row === 1 && col === 1) continue; // tempat ikon Algebra Adventure
      slots.push(<rect key={`${row}-${col}`} x={26 + col * 40} y={60 + row * 56} width="28" height="28" rx="8" className={styles.otherApp} />);
    }
  }
  return (
    <g>
      <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx="18" className={styles.wallpaper} />
      {slots}
      <image href={APP_ICON} x="66" y="116" width="28" height="28" className={styles.appIcon} />
      <text x="80" y="156" textAnchor="middle" className={styles.appLabel}>{ART.appName}</text>
      <Highlight cx={80} cy={130} r={22} />
    </g>
  );
}

/** Lembar menu (dropdown Android / lembar Bagikan iPhone) dengan satu pilihan yang disorot. */
function MenuList({ items, active, x, y, w }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={items.length * 28 + 8} rx="10" className={styles.sheet} />
      {items.map((item, i) => (
        <g key={item}>
          {i === active && <rect x={x + 4} y={y + 4 + i * 28} width={w - 8} height="28" rx="7" className={styles.menuActive} />}
          <text x={x + 12} y={y + 22 + i * 28} className={i === active ? styles.menuTextActive : styles.menuText}>
            {item}
          </text>
        </g>
      ))}
    </g>
  );
}

function AndroidScene({ scene, host }) {
  if (scene === 'home') return <HomeScreen />;
  return (
    <g>
      <AndroidChrome host={host} />
      <SitePage top={66} />
      {scene === 'open' && <Highlight cx={89} cy={47} r={20} />}
      {scene === 'loaded' && <LoadedBadge y={290} />}
      {scene === 'menu' && <Highlight cx={172} cy={47} r={14} />}
      {scene === 'menuItem' && (
        <>
          <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx="18" className={styles.dim} />
          <MenuList items={ART.androidMenu} active={2} x={70} y={36} w={112} />
        </>
      )}
      {scene === 'confirm' && <InstallDialog />}
    </g>
  );
}

function IosScene({ scene, host }) {
  if (scene === 'home') return <HomeScreen />;
  if (scene === 'confirm') return <IosAddScreen />;
  return (
    <g>
      <SitePage top={30} />
      <IosSafari host={host} />
      {scene === 'open' && <Highlight cx={100} cy={335} r={20} />}
      {scene === 'share' && <Highlight cx={100} cy={363} r={14} />}
      {scene === 'menuItem' && (
        <>
          <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx="18" className={styles.dim} />
          <MenuList items={ART.iosMenu} active={1} x={18} y={262} w={164} />
        </>
      )}
    </g>
  );
}

function LoadedBadge({ y }) {
  return (
    <g>
      <rect x="44" y={y} width="112" height="28" rx="14" className={styles.okBadge} />
      <path d={`M56 ${y + 14}l5 5 9-9`} className={styles.okCheck} />
      <text x="76" y={y + 19} className={styles.okText}>{ART.loaded}</text>
    </g>
  );
}

function InstallDialog() {
  return (
    <g>
      <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx="18" className={styles.dim} />
      <rect x="26" y="140" width="148" height="110" rx="14" className={styles.sheet} />
      <image href={APP_ICON} x="38" y="152" width="26" height="26" />
      <text x="72" y="170" className={styles.dialogTitle}>{ART.dialogTitle}</text>
      <text x="38" y="198" className={styles.menuText}>{ART.siteTitle}</text>
      <text x="62" y="234" className={styles.menuText}>{ART.dialogCancel}</text>
      <rect x="112" y="216" width="52" height="26" rx="13" className={styles.primaryPill} />
      <text x="138" y="234" textAnchor="middle" className={styles.pillText}>{ART.dialogInstall}</text>
      <Highlight cx={138} cy={229} r={22} />
    </g>
  );
}

function IosAddScreen() {
  return (
    <g>
      <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx="18" className={styles.sheetBg} />
      <text x="24" y="50" className={styles.menuText}>{ART.iosCancel}</text>
      <text x="168" y="50" textAnchor="end" className={styles.menuTextActive}>{ART.iosAdd}</text>
      <Highlight cx={156} cy={45} r={18} />
      <rect x="22" y="70" width="156" height="60" rx="10" className={styles.sheet} />
      <image href={APP_ICON} x="32" y="80" width="40" height="40" />
      <text x="82" y="98" className={styles.dialogTitle}>{ART.siteTitle}</text>
      <rect x="82" y="108" width="80" height="6" rx="3" className={styles.line} />
    </g>
  );
}

/**
 * Gambar HP sederhana untuk satu langkah instal.
 * platform: 'android' | 'ios'; scene: nama adegan dari content/install-guide.json.
 * Gambar diberi aria-label ringkas; teks langkah lengkap tetap ada di daftar langkah di sampingnya.
 */
export default function PhoneIllustration({ platform, scene, label }) {
  const host = (typeof window !== 'undefined' && window.location.host) || ART.address;
  return (
    <svg viewBox="0 0 200 400" className={styles.phone} role="img" aria-label={label}>
      <rect x="2" y="2" width="196" height="396" rx="28" className={styles.frame} />
      <rect x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx="18" className={styles.screen} />
      {/* Status bar */}
      <rect x="80" y="22" width="40" height="6" rx="3" className={styles.notch} />
      {platform === 'ios' ? <IosScene scene={scene} host={host} /> : <AndroidScene scene={scene} host={host} />}
    </svg>
  );
}
