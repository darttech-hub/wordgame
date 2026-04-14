import { motion } from 'framer-motion';
import styles from './TimerRing.module.css';

interface Props {
  timeLeft: number;
  timeLimit: number;
}

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function TimerRing({ timeLeft, timeLimit }: Props) {
  const ratio = timeLimit > 0 ? timeLeft / timeLimit : 0;
  const offset = CIRCUMFERENCE * (1 - ratio);
  const isWarning = timeLeft <= 10;

  return (
    <div className={styles.wrapper}>
      <svg width="100" height="100" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          stroke="var(--color-surface)"
          strokeWidth="8"
        />
        <motion.circle
          cx="50"
          cy="50"
          r={RADIUS}
          fill="none"
          stroke={isWarning ? '#ef4444' : 'var(--color-primary)'}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          transform="rotate(-90 50 50)"
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.5, ease: 'linear' }}
        />
      </svg>
      <span className={`${styles.label} ${isWarning ? styles.warning : ''}`}>
        {timeLeft}
      </span>
    </div>
  );
}
