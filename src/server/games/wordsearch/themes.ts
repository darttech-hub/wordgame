export const THEMES: Record<string, { label: string; words: string[] }> = {
  animals: {
    label: 'Animals',
    words: ['LION', 'TIGER', 'ELEPHANT', 'GIRAFFE', 'ZEBRA', 'MONKEY', 'PENGUIN', 'DOLPHIN', 'EAGLE', 'SNAKE', 'BEAR', 'WOLF', 'DEER', 'RABBIT', 'CAMEL'],
  },
  fruits: {
    label: 'Fruits',
    words: ['APPLE', 'BANANA', 'CHERRY', 'GRAPE', 'MANGO', 'ORANGE', 'PEACH', 'PEAR', 'PLUM', 'MELON', 'KIWI', 'LEMON', 'LIME', 'COCONUT', 'PAPAYA'],
  },
  countries: {
    label: 'Countries',
    words: ['FRANCE', 'JAPAN', 'BRAZIL', 'INDIA', 'CHINA', 'EGYPT', 'ITALY', 'SPAIN', 'CANADA', 'RUSSIA', 'MEXICO', 'KOREA', 'TURKEY', 'SWEDEN', 'GREECE'],
  },
  sports: {
    label: 'Sports',
    words: ['SOCCER', 'TENNIS', 'BOXING', 'GOLF', 'RUGBY', 'CRICKET', 'HOCKEY', 'SKIING', 'ROWING', 'JUDO', 'CYCLING', 'SAILING', 'ARCHERY', 'FENCING', 'SWIMMING'],
  },
  colors: {
    label: 'Colors',
    words: ['RED', 'BLUE', 'GREEN', 'PURPLE', 'YELLOW', 'ORANGE', 'PINK', 'BROWN', 'BLACK', 'WHITE', 'GRAY', 'VIOLET', 'INDIGO', 'CYAN', 'MAGENTA'],
  },
  space: {
    label: 'Space',
    words: ['MOON', 'STAR', 'PLANET', 'COMET', 'METEOR', 'GALAXY', 'NEBULA', 'SATURN', 'JUPITER', 'MARS', 'VENUS', 'MERCURY', 'URANUS', 'NEPTUNE', 'ASTEROID'],
  },
  food: {
    label: 'Food',
    words: ['PIZZA', 'SUSHI', 'PASTA', 'TACOS', 'BURGER', 'CURRY', 'RAMEN', 'SALAD', 'STEAK', 'WAFFLE', 'CREPE', 'FONDUE', 'PAELLA', 'RISOTTO', 'FALAFEL'],
  },
  music: {
    label: 'Music',
    words: ['GUITAR', 'PIANO', 'DRUM', 'VIOLIN', 'FLUTE', 'TRUMPET', 'CELLO', 'HARP', 'BANJO', 'TUBA', 'ORGAN', 'OBOE', 'CLARINET', 'UKULELE', 'BASSOON'],
  },
};

export function randomTheme(): string {
  const keys = Object.keys(THEMES);
  return keys[Math.floor(Math.random() * keys.length)]!;
}
