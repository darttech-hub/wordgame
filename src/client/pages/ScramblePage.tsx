import { ScrambleGame } from '../features/scramble/components/ScrambleGame.js';
import styles from './ScramblePage.module.css';

export function ScramblePage() {
  return (
    <div className={styles.page}>
      <ScrambleGame />
    </div>
  );
}
