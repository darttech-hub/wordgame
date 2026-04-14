import { motion } from 'framer-motion';
import type { CrosswordGame } from '../../../lib/api.js';
import styles from './CrosswordGrid.module.css';

interface Props {
  game: CrosswordGame;
  selectedCell: { row: number; col: number } | null;
  selectedClue: { number: number; direction: 'across' | 'down' } | null;
  errors: Array<{ row: number; col: number }>;
  onCellClick: (row: number, col: number) => void;
}

function isCellInClue(
  game: CrosswordGame,
  row: number,
  col: number,
  clue: { number: number; direction: 'across' | 'down' },
): boolean {
  const c = game.clues.find(c => c.number === clue.number && c.direction === clue.direction);
  if (!c) return false;
  if (c.direction === 'across') {
    return c.startRow === row && col >= c.startCol && col < c.startCol + c.length;
  }
  return c.startCol === col && row >= c.startRow && row < c.startRow + c.length;
}

export function CrosswordGrid({ game, selectedCell, selectedClue, errors, onCellClick }: Props) {
  return (
    <div className={styles.grid} role="grid" aria-label="크로스워드 격자">
      {game.gridMeta.map((row, r) =>
        row.map((cell, c) => {
          if (cell.isBlocked) {
            return (
              <div
                key={`${r}-${c}`}
                className={styles.blocked}
                role="gridcell"
                aria-label="입력불가"
              />
            );
          }

          const isSelected = selectedCell?.row === r && selectedCell?.col === c;
          const isHighlighted = !isSelected && selectedClue !== null && isCellInClue(game, r, c, selectedClue);
          const isSolved = selectedClue !== null && game.solvedClues.length > 0 && (() => {
            // 완성된 클루에 속하는 셀이면 solved 스타일
            return game.clues.some(cl => {
              if (!game.solvedClues.includes(cl.number)) return false;
              if (cl.direction === 'across') {
                return cl.startRow === r && c >= cl.startCol && c < cl.startCol + cl.length;
              }
              return cl.startCol === c && r >= cl.startRow && r < cl.startRow + cl.length;
            });
          })();
          const hasError = errors.some(e => e.row === r && e.col === c);
          const letter = game.filledGrid[r]![c];

          const cellClass = [
            styles.cell,
            isSelected ? styles.selected : '',
            isHighlighted ? styles.highlighted : '',
            !isSelected && !isHighlighted && isSolved ? styles.solved : '',
            hasError ? styles.error : '',
          ].filter(Boolean).join(' ');

          return (
            <motion.div
              key={`${r}-${c}`}
              className={cellClass}
              role="gridcell"
              aria-label={`행${r + 1} 열${c + 1}${letter ? ` (${letter})` : ''}`}
              onClick={() => onCellClick(r, c)}
              animate={hasError ? { x: [0, -4, 4, -4, 0] } : {}}
              transition={{ duration: 0.3 }}
            >
              {cell.number !== null && (
                <span className={styles.number}>{cell.number}</span>
              )}
              {letter}
            </motion.div>
          );
        })
      )}
    </div>
  );
}
