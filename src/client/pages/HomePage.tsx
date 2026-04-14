import { GameCard } from '../components/GameCard.js';
import styles from './HomePage.module.css';

export function HomePage() {
  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <h1>WORD <span>GAMES</span></h1>
        <p>13가지 클래식 단어 게임을 즐겨보세요</p>
      </div>

      <div className={styles.grid}>
        <GameCard
          to="/scramble"
          icon="🔀"
          title="Word Scramble"
          description="뒤섞인 글자를 보고 원래 영단어를 맞춰보세요! 60초 안에 맞혀야 합니다. 힌트를 사용하면 글자 하나를 공개해 드립니다."
          badge="60초 제한"
          variant="hangman"
        />
        <GameCard
          to="/wordchain"
          icon="🔗"
          title="끝말잇기"
          description="이전 단어의 마지막 글자로 시작하는 새 단어를 이어가세요. 30초 안에 입력! 체인을 얼마나 길게 이어갈 수 있나요?"
          badge="30초 제한"
          variant="hangman"
        />
        <GameCard
          to="/spellingbee"
          icon="🐝"
          title="Spelling Bee"
          description="7개 글자만 사용해 단어를 최대한 많이 만드세요. 중앙 글자는 필수! 판그램(7글자 모두 사용)에 보너스!"
          badge="판그램 +7보너스"
          variant="wordle"
        />
        <GameCard
          to="/crossword"
          icon="📝"
          title="Mini Crossword"
          description="5×5 격자에 힌트를 보고 가로·세로 단어를 채워보세요. 체크/힌트 기능으로 도움받을 수 있어요."
          badge="힌트 3회 제공"
          variant="wordle"
        />
        <GameCard
          to="/baseball"
          icon="⚾"
          title="숫자야구"
          description="0–9에서 중복 없이 고른 3자리 숫자를 맞춰보세요. 숫자와 위치가 모두 맞으면 스트라이크, 숫자만 맞으면 볼!"
          badge="시도 횟수 무제한"
          variant="baseball"
        />
        <GameCard
          to="/wordle"
          icon="🟩"
          title="Wordle"
          description="5글자 영단어를 6번의 기회 안에 맞춰보세요. 초록=정확, 노랑=포함, 회색=미포함."
          badge="6회 시도"
          variant="wordle"
        />
        <GameCard
          to="/hangman"
          icon="🎯"
          title="Hangman"
          description="카테고리별 영단어를 한 글자씩 추측하세요. 6번 틀리면 게임 오버!"
          badge="오답 6회 제한"
          variant="hangman"
        />
        <GameCard
          to="/connections"
          icon="🔲"
          title="Connections"
          description="16개 단어를 공통점에 따라 4개 그룹으로 분류하세요. 4번 오답 시 패배!"
          badge="4회 시도"
          variant="wordle"
        />
        <GameCard
          to="/wordladder"
          icon="🪜"
          title="Word Ladder"
          description="시작 단어에서 목표 단어까지 한 번에 한 글자씩 바꿔가며 이동하세요!"
          badge="최소 단계 도전"
          variant="baseball"
        />
        <GameCard
          to="/boggle"
          icon="🎲"
          title="Boggle"
          description="4×4 격자에서 인접한 글자로 단어를 만드세요. 3분 안에 최대한 많은 단어를!"
          badge="3분 제한"
          variant="hangman"
        />
        <GameCard
          to="/wordsearch"
          icon="🔍"
          title="Word Search"
          description="15×15 격자에 숨겨진 단어를 찾으세요. 가로·세로·대각선 모두 주목!"
          badge="힌트 3회 제공"
          variant="wordle"
        />
        <GameCard
          to="/cryptogram"
          icon="🔐"
          title="Cryptogram"
          description="치환 암호로 암호화된 명언을 해독하세요. 언어 패턴을 추론해 글자를 찾아내세요!"
          badge="힌트 3회 제공"
          variant="baseball"
        />
        <GameCard
          to="/letterboxed"
          icon="📦"
          title="Letterboxed"
          description="정사각형 4면의 글자를 단어 체인으로 이어 12글자를 모두 사용하세요!"
          badge="단어 수 최소화"
          variant="wordle"
        />
      </div>
    </div>
  );
}
