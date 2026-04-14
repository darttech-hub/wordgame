import type { CrosswordGame, CrosswordClueMeta } from '../../../lib/api.js';
import styles from './CluePanel.module.css';

interface Props {
  game: CrosswordGame;
  selectedClue: { number: number; direction: 'across' | 'down' } | null;
  onSelectClue: (number: number, direction: 'across' | 'down') => void;
}

function ClueItem({
  clue,
  isActive,
  isSolved,
  onSelect,
}: {
  clue: CrosswordClueMeta;
  isActive: boolean;
  isSolved: boolean;
  onSelect: () => void;
}) {
  const cls = [
    styles.clue,
    isActive ? styles.clueActive : '',
    isSolved ? styles.clueSolved : '',
  ].filter(Boolean).join(' ');

  return (
    <li className={cls} onClick={onSelect} role="button" tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && onSelect()}>
      <span className={styles.clueNumber}>{clue.number}</span>
      <span>{clue.clue}</span>
    </li>
  );
}

export function CluePanel({ game, selectedClue, onSelectClue }: Props) {
  const acrossClues = game.clues.filter(c => c.direction === 'across');
  const downClues = game.clues.filter(c => c.direction === 'down');

  return (
    <div className={styles.panel}>
      <div className={styles.section}>
        <div className={styles.heading}>Across</div>
        <ul className={styles.list}>
          {acrossClues.map(clue => (
            <ClueItem
              key={`${clue.number}-across`}
              clue={clue}
              isActive={selectedClue?.number === clue.number && selectedClue?.direction === 'across'}
              isSolved={game.solvedClues.includes(clue.number)}
              onSelect={() => onSelectClue(clue.number, 'across')}
            />
          ))}
        </ul>
      </div>
      <div className={styles.section}>
        <div className={styles.heading}>Down</div>
        <ul className={styles.list}>
          {downClues.map(clue => (
            <ClueItem
              key={`${clue.number}-down`}
              clue={clue}
              isActive={selectedClue?.number === clue.number && selectedClue?.direction === 'down'}
              isSolved={game.solvedClues.includes(clue.number)}
              onSelect={() => onSelectClue(clue.number, 'down')}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}
