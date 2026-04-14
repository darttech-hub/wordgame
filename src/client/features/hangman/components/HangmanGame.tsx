import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useHangmanStore } from '../store.js';
import { HangmanFigure } from './HangmanFigure.js';
import styles from './HangmanGame.module.css';

const KEYBOARD_ROWS = [
  ['Q','W','E','R','T','Y','U','I','O','P'],
  ['A','S','D','F','G','H','J','K','L'],
  ['Z','X','C','V','B','N','M'],
];

const CATEGORIES = [
  { id: 'fruit',   label: '🍎 과일' },
  { id: 'animal',  label: '🐯 동물' },
  { id: 'country', label: '🌍 나라' },
  { id: 'sport',   label: '⚽ 스포츠' },
  { id: 'color',   label: '🎨 색상' },
];

export function HangmanGame() {
  const { game, isLoading, error, startGame, guessLetter, reset } = useHangmanStore();
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);

  if (!game) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.title}>🎯 Hangman</h1>
          <p className={styles.subtitle}>카테고리를 선택하고 게임을 시작하세요</p>
        </div>
        <div className={styles.startScreen}>
          <div className={styles.categorySelect}>
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                className={`${styles.catBtn} ${selectedCategory === cat.id ? styles.selected : ''}`}
                onClick={() => setSelectedCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>
          <button
            className={styles.startBtn}
            onClick={() => void startGame(selectedCategory)}
            disabled={isLoading}
          >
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
        <h1 className={styles.title}>🎯 Hangman</h1>
        <p className={styles.subtitle}>오답: {game.wrongCount} / {game.maxWrong}</p>
      </div>

      <AnimatePresence>
        {isOver && (
          <motion.div
            className={`${styles.statusBanner} ${game.isWon ? styles.win : styles.lose}`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {game.isWon ? '🎉 정답!' : '😢 게임 오버'}
          </motion.div>
        )}
      </AnimatePresence>

      <div className={styles.gameArea}>
        <div className={styles.figureArea}>
          <HangmanFigure wrongCount={game.wrongCount} />
          <div className={styles.wrongLetters}>
            {game.wrongGuesses.map(l => (
              <span key={l} className={styles.wrongLetter}>{l}</span>
            ))}
          </div>
        </div>

        <div className={styles.wordArea}>
          <span className={styles.category}>
            {CATEGORIES.find(c => c.id === game.category)?.label ?? game.category}
          </span>

          <div className={styles.displayWord}>
            {game.displayWord.map((ch, i) => (
              <motion.div
                key={i}
                className={`${styles.letterSlot} ${ch !== '_' ? styles.revealed : ''}`}
                animate={ch !== '_' ? { scale: [1, 1.2, 1] } : {}}
              >
                {ch !== '_' ? ch : ''}
              </motion.div>
            ))}
          </div>

          {game.word && (
            <div className={styles.answerReveal}>
              정답: <strong>{game.word}</strong>
            </div>
          )}

          {error && <p className={styles.error}>{error}</p>}

          {!isOver && (
            <div className={styles.keyboard}>
              {KEYBOARD_ROWS.map((row, i) => (
                <div key={i} className={styles.kbRow}>
                  {row.map(letter => {
                    const isGuessed = game.guessedLetters.includes(letter);
                    const isWrong = game.wrongGuesses.includes(letter);
                    const isCorrect = isGuessed && !isWrong;
                    return (
                      <button
                        key={letter}
                        className={`${styles.letterBtn} ${isCorrect ? styles.correct : ''} ${isWrong ? styles.wrong : ''}`}
                        onClick={() => void guessLetter(letter)}
                        disabled={isGuessed || isLoading}
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {isOver && (
        <button className={styles.restartBtn} onClick={reset}>
          새 게임
        </button>
      )}
    </div>
  );
}
