import { ConnectionsGame } from '../features/connections/components/ConnectionsGame.js';
import styles from './ConnectionsPage.module.css';

export function ConnectionsPage() {
  return (
    <div className={styles.page}>
      <ConnectionsGame />
    </div>
  );
}
