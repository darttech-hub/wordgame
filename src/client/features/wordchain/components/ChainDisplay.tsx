import { AnimatePresence, motion } from 'framer-motion';
import type { ChainEntry } from '../store.js';
import styles from './ChainDisplay.module.css';

interface Props {
  entries: ChainEntry[];
}

function highlightChain(word: string, prevWord?: string, nextWord?: string) {
  return word.split('').map((letter, i) => {
    const isLastLetter = i === word.length - 1 && nextWord !== undefined;
    const isFirstLetter = i === 0 && prevWord !== undefined;
    if (isLastLetter || isFirstLetter) {
      return (
        <span key={i} className={styles.highlight}>
          {letter}
        </span>
      );
    }
    return <span key={i}>{letter}</span>;
  });
}

export function ChainDisplay({ entries }: Props) {
  return (
    <div className={styles.container}>
      <AnimatePresence initial={false}>
        {entries.map((entry, idx) => (
          <motion.div
            key={entry.index}
            className={styles.row}
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            layout
          >
            <span className={styles.word}>
              {highlightChain(
                entry.word,
                entries[idx - 1]?.word,
                entries[idx + 1]?.word,
              )}
            </span>
            {idx < entries.length - 1 && (
              <span className={styles.arrow}>→</span>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
