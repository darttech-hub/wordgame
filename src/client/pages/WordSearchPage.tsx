import { WordSearchGame } from '../features/wordsearch/components/WordSearchGame.js';
import styles from './WordSearchPage.module.css';

export function WordSearchPage() {
  return (
    <div className={styles.page}>
      <WordSearchGame />
    </div>
  );
}
