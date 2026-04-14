import { CryptogramGame } from '../features/cryptogram/components/CryptogramGame.js';
import styles from './CryptogramPage.module.css';

export function CryptogramPage() {
  return (
    <div className={styles.page}>
      <CryptogramGame />
    </div>
  );
}
