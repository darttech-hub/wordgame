import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBaseballStore } from '../store.js';
import styles from './BaseballGame.module.css';

export function BaseballGame() {
  const { game, isLoading, error, startGame, submitGuess, endGame, reset } = useBaseballStore();
  const [input, setInput] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (input.length !== 3) return;
    await submitGuess(input);
    setInput('');
  };

  if (!game) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.title}>⚾ 숫자야구</h1>
          <p className={styles.subtitle}>0~9에서 중복 없는 3자리 숫자를 맞춰보세요</p>
        </div>
        <div className={styles.startScreen}>
          <button className={styles.startBtn} onClick={startGame} disabled={isLoading}>
            {isLoading ? '로딩 중...' : '게임 시작'}
          </button>
        </div>
      </div>
    );
  }

  const isOver = !game.isActive;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>⚾ 숫자야구</h1>
        <p className={styles.subtitle}>시도: {game.attempts}회</p>
      </div>

      <AnimatePresence>
        {isOver && (
          <motion.div
            className={`${styles.statusBanner} ${game.isWon ? styles.win : styles.lose}`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {game.isWon
              ? `🎉 ${game.attempts}번 만에 성공!`
              : '😢 게임 종료'}
          </motion.div>
        )}
      </AnimatePresence>

      {game.answer && (
        <div className={styles.answerReveal}>
          정답: <strong>{game.answer.join('')}</strong>
        </div>
      )}

      {!isOver && (
        <form className={styles.inputRow} onSubmit={handleSubmit}>
          <input
            className={styles.input}
            value={input}
            onChange={e => {
              const v = e.target.value.replace(/\D/g, '').slice(0, 3);
              setInput(v);
            }}
            placeholder="000"
            maxLength={3}
            disabled={isLoading}
            autoFocus
          />
          <button
            className={styles.submitBtn}
            type="submit"
            disabled={input.length !== 3 || isLoading}
          >
            추측
          </button>
          <button
            className={styles.endBtn}
            type="button"
            onClick={endGame}
            disabled={isLoading}
          >
            포기
          </button>
        </form>
      )}

      {error && <p className={styles.error}>{error}</p>}

      {game.guesses.length > 0 && (
        <div className={styles.guessList}>
          {[...game.guesses].reverse().map(g => (
            <motion.div
              key={g.attempt}
              className={styles.guessRow}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <span className={styles.guessNum}>{g.attempt}</span>
              <span className={styles.guessInput}>{g.input}</span>
              <div className={styles.guessResult}>
                <span className={styles.strike}>{g.result.strikes}S</span>
                <span className={styles.ball}>{g.result.balls}B</span>
                {g.result.strikes === 0 && g.result.balls === 0 && (
                  <span className={styles.out}>OUT</span>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {isOver && (
        <button
          className={styles.restartBtn}
          onClick={() => { reset(); }}
        >
          새 게임
        </button>
      )}
    </div>
  );
}
