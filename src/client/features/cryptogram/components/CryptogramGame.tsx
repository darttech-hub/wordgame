import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCryptogramStore } from '../store.js';
import styles from './CryptogramGame.module.css';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function CipherChar({
  ch, mapping, revealed, selected, error, onSelect,
}: {
  ch: string;
  mapping?: string;
  revealed: boolean;
  selected: boolean;
  error: boolean;
  onSelect: () => void;
}) {
  if (!/[A-Z]/.test(ch)) {
    return (
      <div className={styles.charCell}>
        <span className={styles.punct}>{ch === ' ' ? '\u00A0' : ch}</span>
        <span className={styles.punct}>&nbsp;</span>
      </div>
    );
  }

  const cipherClass = [
    styles.cipherChar,
    selected ? styles.cipherCharSelected : '',
    revealed ? styles.cipherCharRevealed : '',
    error ? styles.cipherCharError : '',
    mapping && !error && !revealed ? styles.cipherCharSolved : '',
  ].join(' ');

  return (
    <div className={styles.charCell}>
      <span className={cipherClass} onClick={onSelect}>{ch}</span>
      <span className={styles.plainInput}>{mapping ?? ''}</span>
    </div>
  );
}

export function CryptogramGame() {
  const {
    game, selectedCipherLetter, errorLetters, isLoading, error,
    startGame, selectCipherLetter, submitMapping, requestHint, checkErrors, reset,
  } = useCryptogramStore();

  useEffect(() => { startGame(); }, []);

  if (!game) return <div style={{ textAlign: 'center', padding: '2rem' }}>불러오는 중...</div>;

  const words = game.cipherText.split(' ');
  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2>Cryptogram</h2>
        <p>암호 글자를 클릭한 뒤 키보드에서 원래 글자를 선택하세요</p>
      </div>

      {/* Quote display */}
      <div className={styles.quoteBlock}>
        {words.map((word, wi) => (
          <div key={wi} className={styles.wordGroup}>
            {word.split('').map((ch, ci) => {
              const upper = ch.toUpperCase();
              const mapping = /[A-Z]/.test(upper) ? game.playerMapping[upper] : undefined;
              const revealed = game.revealedLetters.includes(upper);
              const isError = errorLetters.includes(upper);
              return (
                <CipherChar
                  key={`${wi}-${ci}`}
                  ch={upper}
                  mapping={mapping}
                  revealed={revealed}
                  selected={selectedCipherLetter === upper}
                  error={isError}
                  onSelect={() => /[A-Z]/.test(upper) && selectCipherLetter(upper)}
                />
              );
            })}
          </div>
        ))}
      </div>

      {/* Alphabet keyboard */}
      <div className={styles.keyboard}>
        {ALPHABET.map(letter => {
          const mapping = game.playerMapping[letter];
          const revealed = game.revealedLetters.includes(letter);
          const inCipher = game.uniqueCipherLetters.includes(letter);
          return (
            <button
              key={letter}
              className={[
                styles.key,
                revealed ? styles.keyRevealed : '',
                (mapping || !inCipher) ? styles.keyUsed : '',
              ].join(' ')}
              onClick={() => {
                if (selectedCipherLetter && inCipher) {
                  submitMapping(letter);
                } else {
                  selectCipherLetter(letter);
                }
              }}
              disabled={!game.isActive || !selectedCipherLetter || !inCipher || revealed}
              title={inCipher ? `${selectedCipherLetter ?? '?'} = ${letter}` : '암호문에 없음'}
            >
              <span className={styles.keyLetter}>{letter}</span>
              {mapping && <span className={styles.keyMapping}>{letter}</span>}
            </button>
          );
        })}
      </div>

      <p className={styles.progress}>
        {game.filledCount}/{game.totalCount}글자 해독됨
      </p>

      {error && <p className={styles.error}>{error}</p>}

      <div className={styles.actions}>
        <button className={[styles.btn, styles.btnWarning].join(' ')} onClick={requestHint} disabled={!game.isActive || game.hintCount <= 0 || isLoading}>
          힌트 ({game.hintCount})
        </button>
        <button className={[styles.btn, styles.btnSecondary].join(' ')} onClick={checkErrors} disabled={!game.isActive || isLoading}>
          오류 확인
        </button>
        <button className={[styles.btn, styles.btnSecondary].join(' ')} onClick={() => { reset(); startGame(); }}>
          새 게임
        </button>
      </div>

      <AnimatePresence>
        {!game.isActive && game.isWon && (
          <motion.div className={styles.overlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className={styles.overlayBox} initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: 'spring' as const }}>
              <h3>해독 완료!</h3>
              <p className={styles.solution}>"{game.solution}"</p>
              <button className={[styles.btn, styles.btnPrimary].join(' ')} onClick={() => { reset(); startGame(); }}>
                새 게임
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
