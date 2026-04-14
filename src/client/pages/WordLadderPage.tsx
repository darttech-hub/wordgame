import { WordLadderGame } from '../features/wordladder/components/WordLadderGame.js';
import styles from './WordLadderPage.module.css';

export function WordLadderPage() {
  return (
    <div className={styles.page}>
      <WordLadderGame />
    </div>
  );
}
