import type { TileStatus } from '../../../lib/api.js';
import styles from './WordleKeyboard.module.css';

const ROWS = [
  ['Q','W','E','R','T','Y','U','I','O','P'],
  ['A','S','D','F','G','H','J','K','L'],
  ['ENTER','Z','X','C','V','B','N','M','⌫'],
];

interface WordleKeyboardProps {
  letterStatuses: Record<string, TileStatus>;
  onKey: (key: string) => void;
  disabled?: boolean;
}

export function WordleKeyboard({ letterStatuses, onKey, disabled }: WordleKeyboardProps) {
  return (
    <div className={styles.keyboard}>
      {ROWS.map((row, i) => (
        <div key={i} className={styles.row}>
          {row.map(key => {
            const status = letterStatuses[key];
            return (
              <button
                key={key}
                className={`${styles.key} ${key.length > 1 ? styles.wide : ''} ${status ? styles[status] : ''}`}
                onClick={() => !disabled && onKey(key)}
                disabled={disabled}
              >
                {key}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
