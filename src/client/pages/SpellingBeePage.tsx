import { SpellingBeeGame } from '../features/spellingbee/components/SpellingBeeGame.js';
import styles from './SpellingBeePage.module.css';

export function SpellingBeePage() {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Spelling Bee</h1>
        <p className={styles.subtitle}>
          7개의 글자로 최대한 많은 단어를 만들어 보세요. 중앙 글자(노란색)는 반드시 포함해야 합니다.
        </p>
      </div>
      <SpellingBeeGame />
    </div>
  );
}
