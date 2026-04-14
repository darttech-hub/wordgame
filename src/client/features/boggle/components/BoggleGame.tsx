import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useBoggleStore } from '../store.js';
import styles from './BoggleGame.module.css';

function scoreClass(score: number): string {
  if (score >= 11) return styles.wordTag11 ?? '';
  if (score >= 5) return styles.wordTag5 ?? '';
  if (score >= 3) return styles.wordTag3 ?? '';
  if (score >= 2) return styles.wordTag2 ?? '';
  return styles.wordTag1 ?? '';
}

function scoreWord(word: string): number {
  const len = word.length;
  if (len >= 8) return 11;
  const s: Record<number, number> = { 3: 1, 4: 1, 5: 2, 6: 3, 7: 5 };
  return s[len] ?? 0;
}

export function BoggleGame() {
  const {
    game, selectedPath, currentWord, timeLeft, isLoading, error, finishResult,
    startGame, selectCell, clearSelection, submitWord, finishGame, tick, reset,
  } = useBoggleStore();

  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { startGame(); }, []);

  useEffect(() => {
    if (game?.isActive) {
      tickRef.current = setInterval(() => tick(), 1000);
    } else {
      if (tickRef.current) clearInterval(tickRef.current);
    }
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [game?.isActive]);

  if (!game) return <div style={{ textAlign: 'center', padding: '2rem' }}>불러오는 중...</div>;

  const timerPct = (timeLeft / game.timeLimit) * 100;
  const isLowTime = timeLeft <= 30;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <div className={styles.score}>{game.totalScore}점</div>
          <div className={styles.foundCount}>{game.foundWords.length}개 찾음 / 전체 {game.totalValidWords}개</div>
        </div>
        <div style={{ fontSize: '1.1rem', fontWeight: 700, color: isLowTime ? '#dc3545' : '#333' }}>
          {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
        </div>
      </div>

      {/* Timer bar */}
      <div className={styles.timerBar}>
        <div
          className={[styles.timerFill, isLowTime ? styles.timerFillLow : ''].join(' ')}
          style={{ width: `${timerPct}%` }}
        />
      </div>

      {/* Grid */}
      <div className={styles.grid}>
        {game.grid.flat().map((letter, idx) => {
          const row = Math.floor(idx / 4);
          const col = idx % 4;
          const isSelected = selectedPath.some(p => p.row === row && p.col === col);
          return (
            <button
              key={idx}
              className={[styles.cell, isSelected ? styles.cellSelected : '', !game.isActive ? styles.cellDisabled : ''].join(' ')}
              onClick={() => game.isActive && selectCell(row, col)}
              disabled={!game.isActive}
            >
              {letter}
            </button>
          );
        })}
      </div>

      {/* Current word */}
      <div className={[styles.currentWord, currentWord.length >= 3 ? styles.currentWordValid : styles.currentWordInvalid].join(' ')}>
        {currentWord || '—'}
      </div>

      {error && <p className={styles.error}>{error}</p>}

      <div className={styles.actions}>
        <button className={[styles.btn, styles.btnSecondary].join(' ')} onClick={clearSelection} disabled={!game.isActive || selectedPath.length === 0}>
          지우기
        </button>
        <button className={[styles.btn, styles.btnPrimary].join(' ')} onClick={submitWord} disabled={!game.isActive || currentWord.length < 3 || isLoading}>
          제출
        </button>
        {game.isActive && (
          <button className={[styles.btn, styles.btnDanger].join(' ')} onClick={finishGame} disabled={isLoading}>
            종료
          </button>
        )}
      </div>

      {/* Found words */}
      <div className={styles.foundWords}>
        {game.foundWords.map(w => (
          <span key={w} className={[styles.wordTag, scoreClass(scoreWord(w))].join(' ')}>
            {w} ({scoreWord(w)})
          </span>
        ))}
      </div>

      {/* Result overlay */}
      <AnimatePresence>
        {finishResult && (
          <motion.div className={styles.overlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className={styles.overlayBox} initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: 'spring' as const }}>
              <h3>게임 종료!</h3>
              <p>점수: {finishResult.totalScore}점 ({finishResult.foundWords.length}/{finishResult.totalValidWords}개)</p>
              <div className={styles.allWordsList}>
                {finishResult.allValidWords.map(w => (
                  <span key={w} className={[styles.allWordTag, finishResult.foundWords.includes(w) ? styles.allWordTagFound : ''].join(' ')}>
                    {w}
                  </span>
                ))}
              </div>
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
