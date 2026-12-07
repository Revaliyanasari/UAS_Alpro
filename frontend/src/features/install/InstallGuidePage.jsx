import { useMemo, useState } from 'react';
import PageShell from '../../components/ui/PageShell.jsx';
import Button from '../../components/ui/Button.jsx';
import SpeechBubble from '../../components/ui/SpeechBubble.jsx';
import Tata from '../../components/tata/Tata.jsx';
import PhoneIllustration from './PhoneIllustration.jsx';
import { detectEnvironment, pickStatus, promptInstall, useInstallPrompt } from '../../pwa/installPrompt.js';
import copy from '../../content/install-guide.json';
import styles from './InstallGuidePage.module.css';

const TABS = ['android', 'ios'];

/**
 * Halaman "Cara Instal Aplikasi".
 * - Kotak status: memeriksa apakah perangkat ini bisa memasang aplikasi (HTTPS, service worker, browser).
 *   Bila Chrome/Edge sudah menawarkan instal, tombol "Pasang sekarang" memunculkan dialog instal ASLI browser.
 * - Dua tab terpisah (Android / iPhone), terbuka otomatis sesuai perangkat.
 * - Langkah dipilih manual (ketuk langkah atau Sebelumnya/Berikutnya) — tidak ada pindah otomatis.
 */
export default function InstallGuidePage() {
  const env = useMemo(() => detectEnvironment(), []);
  const install = useInstallPrompt();
  const [tab, setTab] = useState(env.platform === 'ios' ? 'ios' : 'android');
  const [step, setStep] = useState(0);
  const [outcome, setOutcome] = useState(null); // hasil dialog instal: 'accepted' | 'dismissed'

  const guide = copy.guides[tab];
  const steps = guide.steps;
  const current = steps[step];
  const statusKey = outcome ?? pickStatus(env, install);
  const canPromptNow = install.canPrompt && !outcome && statusKey === 'ready';

  const chooseTab = (next) => {
    setTab(next);
    setStep(0);
  };

  // Tombol panah kiri/kanan berpindah tab (pola tab yang lazim untuk keyboard).
  const onTabKey = (e) => {
    const i = TABS.indexOf(tab);
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
    chooseTab(next);
    document.getElementById(`install-tab-${next}`)?.focus();
  };

  const handleInstall = async () => {
    const result = await promptInstall();
    if (result !== 'unavailable') setOutcome(result);
  };

  return (
    <PageShell title={copy.title} backTo="/" wide>
      <div className={styles.intro}>
        <Tata state="waving" size="sm" />
        <SpeechBubble tail="left">{copy.intro}</SpeechBubble>
      </div>

      {statusKey && (
        <section className={[styles.status, statusKey === 'installed' || statusKey === 'accepted' || statusKey === 'ready' ? styles.statusOk : ''].join(' ')}>
          <p className={styles.statusText}>{copy.status[statusKey]}</p>
          {canPromptNow && (
            <Button onClick={handleInstall} className={styles.installButton}>
              {copy.status.installNow}
            </Button>
          )}
          {['insecure', 'inAppBrowser', 'noServiceWorker', 'iosOtherBrowser'].includes(statusKey) && (
            <p className={styles.statusNote}>{copy.status.fallback}</p>
          )}
        </section>
      )}

      <div className={styles.tabs} role="tablist" aria-label={copy.tabs.label}>
        {TABS.map((key) => (
          <button
            key={key}
            id={`install-tab-${key}`}
            type="button"
            role="tab"
            aria-selected={tab === key}
            aria-controls="install-panel"
            tabIndex={tab === key ? 0 : -1}
            className={[styles.tab, styles[`tab-${key}`], tab === key ? styles.tabActive : ''].join(' ')}
            onClick={() => chooseTab(key)}
            onKeyDown={onTabKey}
          >
            {copy.tabs[key]}
          </button>
        ))}
      </div>

      <section id="install-panel" role="tabpanel" aria-labelledby={`install-tab-${tab}`} className={styles.panel}>
        <div className={styles.visual}>
          {/* key → gambar dibuat ulang tiap langkah, sehingga sorotan muncul lagi dengan halus */}
          <PhoneIllustration key={`${tab}-${step}`} platform={tab} scene={current.scene} label={current.text} />
          <p className={styles.counter} aria-live="polite">
            {copy.nav.stepOf.replace('{n}', step + 1).replace('{total}', steps.length)}
          </p>
          <div className={styles.stepNav}>
            <Button variant="secondary" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
              {copy.nav.prev}
            </Button>
            <Button onClick={() => setStep((s) => s + 1)} disabled={step === steps.length - 1}>
              {copy.nav.next}
            </Button>
          </div>
        </div>

        <ol className={styles.steps}>
          {steps.map((s, i) => (
            <li key={s.text}>
              <button
                type="button"
                className={[styles.step, i === step ? styles.stepActive : '', i < step ? styles.stepDone : ''].join(' ')}
                aria-current={i === step ? 'step' : undefined}
                onClick={() => setStep(i)}
              >
                <span className={styles.stepNumber} aria-hidden="true">
                  {i + 1}
                </span>
                <span>{s.text}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <div className={styles.footer}>
        <Button to="/" variant="secondary" block>
          {copy.nav.home}
        </Button>
      </div>
    </PageShell>
  );
}
