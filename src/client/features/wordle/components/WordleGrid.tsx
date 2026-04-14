import { motion } from 'framer-motion';
import type { WordleGame, Tile } from '../../../lib/api.js';
import styles from './WordleGrid.module.css';

interface WordleGridProps {
  game: WordleGame;
  currentGuess: string;
}

export function WordleGrid({ game, currentGuess }: WordleGridProps) {
  const { wordLength, maxAttempts, guesses } = game;
  const submittedRows = guesses.length;

  return (
    <div className={styles.grid}>
      {Array.from({ length: maxAttempts }, (_, rowIdx) => {
        const submitted = rowIdx < submittedRows ? guesses[rowIdx] : null;
        const isCurrent = rowIdx === submittedRows && game.isActive;

        return (
          <div key={rowIdx} className={styles.row}>
            {Array.from({ length: wordLength }, (_, colIdx) => {
              if (submitted) {
                const tile: Tile = submitted.result.tiles[colIdx];
                return (
                  <motion.div
                    key={colIdx}
                    className={`${styles.tile} ${styles[tile.status]} ${styles.flipped}`}
                    initial={{ rotateX: 0 }}
                    animate={{ rotateX: [0, -90, 0] }}
                    transition={{ duration: 0.5, delay: colIdx * 0.1 }}
                  >
                    {tile.letter}
                  </motion.div>
                );
              }

              if (isCurrent) {
                const letter = currentGuess[colIdx] ?? '';
                return (
                  <div
                    key={colIdx}
                    className={`${styles.tile} ${letter ? styles.active : ''}`}
                  >
                    {letter}
                  </div>
                );
              }

              return (
                <div key={colIdx} className={styles.tile} />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
