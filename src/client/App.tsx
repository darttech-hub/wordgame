import { BrowserRouter, Routes, Route } from 'react-router';
import { Layout } from './components/Layout.js';
import { HomePage } from './pages/HomePage.js';
import { BaseballPage } from './pages/BaseballPage.js';
import { WordlePage } from './pages/WordlePage.js';
import { HangmanPage } from './pages/HangmanPage.js';
import { RankingPage } from './pages/RankingPage.js';
import { CrosswordPage } from './pages/CrosswordPage.js';
import { SpellingBeePage } from './pages/SpellingBeePage.js';
import { WordChainPage } from './pages/WordChainPage.js';
import { ScramblePage } from './pages/ScramblePage.js';
import { ConnectionsPage } from './pages/ConnectionsPage.js';
import { WordLadderPage } from './pages/WordLadderPage.js';
import { BogglePage } from './pages/BogglePage.js';
import { WordSearchPage } from './pages/WordSearchPage.js';
import { CryptogramPage } from './pages/CryptogramPage.js';
import { LetterboxedPage } from './pages/LetterboxedPage.js';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="baseball" element={<BaseballPage />} />
          <Route path="wordle" element={<WordlePage />} />
          <Route path="hangman" element={<HangmanPage />} />
          <Route path="rankings" element={<RankingPage />} />
          <Route path="crossword" element={<CrosswordPage />} />
          <Route path="spellingbee" element={<SpellingBeePage />} />
          <Route path="wordchain" element={<WordChainPage />} />
          <Route path="scramble" element={<ScramblePage />} />
          <Route path="connections" element={<ConnectionsPage />} />
          <Route path="wordladder" element={<WordLadderPage />} />
          <Route path="boggle" element={<BogglePage />} />
          <Route path="wordsearch" element={<WordSearchPage />} />
          <Route path="cryptogram" element={<CryptogramPage />} />
          <Route path="letterboxed" element={<LetterboxedPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
