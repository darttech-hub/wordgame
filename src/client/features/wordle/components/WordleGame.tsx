import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useWordleStore } from '../store.js';
import { WordleGrid } from './WordleGrid.js';
import { WordleKeyboard } from './WordleKeyboard.js';
import styles from './WordleGame.module.css';

export function WordleGame() {
  const {
    game, currentGuess, letterStatuses,
    isLoading, error,
    startGame, submitGuess, addLetter, removeLetter, reset,
  } = useWordleStore();

  // 키보드 이벤트 처리
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!game?.isActive || isLoading) return;
      if (e.key === 'Enter') {
        void submitGuess();
      } else if (e.key === 'Backspace') {
        removeLetter();
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        addLetter(e.key.toUpperCase());
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game, isLoading, submitGuess, addLetter, removeLetter]);

  const handleKeyboard = (key: string) => {
    if (!game?.isActive || isLoading) return;
    if (key === 'ENTER') void submitGuess();
    else if (key === '⌫') removeLetter();
    else addLetter(key);
  };

  if (!game) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.title}>🟩 Wordle</h1>
          <p className={styles.subtitle}>5글자 영단어를 6번 안에 맞춰보세요</p>
        </div>
        <div className={styles.startScreen}>
          <button className={styles.startBtn} onClick={startGame} disabled={isLoading}>
            {isLoading ? '로딩 중...' : '게임 시작'}
          </button>
        </div>
      </div>
    );
  }

  const isOver = !game.isActive;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>🟩 Wordle</h1>
        <p className={styles.subtitle}>{game.attempts} / {game.maxAttempts} 시도</p>
      </div>

      <AnimatePresence>
        {isOver && (
          <motion.div
            className={`${styles.statusBanner} ${game.isWon ? styles.win : styles.lose}`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {game.isWon ? `🎉 정답! (${game.attempts}번째)` : '😢 게임 오버'}
          </motion.div>
        )}
      </AnimatePresence>

      {game.answer && (
        <div className={styles.answerReveal}>
          정답: <strong>{game.answer}</strong>
        </div>
      )}

      <WordleGrid game={game} currentGuess={currentGuess} />

      {error && (
        <motion.p
          className={styles.error}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          {error}
        </motion.p>
      )}

      <WordleKeyboard
        letterStatuses={letterStatuses}
        onKey={handleKeyboard}
        disabled={isLoading || isOver}
      />

      {isOver && (
        <button className={styles.restartBtn} onClick={reset}>
          새 게임
        </button>
      )}
    </div>
  );
}
