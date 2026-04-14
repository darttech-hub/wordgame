import { BoggleGame } from '../features/boggle/components/BoggleGame.js';
import styles from './BogglePage.module.css';

export function BogglePage() {
  return (
    <div className={styles.page}>
      <BoggleGame />
    </div>
  );
}
