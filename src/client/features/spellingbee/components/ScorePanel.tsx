import { motion } from 'framer-motion';
import styles from './ScorePanel.module.css';

const LEVELS = [
  'Beginner', 'Good Start', 'Moving Up', 'Good',
  'Solid', 'Nice', 'Great', 'Amazing', 'Genius',
];

interface ScorePanelProps {
  totalScore: number;
  maxScore: number;
  level: string;
  foundCount: number;
  validWordCount: number;
}

export function ScorePanel({ totalScore, maxScore, level, foundCount, validWordCount }: ScorePanelProps) {
  const ratio = maxScore > 0 ? Math.min(totalScore / maxScore, 1) : 0;
  const levelIdx = LEVELS.indexOf(level);

  return (
    <div className={styles.panel}>
      {/* 점수 + 레벨 뱃지 */}
      <div className={styles.topRow}>
        <div className={styles.scoreBox}>
          <span className={styles.scoreNum}>{totalScore}</span>
          <span className={styles.scoreMax}> / {maxScore}</span>
        </div>
        <motion.div
          key={level}
          className={styles.levelBadge}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring' as const, stiffness: 400, damping: 20 }}
        >
          {level}
        </motion.div>
        <div className={styles.wordCount}>
          {foundCount} / {validWordCount} words
        </div>
      </div>

      {/* 레벨 진행 바 */}
      <div className={styles.levelBar}>
        {LEVELS.map((l, i) => (
          <div
            key={l}
            className={[styles.levelDot, i <= levelIdx ? styles.levelDotActive : ''].join(' ')}
            title={l}
          />
        ))}
      </div>

      {/* 프로그레스 바 */}
      <div className={styles.progressTrack}>
        <motion.div
          className={styles.progressFill}
          animate={{ width: `${ratio * 100}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}
