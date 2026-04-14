import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLetterboxedStore } from '../store.js';
import styles from './LetterboxedGame.module.css';

const SIDES = ['top', 'right', 'bottom', 'left'] as const;

function LetterSideButtons({
  side,
  letters,
  usedLetters,
  inWordLetters,
  nextLetter,
  onSelect,
}: {
  side: typeof SIDES[number];
  letters: string[];
  usedLetters: string[];
  inWordLetters: string[];
  nextLetter: string | null;
  onSelect: (l: string) => void;
}) {
  const className = side === 'top' || side === 'bottom' ? styles.sideTop : styles.sideLeft;
  return (
    <div className={className}>
      {letters.map(l => {
        const isUsed = usedLetters.includes(l);
        const isInWord = inWordLetters.includes(l);
        const isNext = nextLetter === l && !isInWord;
        const cls = [
          styles.letterBtn,
          isInWord ? styles.letterBtnInWord : '',
          isNext ? styles.letterBtnNext : '',
          !isInWord && !isNext && isUsed ? styles.letterBtnUsed : '',
        ].join(' ');
        return (
          <button key={l} className={cls} onClick={() => onSelect(l)}>
            {l}
          </button>
        );
      })}
    </div>
  );
}

function BoxDisplay({
  sides,
  usedLetters,
  currentInput,
  nextStartLetter,
  onSelect,
}: {
  sides: Record<string, string[]>;
  usedLetters: string[];
  currentInput: string;
  nextStartLetter: string | null;
  onSelect: (l: string) => void;
}) {
  const inWordLetters = [...currentInput];
  return (
    <div className={styles.boxWrapper}>
      <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gridTemplateRows: 'auto 1fr auto', gap: '0.25rem', alignItems: 'center' }}>
        {/* top-left spacer */}
        <div />
        <LetterSideButtons side="top" letters={sides['top'] ?? []} usedLetters={usedLetters} inWordLetters={inWordLetters} nextLetter={nextStartLetter} onSelect={onSelect} />
        {/* top-right spacer */}
        <div />

        <LetterSideButtons side="left" letters={sides['left'] ?? []} usedLetters={usedLetters} inWordLetters={inWordLetters} nextLetter={nextStartLetter} onSelect={onSelect} />
        {/* center box */}
        <div style={{ width: 140, height: 140, border: '3px solid #dee2e6', borderRadius: 8 }} />
        <LetterSideButtons side="right" letters={sides['right'] ?? []} usedLetters={usedLetters} inWordLetters={inWordLetters} nextLetter={nextStartLetter} onSelect={onSelect} />

        {/* bottom-left spacer */}
        <div />
        <LetterSideButtons side="bottom" letters={sides['bottom'] ?? []} usedLetters={usedLetters} inWordLetters={inWordLetters} nextLetter={nextStartLetter} onSelect={onSelect} />
        {/* bottom-right spacer */}
        <div />
      </div>
    </div>
  );
}

export function LetterboxedGame() {
  const {
    game, currentInput, isLoading, error,
    startGame, submitWord, resetChain, setInput, addLetter,
  } = useLetterboxedStore();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { startGame(); }, []);
  useEffect(() => { inputRef.current?.focus(); }, [game?.id]);

  if (!game) return <div style={{ textAlign: 'center', padding: '2rem' }}>불러오는 중...</div>;

  const nextStartLetter = (game as any).nextStartLetter as string | null;
  const allLetters: string[] = (game as any).allLetters ?? [];

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') { submitWord(); }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2>Letter Boxed</h2>
        <p>박스의 각 면에서 글자를 선택해 단어를 만드세요. 모든 글자를 사용하면 승리!</p>
      </div>

      <BoxDisplay
        sides={(game as any).sides ?? {}}
        usedLetters={(game as any).usedLetters ?? []}
        currentInput={currentInput}
        nextStartLetter={nextStartLetter}
        onSelect={addLetter}
      />

      {/* Used letters tracker */}
      <div className={styles.tracker}>
        {allLetters.map(l => {
          const used = ((game as any).usedLetters as string[]).includes(l);
          return (
            <div key={l} className={[styles.trackerItem, used ? styles.trackerItemUsed : ''].join(' ')}>
              {l}
            </div>
          );
        })}
      </div>

      <p className={styles.info}>
        남은 글자: {((game as any).remainingLetters as string[]).length} / {allLetters.length}
        {nextStartLetter && <> · 다음 단어는 <strong>{nextStartLetter}</strong>로 시작</> }
      </p>

      {/* Word chain */}
      <div className={styles.chain}>
        {((game as any).wordChain as string[]).map((w: string, i: number) => (
          <>
            {i > 0 && <span key={`arrow-${i}`} className={styles.chainArrow}>→</span>}
            <span key={w + i} className={styles.chainWord}>{w}</span>
          </>
        ))}
      </div>

      {/* Input row */}
      <div className={styles.inputRow}>
        <input
          ref={inputRef}
          className={[styles.input, error ? styles.invalid : ''].join(' ')}
          value={currentInput}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="단어 입력..."
          disabled={!game.isActive || isLoading}
          autoComplete="off"
        />
        <button
          className={[styles.btn, styles.btnPrimary].join(' ')}
          onClick={submitWord}
          disabled={!game.isActive || isLoading || !currentInput.trim()}
        >
          제출
        </button>
        <button
          className={[styles.btn, styles.btnWarning].join(' ')}
          onClick={resetChain}
          disabled={!game.isActive || isLoading}
        >
          초기화
        </button>
      </div>

      {error && <p className={styles.error}>{error}</p>}

      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
        <button className={[styles.btn, styles.btnSecondary].join(' ')} onClick={startGame}>
          새 게임
        </button>
      </div>

      <AnimatePresence>
        {!game.isActive && game.isWon && (
          <motion.div className={styles.overlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className={styles.overlayBox} initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: 'spring' as const }}>
              <h3>🎉 완성!</h3>
              <p>{((game as any).wordChain as string[]).length}개의 단어로 모든 글자를 사용했습니다!</p>
              <p style={{ fontSize: '0.9rem', color: '#555' }}>
                {((game as any).wordChain as string[]).join(' → ')}
              </p>
              <button className={[styles.btn, styles.btnPrimary].join(' ')} onClick={startGame}>
                새 게임
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
