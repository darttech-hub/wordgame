import { motion } from 'framer-motion';

interface HangmanFigureProps {
  wrongCount: number;
}

const draw = {
  hidden: { pathLength: 0, opacity: 0 },
  visible: (i: number) => ({
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: { delay: i * 0.1, type: 'spring' as const, duration: 0.5 },
      opacity: { delay: i * 0.1 },
    },
  }),
};

export function HangmanFigure({ wrongCount }: HangmanFigureProps) {
  const parts = [
    // 0: head
    <motion.circle key="head" cx="150" cy="70" r="20" stroke="#ef4444" strokeWidth="4" fill="none"
      variants={draw} initial="hidden" animate={wrongCount >= 1 ? 'visible' : 'hidden'} custom={0} />,
    // 1: body
    <motion.line key="body" x1="150" y1="90" x2="150" y2="160" stroke="#ef4444" strokeWidth="4"
      variants={draw} initial="hidden" animate={wrongCount >= 2 ? 'visible' : 'hidden'} custom={1} />,
    // 2: left arm
    <motion.line key="larm" x1="150" y1="110" x2="110" y2="140" stroke="#ef4444" strokeWidth="4"
      variants={draw} initial="hidden" animate={wrongCount >= 3 ? 'visible' : 'hidden'} custom={2} />,
    // 3: right arm
    <motion.line key="rarm" x1="150" y1="110" x2="190" y2="140" stroke="#ef4444" strokeWidth="4"
      variants={draw} initial="hidden" animate={wrongCount >= 4 ? 'visible' : 'hidden'} custom={3} />,
    // 4: left leg
    <motion.line key="lleg" x1="150" y1="160" x2="110" y2="200" stroke="#ef4444" strokeWidth="4"
      variants={draw} initial="hidden" animate={wrongCount >= 5 ? 'visible' : 'hidden'} custom={4} />,
    // 5: right leg
    <motion.line key="rleg" x1="150" y1="160" x2="190" y2="200" stroke="#ef4444" strokeWidth="4"
      variants={draw} initial="hidden" animate={wrongCount >= 6 ? 'visible' : 'hidden'} custom={5} />,
  ];

  return (
    <motion.svg width="240" height="240" viewBox="0 0 240 240">
      {/* Gallows */}
      <line x1="20" y1="220" x2="220" y2="220" stroke="#555" strokeWidth="4" />
      <line x1="60" y1="220" x2="60" y2="20" stroke="#555" strokeWidth="4" />
      <line x1="60" y1="20" x2="150" y2="20" stroke="#555" strokeWidth="4" />
      <line x1="150" y1="20" x2="150" y2="50" stroke="#555" strokeWidth="4" />
      {parts}
    </motion.svg>
  );
}
