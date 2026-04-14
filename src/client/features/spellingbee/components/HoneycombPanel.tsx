import { motion } from 'framer-motion';
import styles from './HoneycombPanel.module.css';

interface HoneycombPanelProps {
  centerLetter: string;
  outerLetters: string[];
  outerOrder: number[];
  isPangramGlow: boolean;
  onLetterClick: (letter: string) => void;
}

// 허니콤 레이아웃: 중앙을 중심으로 6개 외곽
// 위치 (px, 중심 기준): top-left, top-right, left, right, bottom-left, bottom-right
const HEX_SIZE = 52; // 육각형 한 변
const HEX_W = HEX_SIZE * 2;
const HEX_H = Math.sqrt(3) * HEX_SIZE;

const OUTER_POSITIONS = [
  { x: 0, y: -(HEX_H * 0.9) },           // top
  { x: HEX_W * 0.78, y: -(HEX_H * 0.45) }, // top-right
  { x: HEX_W * 0.78, y: HEX_H * 0.45 },  // bottom-right
  { x: 0, y: HEX_H * 0.9 },              // bottom
  { x: -(HEX_W * 0.78), y: HEX_H * 0.45 }, // bottom-left
  { x: -(HEX_W * 0.78), y: -(HEX_H * 0.45) }, // top-left
];

const BOARD_SIZE = 320;
const CENTER_X = BOARD_SIZE / 2;
const CENTER_Y = BOARD_SIZE / 2;

function Hexagon({
  x, y, letter, isCenter, isPangramGlow, onClick,
}: {
  x: number;
  y: number;
  letter: string;
  isCenter: boolean;
  isPangramGlow: boolean;
  onClick: () => void;
}) {
  return (
    <motion.g
      style={{ cursor: 'pointer' }}
      onClick={onClick}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.95 }}
    >
      <motion.polygon
        points={hexPoints(x, y, HEX_SIZE - 4)}
        className={[
          styles.hex,
          isCenter ? styles.hexCenter : styles.hexOuter,
          isPangramGlow && isCenter ? styles.hexGlow : '',
        ].join(' ')}
        animate={isPangramGlow ? { filter: 'drop-shadow(0 0 12px #f59e0b)' } : { filter: 'none' }}
        transition={{ duration: 0.3 }}
      />
      <text
        x={x}
        y={y + 1}
        className={styles.hexText}
        dominantBaseline="middle"
        textAnchor="middle"
      >
        {letter}
      </text>
    </motion.g>
  );
}

function hexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
  }
  return pts.join(' ');
}

export function HoneycombPanel({
  centerLetter,
  outerLetters,
  outerOrder,
  isPangramGlow,
  onLetterClick,
}: HoneycombPanelProps) {
  const orderedOuter = outerOrder.map(i => outerLetters[i] ?? '');

  return (
    <svg
      className={styles.board}
      viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`}
      width={BOARD_SIZE}
      height={BOARD_SIZE}
    >
      {/* 중앙 허니콤 */}
      <Hexagon
        x={CENTER_X}
        y={CENTER_Y}
        letter={centerLetter}
        isCenter
        isPangramGlow={isPangramGlow}
        onClick={() => onLetterClick(centerLetter)}
      />

      {/* 외곽 6개 */}
      {orderedOuter.map((letter, i) => {
        const pos = OUTER_POSITIONS[i]!;
        return (
          <Hexagon
            key={i}
            x={CENTER_X + pos.x}
            y={CENTER_Y + pos.y}
            letter={letter}
            isCenter={false}
            isPangramGlow={false}
            onClick={() => onLetterClick(letter)}
          />
        );
      })}
    </svg>
  );
}
