import { AnimatePresence, motion } from 'framer-motion';
import styles from './FoundWordsList.module.css';

interface FoundWordsListProps {
  foundWords: string[];
  pangramWords?: string[];
}

export function FoundWordsList({ foundWords, pangramWords = [] }: FoundWordsListProps) {
  const sorted = [...foundWords].sort();

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        찾은 단어 <span className={styles.count}>{foundWords.length}개</span>
      </div>
      <div className={styles.wordList}>
        <AnimatePresence>
          {sorted.map(word => {
            const isPangram = pangramWords.includes(word);
            return (
              <motion.span
                key={word}
                className={[styles.word, isPangram ? styles.wordPangram : ''].join(' ')}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {word}
                {isPangram && <span className={styles.pangramStar}>★</span>}
              </motion.span>
            );
          })}
        </AnimatePresence>
        {foundWords.length === 0 && (
          <span className={styles.empty}>아직 단어를 찾지 못했습니다</span>
        )}
      </div>
    </div>
  );
}
