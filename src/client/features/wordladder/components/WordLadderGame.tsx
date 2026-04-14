import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useWordLadderStore } from '../store.js';
import styles from './WordLadderGame.module.css';

function DiffWord({ word, prev }: { word: string; prev?: string }) {
  return (
    <div className={styles.wordBox}>
      {word.split('').map((letter, i) => (
        <span
          key={i}
          className={[styles.letter, prev && prev[i] !== letter ? styles.letterChanged : ''].join(' ')}
        >
          {letter}
        </span>
      ))}
    </div>
  );
}

export function WordLadderGame() {
  const { game, currentInput, isLoading, error, startGame, submitGuess, setInput, reset } =
    useWordLadderStore();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { startGame(); }, []);

  useEffect(() => {
    if (game?.isActive) inputRef.current?.focus();
  }, [game?.steps?.length]);

  if (!game) {
    return <div style={{ textAlign: 'center', padding: '2rem' }}>불러오는 중...</div>;
  }

  const stepsCount = game.steps.length - 1;
  const isOptimal = stepsCount <= game.optimalSteps;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2>{game.startWord} → {game.targetWord}</h2>
        <p className={styles.puzzle}>한 번에 한 글자만 바꿔서 목표 단어에 도달하세요</p>
        <p className={styles.optimal}>최적 단계: {game.optimalSteps}단계</p>
      </div>

      <div className={styles.ladder}>
        <AnimatePresence>
          {game.steps.map((word, idx) => (
            <motion.div
              key={`${word}-${idx}`}
              className={styles.wordRow}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ type: 'spring' as const, stiffness: 300, damping: 25 }}
            >
              <DiffWord word={word} prev={idx > 0 ? game.steps[idx - 1] : undefined} />
            </motion.div>
          ))}
        </AnimatePresence>

        {game.isActive && (
          <div className={styles.arrow}>↓</div>
        )}

        {/* Target word (always shown) */}
        <div className={[styles.wordRow].join(' ')}>
          <div className={[styles.wordBox, styles.wordBoxTarget].join(' ')}>
            {game.targetWord.split('').map((letter, i) => (
              <span key={i} className={styles.letter}>{letter}</span>
            ))}
          </div>
        </div>
      </div>

      {stepsCount > 0 && (
        <p className={[styles.counter, isOptimal ? styles.counterOptimal : styles.counterOver].join(' ')}>
          {stepsCount}단계 사용 / 최적: {game.optimalSteps}단계
        </p>
      )}

      {game.isActive && (
        <>
          <p className={styles.distance}>목표까지 {game.distanceToTarget}글자 차이</p>
          {error && <p className={styles.error}>{error}</p>}
          <div className={styles.inputRow}>
            <input
              ref={inputRef}
              className={[styles.input, error ? styles.invalid : ''].join(' ')}
              value={currentInput}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submitGuess()}
              maxLength={game.targetWord.length}
              placeholder={`${game.currentWord[0] ?? '?'}...`}
              disabled={isLoading}
            />
            <button
              className={[styles.btn, styles.btnPrimary].join(' ')}
              onClick={submitGuess}
              disabled={isLoading || currentInput.length !== game.targetWord.length}
            >
              제출
            </button>
          </div>
        </>
      )}

      <div style={{ textAlign: 'center' }}>
        <button className={[styles.btn, styles.btnSecondary].join(' ')} onClick={() => { reset(); startGame(); }}>
          새 게임
        </button>
      </div>

      {/* Result Overlay */}
      <AnimatePresence>
        {!game.isActive && (
          <motion.div
            className={styles.overlay}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className={styles.overlayBox}
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring' as const }}
            >
              <h3>{game.isWon ? '완성!' : '게임 종료'}</h3>
              {game.isWon && (
                <p>
                  {stepsCount}단계 완성!{' '}
                  {stepsCount <= game.optimalSteps
                    ? '최적 경로로 완성했습니다!'
                    : `최적은 ${game.optimalSteps}단계였습니다.`}
                </p>
              )}
              <button className={[styles.btn, styles.btnPrimary].join(' ')} onClick={() => { reset(); startGame(); }}>
                새 게임
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
