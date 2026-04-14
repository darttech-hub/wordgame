import { useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useWordSearchStore } from '../store.js';
import type { WordPlacement } from '../../../lib/api.js';
import styles from './WordSearchGame.module.css';

type DirDelta = [number, number];
const DIR_DELTA: Record<string, DirDelta> = {
  right: [0, 1], left: [0, -1], down: [1, 0], up: [-1, 0],
  'down-right': [1, 1], 'down-left': [1, -1], 'up-right': [-1, 1], 'up-left': [-1, -1],
};

function placementCells(p: WordPlacement): Set<string> {
  const cells = new Set<string>();
  const [dr, dc] = DIR_DELTA[p.direction] ?? [0, 1];
  for (let i = 0; i < p.word.length; i++) {
    cells.add(`${p.startRow + dr * i},${p.startCol + dc * i}`);
  }
  return cells;
}

function getSelectionCells(
  dragStart: { row: number; col: number } | null,
  dragEnd: { row: number; col: number } | null,
): Set<string> {
  if (!dragStart || !dragEnd) return new Set();
  const dr = dragEnd.row - dragStart.row;
  const dc = dragEnd.col - dragStart.col;
  const len = Math.max(Math.abs(dr), Math.abs(dc));
  if (len === 0) return new Set([`${dragStart.row},${dragStart.col}`]);
  const stepR = dr === 0 ? 0 : dr / Math.abs(dr);
  const stepC = dc === 0 ? 0 : dc / Math.abs(dc);
  const cells = new Set<string>();
  for (let i = 0; i <= len; i++) {
    cells.add(`${dragStart.row + stepR * i},${dragStart.col + stepC * i}`);
  }
  return cells;
}

const FOUND_COLORS = [
  styles.foundColor0, styles.foundColor1, styles.foundColor2, styles.foundColor3,
  styles.foundColor4, styles.foundColor5, styles.foundColor6, styles.foundColor7,
  styles.foundColor8, styles.foundColor9, styles.foundColor10, styles.foundColor11,
];

const THEMES_LABELS: Record<string, string> = {
  animals: 'Animals', fruits: 'Fruits', countries: 'Countries', sports: 'Sports',
  colors: 'Colors', space: 'Space', food: 'Food', music: 'Music',
};

export function WordSearchGame() {
  const {
    game, dragStart, dragEnd, isDragging, hintedPlacements, isLoading, error,
    startGame, startDrag, updateDrag, endDrag, requestHint, clearError, reset,
  } = useWordSearchStore();

  useEffect(() => { startGame(); }, []);

  const handleMouseDown = useCallback((row: number, col: number) => {
    if (!game?.isActive) return;
    startDrag(row, col);
  }, [game?.isActive, startDrag]);

  const handleMouseEnter = useCallback((row: number, col: number) => {
    updateDrag(row, col);
  }, [updateDrag]);

  const handleMouseUp = useCallback(() => {
    if (isDragging) endDrag();
  }, [isDragging, endDrag]);

  if (!game) return <div style={{ textAlign: 'center', padding: '2rem' }}>불러오는 중...</div>;

  const N = game.grid.length;

  // Build cell state maps
  const foundCellMap = new Map<string, number>();
  if (game.placements) {
    game.placements
      .filter(p => game.foundWords.includes(p.word))
      .forEach((p, colorIdx) => {
        placementCells(p).forEach(key => foundCellMap.set(key, colorIdx % FOUND_COLORS.length));
      });
  }

  const hintCellSet = new Set<string>();
  hintedPlacements.forEach(p => placementCells(p).forEach(k => hintCellSet.add(k)));

  const selectionCells = getSelectionCells(dragStart, dragEnd);

  const themeLabel = THEMES_LABELS[game.theme] ?? game.theme;

  return (
    <div className={styles.game} onMouseUp={handleMouseUp} onMouseLeave={() => isDragging && endDrag()}>
      {/* Theme header */}
      <div className={styles.themeHeader}>
        <span className={styles.themeLabel}>{themeLabel}</span>
        <span className={styles.themeTag}>Word Search</span>
        <span className={styles.progress}>
          {game.foundWords.length}/{game.hiddenWords.length}
        </span>
      </div>

      <div className={styles.gameBody}>
        {/* Grid */}
        <div className={styles.gridWrapper}>
          <div
            className={styles.grid}
            style={{ gridTemplateColumns: `repeat(${N}, 1fr)` }}
          >
            {game.grid.map((row, r) =>
              row.map((letter, c) => {
                const key = `${r},${c}`;
                const foundColorIdx = foundCellMap.get(key);
                const isFound = foundColorIdx !== undefined;
                const isHinted = hintCellSet.has(key);
                const isSelected = selectionCells.has(key);

                return (
                  <div
                    key={key}
                    className={[
                      styles.cell,
                      isFound ? `${styles.cellFound} ${FOUND_COLORS[foundColorIdx] ?? ''}` : '',
                      isHinted && !isFound ? styles.cellHinted : '',
                      isSelected && !isFound ? styles.cellSelected : '',
                    ].join(' ')}
                    onMouseDown={() => handleMouseDown(r, c)}
                    onMouseEnter={() => handleMouseEnter(r, c)}
                  >
                    {letter}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Word list */}
        <div className={styles.wordList}>
          <div className={styles.wordListTitle}>찾을 단어</div>
          {game.hiddenWords.map(word => {
            const isFound = game.foundWords.includes(word);
            const isHinted = hintedPlacements.some(p => p.word === word);
            return (
              <div
                key={word}
                className={[
                  styles.wordItem,
                  isFound ? styles.wordFound : '',
                  isHinted && !isFound ? styles.wordHinted : '',
                ].join(' ')}
              >
                {isFound && <span className={styles.checkIcon}>✓</span>}
                {word}
              </div>
            );
          })}
        </div>
      </div>

      {/* Controls */}
      <div className={styles.controls}>
        <button
          className={styles.hintBtn}
          onClick={requestHint}
          disabled={!game.isActive || game.hintCount <= 0 || isLoading}
        >
          힌트 ({game.hintCount}회 남음)
        </button>
        <button className={styles.newGameBtn} onClick={() => { reset(); startGame(); }}>
          새 게임
        </button>
      </div>

      {error && (
        <div className={styles.error} onClick={clearError}>{error}</div>
      )}

      {/* Result overlay */}
      <AnimatePresence>
        {!game.isActive && game.isWon && (
          <motion.div className={styles.resultOverlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className={styles.resultCard} initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: 'spring' as const }}>
              <div className={styles.resultIcon}>🎉</div>
              <h3 className={styles.resultTitle}>완성!</h3>
              <p className={styles.resultSub}>모든 단어를 찾았습니다!</p>
              <button className={styles.resultBtn} onClick={() => { reset(); startGame(); }}>
                새 게임
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
