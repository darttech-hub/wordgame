import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePlayerStore } from '../features/player/store.js';
import styles from './LoginModal.module.css';

interface LoginModalProps {
  isOpen: boolean;
}

export function LoginModal({ isOpen }: LoginModalProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const { login, isLoading } = usePlayerStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 20) {
      setError('이름은 2~20자여야 합니다');
      return;
    }
    setError('');
    try {
      await login(trimmed);
    } catch {
      setError('로그인에 실패했습니다. 다시 시도해주세요.');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className={styles.overlay}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className={styles.modal}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring' as const, damping: 20, stiffness: 300 }}
          >
            <h1 className={styles.title}>WORD<span style={{ color: 'var(--accent-wordle)' }}>GAMES</span></h1>
            <p className={styles.subtitle}>닉네임을 입력하고 게임을 시작하세요</p>

            <form className={styles.form} onSubmit={(e) => { void handleSubmit(e); }}>
              <input
                className={styles.input}
                type="text"
                placeholder="닉네임 (2~20자)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={20}
                autoFocus
              />
              <p className={styles.hint}>한글, 영문, 숫자, 공백, _ - 사용 가능</p>
              {error && <p className={styles.error}>{error}</p>}
              <button
                className={styles.button}
                type="submit"
                disabled={isLoading || name.trim().length < 2}
              >
                {isLoading ? '처리 중...' : '시작하기'}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
