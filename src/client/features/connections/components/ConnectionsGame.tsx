import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useConnectionsStore } from '../store.js';
import type { ConnectionsGroupPublic } from '../../../lib/api.js';
import styles from './ConnectionsGame.module.css';

const COLOR_CLASS: Record<string, string> = {
  yellow: styles.groupBannerYellow ?? '',
  green: styles.groupBannerGreen ?? '',
  blue: styles.groupBannerBlue ?? '',
  purple: styles.groupBannerPurple ?? '',
};

function MistakeCounter({ attemptsLeft, max }: { attemptsLeft: number; max: number }) {
  return (
    <div className={styles.mistakeCounter}>
      <span className={styles.mistakeLabel}>남은 기회:</span>
      {Array.from({ length: max }).map((_, i) => (
        <span
          key={i}
          className={[styles.heart, i < attemptsLeft ? styles.heartFull : styles.heartEmpty].join(' ')}
        >
          ♥
        </span>
      ))}
    </div>
  );
}

function GroupBanner({ group }: { group: ConnectionsGroupPublic }) {
  const colorClass = COLOR_CLASS[group.color] ?? '';
  return (
    <motion.div
      className={[styles.groupBanner, colorClass].join(' ')}
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring' as const, stiffness: 300, damping: 24 }}
    >
      <div className={styles.groupCategory}>{group.category}</div>
      <div className={styles.groupWords}>{group.words.join(', ')}</div>
    </motion.div>
  );
}

export function ConnectionsGame() {
  const {
    game,
    selectedWords,
    lastResult,
    isLoading,
    error,
    startGame,
    toggleWord,
    submitGuess,
    shuffleWords,
    reset,
  } = useConnectionsStore();

  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  useEffect(() => {
    if (!game) void startGame();
  }, []);

  useEffect(() => {
    if (!lastResult) return;
    if (!lastResult.result.correct) {
      if (lastResult.result.oneAway) {
        setFeedbackMsg('하나 빠졌습니다!');
      } else {
        setFeedbackMsg('틀렸습니다!');
      }
      setShowFeedback(true);
      const t = setTimeout(() => setShowFeedback(false), 2000);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [lastResult]);

  if (!game && isLoading) {
    return <div className={styles.loading}>게임을 불러오는 중...</div>;
  }
  if (!game) return null;

  const solvedWords = game.solvedGroupDetails.flatMap(g => g.words);
  const remainingWords = game.shuffledWords.filter(w => !solvedWords.includes(w));

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Connections</h1>
      <p className={styles.subtitle}>공통점이 있는 단어 4개를 골라보세요</p>

      {/* Mistake Counter */}
      <MistakeCounter attemptsLeft={game.attemptsLeft} max={4} />

      {/* Solved Groups */}
      <div className={styles.solvedGroups}>
        <AnimatePresence>
          {game.solvedGroupDetails.map(group => (
            <GroupBanner key={group.category} group={group} />
          ))}
        </AnimatePresence>
      </div>

      {/* Word Grid */}
      {game.isActive && (
        <div className={styles.wordGrid}>
          {remainingWords.map(word => (
            <button
              key={word}
              className={[
                styles.wordCard,
                selectedWords.includes(word) ? styles.wordCardSelected : '',
              ].join(' ')}
              onClick={() => toggleWord(word)}
              disabled={isLoading}
            >
              {word}
            </button>
          ))}
        </div>
      )}

      {/* Feedback Message */}
      <div className={styles.feedbackMessage}>
        <AnimatePresence>
          {showFeedback && (
            <motion.div
              className={styles.feedbackText}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              {feedbackMsg}
            </motion.div>
          )}
          {error && !showFeedback && (
            <motion.div
              className={styles.errorText}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Action Row */}
      {game.isActive && (
        <div className={styles.actionRow}>
          <button
            className={styles.actionBtn}
            onClick={() => { useConnectionsStore.getState().reset(); void startGame(); }}
            disabled={isLoading}
          >
            전체 해제
          </button>
          <button
            className={styles.actionBtn}
            onClick={shuffleWords}
            disabled={isLoading}
            title="단어 순서 섞기"
          >
            섞기
          </button>
          <button
            className={[styles.actionBtn, styles.submitBtn].join(' ')}
            onClick={() => { void submitGuess(); }}
            disabled={selectedWords.length !== 4 || isLoading}
          >
            제출
          </button>
        </div>
      )}

      {/* New game button */}
      {!game.isActive && (
        <button
          className={styles.actionBtn}
          onClick={() => { reset(); void startGame(); }}
        >
          새 게임
        </button>
      )}

      {/* Result Overlay */}
      <AnimatePresence>
        {!game.isActive && (
          <motion.div
            className={styles.overlay}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className={styles.overlayCard}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring' as const, stiffness: 280, damping: 22 }}
            >
              <div className={styles.overlayTitle}>
                {game.isWon ? '정답!' : '아쉽네요!'}
              </div>
              <div className={styles.overlaySubtitle}>
                {game.isWon
                  ? `${game.attempts}번의 시도로 모든 그룹을 맞혔습니다!`
                  : '다음에 다시 도전해보세요.'}
              </div>
              {game.allGroups && (
                <div className={styles.overlayGroups}>
                  {game.allGroups.map(group => (
                    <GroupBanner key={group.category} group={group} />
                  ))}
                </div>
              )}
              <button
                className={styles.overlayBtn}
                onClick={() => { reset(); void startGame(); }}
              >
                새 게임 시작
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
