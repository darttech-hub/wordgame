import { useEffect, useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCrosswordStore } from '../store.js';
import { CrosswordGrid } from './CrosswordGrid.js';
import { CluePanel } from './CluePanel.js';
import styles from './CrosswordGame.module.css';

const DIFFICULTIES = [
  { value: undefined as string | undefined, label: 'Any' },
  { value: 'easy' as string | undefined, label: 'Easy' },
  { value: 'medium' as string | undefined, label: 'Medium' },
];

export function CrosswordGame() {
  const {
    game,
    selectedCell,
    selectedClue,
    errors,
    isLoading,
    error,
    startGame,
    selectCell,
    selectClue,
    inputLetter,
    deleteLetter,
    checkAnswers,
    requestHint,
    reset,
  } = useCrosswordStore();

  const [currentDiff, setCurrentDiff] = useState<string | undefined>(undefined);

  // 게임 초기 시작
  useEffect(() => {
    if (!game) startGame();
  }, []);

  // 키보드 입력 처리
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!game || !game.isActive || !selectedCell) return;

      if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
        e.preventDefault();
        inputLetter(e.key.toUpperCase());
        return;
      }

      if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        deleteLetter();
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        if (!selectedClue || !game) return;
        const clues = game.clues;
        const idx = clues.findIndex(
          c => c.number === selectedClue.number && c.direction === selectedClue.direction,
        );
        const nextIdx = e.shiftKey
          ? (idx - 1 + clues.length) % clues.length
          : (idx + 1) % clues.length;
        const next = clues[nextIdx]!;
        selectClue(next.number, next.direction);
      }
    },
    [game, selectedCell, selectedClue, inputLetter, deleteLetter, selectClue],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const activeClue = selectedClue
    ? game?.clues.find(c => c.number === selectedClue.number && c.direction === selectedClue.direction)
    : null;

  return (
    <div className={styles.container}>
      {/* 난이도 선택 */}
      <div className={styles.difficultyRow}>
        {DIFFICULTIES.map(d => (
          <button
            key={d.label}
            className={[styles.diffBtn, currentDiff === d.value ? styles.diffBtnActive : ''].join(' ')}
            onClick={() => {
              setCurrentDiff(d.value);
              reset();
              startGame(d.value);
            }}
          >
            {d.label}
          </button>
        ))}
      </div>

      {/* 선택된 클루 표시 */}
      {activeClue && (
        <div className={styles.activeClueBar}>
          <span className={styles.activeClueNum}>
            {activeClue.number} {activeClue.direction === 'across' ? 'Across' : 'Down'}
          </span>
          {activeClue.clue}
        </div>
      )}

      {/* 격자 */}
      {game && (
        <CrosswordGrid
          game={game}
          selectedCell={selectedCell}
          selectedClue={selectedClue}
          errors={errors}
          onCellClick={selectCell}
        />
      )}

      {/* 클루 패널 */}
      {game && (
        <CluePanel
          game={game}
          selectedClue={selectedClue}
          onSelectClue={selectClue}
        />
      )}

      {/* 액션 바 */}
      <div className={styles.actionBar}>
        <button
          className={[styles.btn, styles.btnCheck].join(' ')}
          onClick={checkAnswers}
          disabled={!game?.isActive || isLoading}
        >
          Check
        </button>

        {selectedClue && (
          <button
            className={[styles.btn, styles.btnHint].join(' ')}
            onClick={() => requestHint(selectedClue.number, selectedClue.direction)}
            disabled={!game?.isActive || isLoading || (game?.hintCount ?? 0) >= (game?.maxHints ?? 3)}
          >
            Hint
            <span className={styles.hintBadge}>
              {' '}({game ? game.maxHints - game.hintCount : 0} left)
            </span>
          </button>
        )}

        <button
          className={styles.btn}
          onClick={() => { reset(); startGame(currentDiff); }}
          disabled={isLoading}
        >
          New Game
        </button>
      </div>

      {/* 상태 표시 */}
      {game && (
        <div className={styles.status}>
          <span>입력: {game.attempts}회</span>
          <span>난이도: {game.difficulty}</span>
        </div>
      )}

      {error && <div className={styles.errorMsg}>{error}</div>}

      {/* 완성 오버레이 */}
      <AnimatePresence>
        {game?.isWon && (
          <motion.div
            className={styles.overlay}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className={styles.overlayCard}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring' as const, stiffness: 300, damping: 20 }}
            >
              <div className={styles.overlayTitle}>Solved! 🎉</div>
              <div className={styles.overlayStats}>
                {game.attempts}회 입력으로 완성했습니다!
              </div>
              <button
                className={styles.overlayBtn}
                onClick={() => { reset(); startGame(currentDiff); }}
              >
                다음 퍼즐
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
