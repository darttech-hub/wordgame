import { useEffect } from 'react';
import { Outlet, NavLink } from 'react-router';
import { SoundToggle } from './SoundToggle.js';
import { LoginModal } from './LoginModal.js';
import { usePlayerStore } from '../features/player/store.js';
import { ChatPanel } from '../features/chat/components/ChatPanel.js';
import { useChatStore } from '../features/chat/index.js';
import styles from './Layout.module.css';

export function Layout() {
  const { playerName, init } = usePlayerStore();
  const { connect, disconnect } = useChatStore();

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (playerName) connect();
    else disconnect();
  }, [playerName, connect, disconnect]);

  return (
    <div className={styles.layout}>
      <LoginModal isOpen={playerName === null} />

      <header className={styles.header}>
        <NavLink to="/" className={styles.logo}>
          WORD<span>GAMES</span>
        </NavLink>

        <nav className={styles.nav}>
          <NavLink
            to="/baseball"
            className={({ isActive }) =>
              `${styles.navLink} ${isActive ? styles.active : ''}`
            }
          >
            ⚾ 숫자야구
          </NavLink>
          <NavLink
            to="/wordle"
            className={({ isActive }) =>
              `${styles.navLink} ${isActive ? styles.active : ''}`
            }
          >
            🟩 Wordle
          </NavLink>
          <NavLink
            to="/hangman"
            className={({ isActive }) =>
              `${styles.navLink} ${isActive ? styles.active : ''}`
            }
          >
            🎯 Hangman
          </NavLink>
          <NavLink
            to="/crossword"
            className={({ isActive }) =>
              `${styles.navLink} ${isActive ? styles.active : ''}`
            }
          >
            📝 Crossword
          </NavLink>
          <NavLink
            to="/spellingbee"
            className={({ isActive }) =>
              `${styles.navLink} ${isActive ? styles.active : ''}`
            }
          >
            🐝 Spelling Bee
          </NavLink>
          <NavLink
            to="/wordchain"
            className={({ isActive }) =>
              `${styles.navLink} ${isActive ? styles.active : ''}`
            }
          >
            🔗 끝말잇기
          </NavLink>
          <NavLink
            to="/scramble"
            className={({ isActive }) =>
              `${styles.navLink} ${isActive ? styles.active : ''}`
            }
          >
            🔀 Scramble
          </NavLink>
          <NavLink
            to="/rankings"
            className={({ isActive }) =>
              `${styles.navLink} ${isActive ? styles.active : ''}`
            }
          >
            🏆 랭킹
          </NavLink>
        </nav>

        <div className={styles.controls}>
          {playerName && (
            <span className={styles.playerName}>{playerName}</span>
          )}
          <SoundToggle />
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <ChatPanel position="bottom-right" title="채팅" namespace="/chat" />
    </div>
  );
}
