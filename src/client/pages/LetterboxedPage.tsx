import { LetterboxedGame } from '../features/letterboxed/components/LetterboxedGame.js';
import styles from './LetterboxedPage.module.css';

export function LetterboxedPage() {
  return (
    <div className={styles.page}>
      <LetterboxedGame />
    </div>
  );
}
