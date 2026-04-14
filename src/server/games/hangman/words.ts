import type { HangmanCategory } from '../../../shared/constants.js';

export const CATEGORY_WORDS: Record<HangmanCategory, string[]> = {
  fruit: [
    'APPLE', 'GRAPE', 'MANGO', 'PEACH', 'LEMON', 'MELON', 'CHERRY', 'BANANA',
    'ORANGE', 'GUAVA', 'OLIVE', 'PAPAYA', 'KIWI', 'PLUM', 'LIME', 'PEAR',
    'BERRY', 'APRICOT', 'COCONUT', 'AVOCADO',
  ],
  animal: [
    'TIGER', 'EAGLE', 'SHARK', 'WHALE', 'PANDA', 'KOALA', 'JAGUAR', 'GIRAFFE',
    'ELEPHANT', 'DOLPHIN', 'PENGUIN', 'GORILLA', 'RABBIT', 'LIZARD', 'PARROT',
    'FALCON', 'BUFFALO', 'LEOPARD', 'OCTOPUS', 'HAMSTER',
  ],
  country: [
    'CHINA', 'JAPAN', 'FRANCE', 'BRAZIL', 'INDIA', 'ITALY', 'SPAIN', 'CANADA',
    'RUSSIA', 'MEXICO', 'EGYPT', 'KENYA', 'GHANA', 'NEPAL', 'CHILE', 'PERU',
    'SWEDEN', 'NORWAY', 'POLAND', 'GREECE',
  ],
  sport: [
    'TENNIS', 'SOCCER', 'BOXING', 'HOCKEY', 'RUGBY', 'GOLF', 'ROWING', 'CRICKET',
    'BASEBALL', 'FOOTBALL', 'BASKETBALL', 'SWIMMING', 'CYCLING', 'SKIING', 'SURFING',
    'ARCHERY', 'BOWLING', 'FENCING', 'DIVING', 'WRESTLING',
  ],
  color: [
    'RED', 'BLUE', 'GREEN', 'BLACK', 'WHITE', 'ORANGE', 'PURPLE', 'YELLOW',
    'PINK', 'BROWN', 'GRAY', 'SILVER', 'GOLDEN', 'MAROON', 'VIOLET', 'INDIGO',
    'CRIMSON', 'MAGENTA', 'TEAL', 'CORAL',
  ],
};

export function getRandomWord(category: HangmanCategory): string {
  const words = CATEGORY_WORDS[category];
  return words[Math.floor(Math.random() * words.length)];
}
