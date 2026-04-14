import { WordChainGame } from '../features/wordchain/components/WordChainGame.js';
import styles from './WordChainPage.module.css';

export function WordChainPage() {
  return (
    <div className={styles.page}>
      <WordChainGame />
    </div>
  );
}
