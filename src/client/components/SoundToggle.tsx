import { useState } from 'react';
import styles from './SoundToggle.module.css';

export function SoundToggle() {
  const [enabled, setEnabled] = useState(false);

  return (
    <button
      className={styles.btn}
      onClick={() => setEnabled(v => !v)}
      aria-label={enabled ? '사운드 끄기' : '사운드 켜기'}
      title={enabled ? '사운드 끄기' : '사운드 켜기'}
    >
      {enabled ? '🔊' : '🔇'}
    </button>
  );
}
