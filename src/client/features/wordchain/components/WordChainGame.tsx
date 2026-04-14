import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useWordChainStore } from '../store.js';
import { TimerRing } from './TimerRing.js';
import { ChainDisplay } from './ChainDisplay.js';
import styles from './WordChainGame.module.css';

export function WordChainGame() {
  const {
    game,
    currentInput,
    timeLeft,
    isLoading,
    error,
    chainHistory,
    startGame,
    submitGuess,
    giveUp,
    setInput,
    clearError,
  } = useWordChainStore();

  const inputRef = useRef<HTMLInputElement>(null);
  const chainEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (game?.isActive) {
      inputRef.current?.focus();
    }
  }, [game?.isActive]);

  useEffect(() => {
    chainEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chainHistory.length]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') submitGuess();
  };

  if (!game) {
    return (
      <div className={styles.start}>
        <h2>끝말잇기</h2>
        <p>이전 단어의 마지막 글자로 시작하는 새 단어를 이어가세요!</p>
        <ul className={styles.rules}>
          <li>단어는 3글자 이상이어야 합니다</li>
          <li>30초 안에 다음 단어를 입력해야 합니다</li>
          <li>이미 사용한 단어는 다시 쓸 수 없습니다</li>
        </ul>
        <button className={styles.startBtn} onClick={startGame} disabled={isLoading}>
          {isLoading ? '로딩 중...' : '게임 시작'}
        </button>
      </div>
    );
  }

  if (!game.isActive) {
    return (
      <motion.div
        className={styles.result}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <h2>게임 종료!</h2>
        <div className={styles.score}>
          <span className={styles.scoreNum}>{game.chainLength}</span>
          <span className={styles.scoreLabel}>단어 체인</span>
        </div>
        <div className={styles.wordList}>
          <h3>사용한 단어들</h3>
          <div className={styles.words}>
            {game.usedWords.map((w, i) => (
              <span key={i} className={styles.usedWord}>{w}</span>
            ))}
          </div>
        </div>
        <button className={styles.startBtn} onClick={startGame} disabled={isLoading}>
          다시 도전
        </button>
      </motion.div>
    );
  }

  const nextLetter = game.nextStartLetter;

  return (
    <div className={styles.game}>
      <div className={styles.header}>
        <div className={styles.chain}>
          <span className={styles.chainLabel}>체인</span>
          <span className={styles.chainNum}>{game.chainLength}</span>
        </div>
        <TimerRing timeLeft={timeLeft} timeLimit={game.timeLimit} />
      </div>

      <motion.div
        key={nextLetter}
        className={styles.prompt}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring' as const, stiffness: 400, damping: 20 }}
      >
        <span className={styles.promptLabel}>다음 단어는</span>
        <span className={styles.promptLetter}>{nextLetter}</span>
        <span className={styles.promptLabel}>로 시작!</span>
      </motion.div>

      <ChainDisplay entries={chainHistory} />
      <div ref={chainEndRef} />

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

      <div className={styles.inputRow}>
        <input
          ref={inputRef}
          className={styles.input}
          value={currentInput}
          onChange={e => setInput(e.target.value.replace(/[^a-zA-Z]/g, ''))}
          onKeyDown={handleKeyDown}
          placeholder={`${nextLetter}로 시작하는 단어...`}
          disabled={isLoading || !game.isActive}
          maxLength={20}
        />
        <button
          className={styles.submitBtn}
          onClick={submitGuess}
          disabled={isLoading || !currentInput.trim()}
        >
          제출
        </button>
      </div>

      <button className={styles.giveUpBtn} onClick={giveUp} disabled={isLoading}>
        포기
      </button>
    </div>
  );
}
