import { useEffect, useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSpellingBeeStore } from '../store.js';
import { HoneycombPanel } from './HoneycombPanel.js';
import { ScorePanel } from './ScorePanel.js';
import { FoundWordsList } from './FoundWordsList.js';
import styles from './SpellingBeeGame.module.css';

export function SpellingBeeGame() {
  const {
    game,
    currentInput,
    isLoading,
    error,
    lastWord,
    finishResult,
    outerOrder,
    startGame,
    submitGuess,
    finishGame,
    addLetter,
    removeLetter,
    shuffleOuter,
    clearError,
    reset,
  } = useSpellingBeeStore();

  const [showScorePopup, setShowScorePopup] = useState(false);
  const [isPangramGlow, setIsPangramGlow] = useState(false);

  useEffect(() => {
    if (!game) startGame();
  }, []);

  // 점수 팝업 처리
  useEffect(() => {
    if (lastWord) {
      setShowScorePopup(true);
      if (lastWord.isPangram) {
        setIsPangramGlow(true);
        setTimeout(() => setIsPangramGlow(false), 2000);
      }
      const t = setTimeout(() => setShowScorePopup(false), 1500);
      return () => clearTimeout(t);
    }
  }, [lastWord]);

  // 키보드 처리
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!game || !game.isActive) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        submitGuess();
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        removeLetter();
      } else if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
        const letter = e.key.toUpperCase();
        const allowed = new Set([game.centerLetter, ...game.outerLetters]);
        if (allowed.has(letter)) {
          addLetter(letter);
        }
      }
    },
    [game, submitGuess, removeLetter, addLetter],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  if (!game && isLoading) {
    return <div className={styles.loading}>게임을 불러오는 중...</div>;
  }

  if (!game) return null;

  return (
    <div className={styles.container}>
      {/* 점수 패널 */}
      <ScorePanel
        totalScore={game.totalScore}
        maxScore={game.maxScore}
        level={game.level}
        foundCount={game.foundWords.length}
        validWordCount={game.validWordCount}
      />

      {/* 단어 입력 표시 */}
      <div className={styles.inputDisplay}>
        {currentInput ? (
          currentInput.split('').map((ch, i) => (
            <motion.span
              key={i}
              className={[
                styles.inputChar,
                ch === game.centerLetter ? styles.inputCharCenter : '',
              ].join(' ')}
              initial={{ y: -10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: 'spring' as const, stiffness: 400, damping: 20 }}
            >
              {ch}
            </motion.span>
          ))
        ) : (
          <span className={styles.inputPlaceholder}>단어를 입력하세요</span>
        )}
      </div>

      {/* 오류 / 성공 메시지 */}
      <AnimatePresence>
        {error && (
          <motion.div
            className={styles.errorMsg}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            onClick={clearError}
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 점수 팝업 */}
      <AnimatePresence>
        {showScorePopup && lastWord && (
          <motion.div
            className={[styles.scorePopup, lastWord.isPangram ? styles.scorePopupPangram : ''].join(' ')}
            initial={{ opacity: 0, y: 0 }}
            animate={{ opacity: 1, y: -30 }}
            exit={{ opacity: 0, y: -60 }}
            transition={{ duration: 0.6 }}
          >
            +{lastWord.score}점{lastWord.isPangram ? ' 🌟 PANGRAM!' : ''}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 허니콤 패널 */}
      <HoneycombPanel
        centerLetter={game.centerLetter}
        outerLetters={game.outerLetters}
        outerOrder={outerOrder}
        isPangramGlow={isPangramGlow}
        onLetterClick={addLetter}
      />

      {/* 액션 버튼 행 */}
      <div className={styles.actionRow}>
        <button
          className={styles.actionBtn}
          onClick={removeLetter}
          disabled={!currentInput || !game.isActive}
        >
          ←
        </button>
        <button
          className={[styles.actionBtn, styles.shuffleBtn].join(' ')}
          onClick={shuffleOuter}
          disabled={!game.isActive}
          title="주변 글자 섞기"
        >
          ↻
        </button>
        <button
          className={[styles.actionBtn, styles.enterBtn].join(' ')}
          onClick={() => { void submitGuess(); }}
          disabled={!currentInput || !game.isActive || isLoading}
        >
          Enter
        </button>
      </div>

      {/* 게임 종료 버튼 */}
      {game.isActive && (
        <button
          className={styles.finishBtn}
          onClick={() => { void finishGame(); }}
          disabled={isLoading}
        >
          게임 종료
        </button>
      )}

      {/* 새 게임 버튼 (게임 종료 후) */}
      {!game.isActive && !finishResult && (
        <button
          className={styles.newGameBtn}
          onClick={() => { reset(); void startGame(); }}
        >
          새 게임
        </button>
      )}

      {/* 찾은 단어 목록 */}
      <FoundWordsList
        foundWords={game.foundWords}
        pangramWords={finishResult?.pangrams}
      />

      {/* 게임 종료 오버레이 */}
      <AnimatePresence>
        {finishResult && (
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
              <div className={styles.overlayTitle}>게임 종료!</div>
              <div className={styles.overlayStats}>
                <div>
                  <span className={styles.statLabel}>최종 점수</span>
                  <span className={styles.statValue}>
                    {finishResult.totalScore} / {finishResult.maxScore}
                  </span>
                </div>
                <div>
                  <span className={styles.statLabel}>찾은 단어</span>
                  <span className={styles.statValue}>
                    {finishResult.foundWords.length} / {finishResult.validWordCount}
                  </span>
                </div>
                {finishResult.pangrams.length > 0 && (
                  <div className={styles.pangramSection}>
                    <div className={styles.statLabel}>판그램</div>
                    <div className={styles.pangramList}>
                      {finishResult.pangrams.map(p => (
                        <span
                          key={p}
                          className={[
                            styles.pangramWord,
                            finishResult.foundWords.includes(p) ? styles.pangramFound : '',
                          ].join(' ')}
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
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
