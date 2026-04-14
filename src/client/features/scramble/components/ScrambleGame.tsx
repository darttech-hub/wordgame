import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useScrambleStore } from '../store.js';
import styles from './ScrambleGame.module.css';

// ─── TimerBar ─────────────────────────────────────────────────────────────────

function TimerBar({ timeLeft, timeLimit }: { timeLeft: number; timeLimit: number }) {
  const ratio = timeLeft / timeLimit;
  const isUrgent = timeLeft <= 10;
  const color = isUrgent ? '#e53e3e' : timeLeft <= 30 ? '#ed8936' : '#48bb78';

  return (
    <div className={styles.timerBarWrapper}>
      <motion.div
        className={styles.timerBarTrack}
        animate={{ scaleX: ratio, backgroundColor: color }}
        transition={{ duration: 0.3 }}
        style={{ backgroundColor: color }}
      />
    </div>
  );
}

// ─── ScrambledWord ────────────────────────────────────────────────────────────

function ScrambledWord({ scrambled }: { scrambled: string }) {
  const container = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: 0.06,
      },
    },
  };

  const item = {
    hidden: { opacity: 0, y: -20, scale: 0.8 },
    show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring' as const, stiffness: 400, damping: 20 } },
  };

  return (
    <motion.div
      className={styles.scrambledContainer}
      variants={container}
      initial="hidden"
      animate="show"
      key={scrambled}
    >
      {scrambled.split('').map((letter, i) => (
        <motion.div key={i} className={styles.tile} variants={item}>
          {letter}
        </motion.div>
      ))}
    </motion.div>
  );
}

// ─── HintRow ──────────────────────────────────────────────────────────────────

function HintRow({ hints }: { hints: string[] }) {
  return (
    <div className={styles.hintRow}>
      <AnimatePresence>
        {hints.map((hint, i) => {
          const [idxStr, letter] = hint.split(':') as [string, string];
          return (
            <motion.div
              key={i}
              className={styles.hintChip}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
            >
              <span className={styles.hintIdx}>位置{parseInt(idxStr) + 1}</span>
              <span>{letter}</span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

// ─── ScrambleGame ─────────────────────────────────────────────────────────────

export function ScrambleGame() {
  const {
    game,
    currentInput,
    timeLeft,
    isLoading,
    error,
    startGame,
    submitGuess,
    requestHint,
    setInput,
    clearError,
  } = useScrambleStore();

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (game?.isActive) {
      inputRef.current?.focus();
    }
  }, [game?.isActive]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') void submitGuess();
  };

  // ── 시작 화면 ─────────────────────────────────────────────────────────────
  if (!game) {
    return (
      <div className={styles.start}>
        <h2>Word Scramble</h2>
        <p>뒤섞인 글자를 보고 원래 영단어를 맞춰보세요! 60초 안에 맞혀야 합니다.</p>
        <ul className={styles.rules}>
          <li>4~8글자 영단어가 무작위로 섞여 나타납니다</li>
          <li>60초 안에 정확한 단어를 입력하세요</li>
          <li>힌트는 최대 3회 사용할 수 있습니다 (사용 시 -10점)</li>
          <li>점수 = 100 - 경과 초 - 힌트사용수 × 10</li>
        </ul>
        <button className={styles.startBtn} onClick={() => void startGame()} disabled={isLoading}>
          {isLoading ? '로딩 중...' : '게임 시작'}
        </button>
      </div>
    );
  }

  // ── 결과 화면 ─────────────────────────────────────────────────────────────
  if (!game.isActive) {
    const won = game.isWon;
    return (
      <motion.div
        className={`${styles.result} ${won ? styles.resultWon : styles.resultLost}`}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring' as const, stiffness: 300, damping: 25 }}
      >
        <div className={styles.resultIcon}>{won ? '🎉' : '⏰'}</div>
        <h2>{won ? '정답!' : '시간 초과!'}</h2>

        <div className={styles.answerReveal}>
          정답
          <span className={styles.answerWord}>{game.answer}</span>
        </div>

        {won && (
          <div className={styles.scoreDisplay}>
            <span className={styles.scoreNum}>{game.score ?? 0}</span>
            <span className={styles.scoreLabel}>점</span>
          </div>
        )}

        <div className={styles.statsRow}>
          <span>시도 {game.attempts}회</span>
          <span>힌트 {game.hintCount}회</span>
        </div>

        <button
          className={styles.startBtn}
          onClick={() => void startGame()}
          disabled={isLoading}
        >
          다시 도전
        </button>
      </motion.div>
    );
  }

  // ── 게임 진행 중 ──────────────────────────────────────────────────────────
  const isUrgent = timeLeft <= 10;
  const hintsLeft = game.maxHints - game.hintCount;

  return (
    <div className={styles.game}>
      {/* 타이머 바 */}
      <div className={styles.header}>
        <TimerBar timeLeft={timeLeft} timeLimit={game.timeLimit} />
        <span className={`${styles.timerCount} ${isUrgent ? styles.urgent : ''}`}>
          {timeLeft}s
        </span>
      </div>

      {/* 섞인 단어 */}
      <ScrambledWord scrambled={game.scrambled} />

      {/* 힌트 표시 */}
      {game.hints.length > 0 && <HintRow hints={game.hints} />}

      {/* 에러 메시지 */}
      <AnimatePresence>
        {error && (
          <motion.div
            className={styles.error}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            onClick={clearError}
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 입력 영역 */}
      <div className={styles.inputRow}>
        <input
          ref={inputRef}
          className={styles.input}
          value={currentInput}
          onChange={e => setInput(e.target.value.replace(/[^a-zA-Z]/g, ''))}
          onKeyDown={handleKeyDown}
          placeholder={`${game.wordLength}글자 단어를 입력하세요...`}
          disabled={isLoading || !game.isActive}
          maxLength={game.wordLength}
        />
        <button
          className={styles.submitBtn}
          onClick={() => void submitGuess()}
          disabled={isLoading || !currentInput.trim()}
        >
          제출
        </button>
      </div>

      {/* 힌트 버튼 */}
      <button
        className={styles.hintBtn}
        onClick={() => void requestHint()}
        disabled={isLoading || hintsLeft <= 0}
      >
        {hintsLeft > 0 ? `힌트 (${hintsLeft}회 남음)` : '힌트 소진'}
      </button>
    </div>
  );
}
