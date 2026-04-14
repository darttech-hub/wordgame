import { useState, useEffect } from 'react';
import { api, type PlayerRankingEntry } from '../lib/api.js';
import { usePlayerStore } from '../features/player/store.js';
import styles from './RankingPage.module.css';

type GameTab = 'baseball' | 'wordle' | 'hangman' | 'crossword' | 'spellingbee' | 'wordchain' | 'scramble'
  | 'connections' | 'wordladder' | 'boggle' | 'wordsearch' | 'cryptogram' | 'letterboxed';

const TABS: { key: GameTab; label: string }[] = [
  { key: 'baseball', label: '⚾ 숫자야구' },
  { key: 'wordle', label: '🟩 Wordle' },
  { key: 'hangman', label: '🎯 Hangman' },
  { key: 'crossword', label: '📝 Crossword' },
  { key: 'spellingbee', label: '🐝 Spelling Bee' },
  { key: 'wordchain', label: '🔗 끝말잇기' },
  { key: 'scramble', label: '🔀 Scramble' },
  { key: 'connections', label: '🔲 Connections' },
  { key: 'wordladder', label: '🪜 Word Ladder' },
  { key: 'boggle', label: '🎲 Boggle' },
  { key: 'wordsearch', label: '🔍 Word Search' },
  { key: 'cryptogram', label: '🔐 Cryptogram' },
  { key: 'letterboxed', label: '📦 Letterboxed' },
];

export function RankingPage() {
  const [activeTab, setActiveTab] = useState<GameTab>('baseball');
  const [rankings, setRankings] = useState<PlayerRankingEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { playerId } = usePlayerStore();

  useEffect(() => {
    setIsLoading(true);
    api.rankings.get(activeTab)
      .then(data => setRankings(data))
      .catch(() => setRankings([]))
      .finally(() => setIsLoading(false));
  }, [activeTab]);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>랭킹</h1>

      <div className={styles.tabs}>
        {TABS.map(tab => (
          <button
            key={tab.key}
            className={`${styles.tab} ${activeTab === tab.key ? styles.tabActive : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className={styles.loading}>불러오는 중...</p>
      ) : rankings.length === 0 ? (
        <p className={styles.empty}>아직 완료된 게임 기록이 없습니다</p>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.rank}>#</th>
              <th>이름</th>
              <th>승률</th>
              <th>평균 시도</th>
              <th>최단 시도</th>
              <th>총 게임</th>
            </tr>
          </thead>
          <tbody>
            {rankings.map(entry => (
              <tr
                key={entry.playerId}
                className={entry.playerId === playerId ? styles.myRow : ''}
              >
                <td className={styles.rank}>{entry.rank}</td>
                <td className={styles.name}>
                  {entry.playerName}
                  {entry.playerId === playerId && ' (나)'}
                </td>
                <td className={styles.winRate}>{entry.winRate}%</td>
                <td>{entry.avgAttempts ?? '-'}</td>
                <td>{entry.bestAttempts ?? '-'}</td>
                <td>{entry.totalGames}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
