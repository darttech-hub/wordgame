import { Link } from 'react-router';
import styles from './GameCard.module.css';

interface GameCardProps {
  to: string;
  icon: string;
  title: string;
  description: string;
  badge: string;
  variant: 'baseball' | 'wordle' | 'hangman';
}

export function GameCard({ to, icon, title, description, badge, variant }: GameCardProps) {
  return (
    <Link to={to} className={`${styles.card} ${styles[variant]}`}>
      <div className={styles.icon}>{icon}</div>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.description}>{description}</p>
      <span className={styles.badge}>{badge}</span>
    </Link>
  );
}
