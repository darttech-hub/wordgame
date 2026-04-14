export interface ConnectionsPuzzle {
  id: number;
  groups: {
    category: string;
    words: string[];
    color: 'yellow' | 'green' | 'blue' | 'purple';
  }[];
}

export const PUZZLES: ConnectionsPuzzle[] = [
  {
    id: 1,
    groups: [
      { category: 'Types of Cloud', words: ['CIRRUS', 'CUMULUS', 'STRATUS', 'NIMBUS'], color: 'yellow' },
      { category: 'Dog Breeds', words: ['POODLE', 'BEAGLE', 'BOXER', 'HUSKY'], color: 'green' },
      { category: '___ Ball', words: ['FIRE', 'BASKET', 'BASE', 'SNOW'], color: 'blue' },
      { category: 'Shades of Red', words: ['CRIMSON', 'SCARLET', 'RUBY', 'MAROON'], color: 'purple' },
    ],
  },
  {
    id: 2,
    groups: [
      { category: 'Planets', words: ['MARS', 'VENUS', 'SATURN', 'URANUS'], color: 'yellow' },
      { category: 'Chess Pieces', words: ['ROOK', 'BISHOP', 'KNIGHT', 'QUEEN'], color: 'green' },
      { category: 'Types of Hat', words: ['FEDORA', 'BEANIE', 'BERET', 'STETSON'], color: 'blue' },
      { category: 'Homer Simpson\'s Exclamations', words: ['DOH', 'WOO', 'MMM', 'BOO'], color: 'purple' },
    ],
  },
  {
    id: 3,
    groups: [
      { category: 'Musical Instruments', words: ['HARP', 'FLUTE', 'OBOE', 'LUTE'], color: 'yellow' },
      { category: 'Card Games', words: ['POKER', 'RUMMY', 'BRIDGE', 'SNAP'], color: 'green' },
      { category: 'Types of Pasta', words: ['PENNE', 'FUSILLI', 'RIGATONI', 'ORZO'], color: 'blue' },
      { category: 'Things That Are Twisted', words: ['PRETZEL', 'LOGIC', 'ANKLE', 'TALE'], color: 'purple' },
    ],
  },
  {
    id: 4,
    groups: [
      { category: 'Ocean Animals', words: ['WHALE', 'SHARK', 'OCTOPUS', 'CRAB'], color: 'yellow' },
      { category: 'Board Games', words: ['CHESS', 'CLUE', 'RISK', 'GO'], color: 'green' },
      { category: '___ Stone', words: ['LIME', 'SAND', 'COBBLE', 'GOLD'], color: 'blue' },
      { category: 'Shades of Blue', words: ['AZURE', 'COBALT', 'NAVY', 'TEAL'], color: 'purple' },
    ],
  },
  {
    id: 5,
    groups: [
      { category: 'Fruits', words: ['MANGO', 'GUAVA', 'PAPAYA', 'LYCHEE'], color: 'yellow' },
      { category: 'Types of Tea', words: ['OOLONG', 'MATCHA', 'CHAI', 'EARL'], color: 'green' },
      { category: 'Kitchen Tools', words: ['WHISK', 'LADLE', 'TONGS', 'GRATER'], color: 'blue' },
      { category: 'Words After "Back"', words: ['FIRE', 'PACK', 'YARD', 'FLIP'], color: 'purple' },
    ],
  },
  {
    id: 6,
    groups: [
      { category: 'Dances', words: ['WALTZ', 'TANGO', 'SALSA', 'FOXTROT'], color: 'yellow' },
      { category: 'Types of Cheese', words: ['BRIE', 'GOUDA', 'FETA', 'HAVARTI'], color: 'green' },
      { category: 'Famous Explorers', words: ['MARCO', 'DRAKE', 'COOK', 'VASCO'], color: 'blue' },
      { category: 'Words That Follow "Sun"', words: ['BURN', 'RISE', 'SCREEN', 'FLOWER'], color: 'purple' },
    ],
  },
  {
    id: 7,
    groups: [
      { category: 'Types of Bridge', words: ['ARCH', 'ROPE', 'CABLE', 'DRAW'], color: 'yellow' },
      { category: 'Gems', words: ['OPAL', 'TOPAZ', 'JASPER', 'ONYX'], color: 'green' },
      { category: 'Tree Types', words: ['OAK', 'MAPLE', 'CEDAR', 'BIRCH'], color: 'blue' },
      { category: '___ Ring', words: ['BOX', 'BULL', 'EARRING', 'BOXING'], color: 'purple' },
    ],
  },
  {
    id: 8,
    groups: [
      { category: 'Weather Events', words: ['BLIZZARD', 'TYPHOON', 'CYCLONE', 'DROUGHT'], color: 'yellow' },
      { category: 'Cooking Methods', words: ['BRAISE', 'SAUTE', 'POACH', 'BROIL'], color: 'green' },
      { category: 'Types of Music', words: ['JAZZ', 'BLUES', 'FUNK', 'SOUL'], color: 'blue' },
      { category: 'Things with Keys', words: ['PIANO', 'CAR', 'HOTEL', 'CIPHER'], color: 'purple' },
    ],
  },
  {
    id: 9,
    groups: [
      { category: 'Capitals in Europe', words: ['PARIS', 'ROME', 'OSLO', 'BERN'], color: 'yellow' },
      { category: 'Types of Fabric', words: ['LINEN', 'DENIM', 'SATIN', 'TWEED'], color: 'green' },
      { category: 'Famous Mountains', words: ['FUJI', 'DENALI', 'EVEREST', 'K2'], color: 'blue' },
      { category: 'Sounds Animals Make', words: ['BARK', 'CHIRP', 'NEIGH', 'BRAY'], color: 'purple' },
    ],
  },
  {
    id: 10,
    groups: [
      { category: 'Types of Nut', words: ['WALNUT', 'PECAN', 'CASHEW', 'HAZEL'], color: 'yellow' },
      { category: 'Olympic Sports', words: ['LUGE', 'CURLING', 'BIATHLON', 'BOBSLED'], color: 'green' },
      { category: 'Parts of a Ship', words: ['BOW', 'STERN', 'HULL', 'KEEL'], color: 'blue' },
      { category: 'Words That Mean "Mad"', words: ['ANGRY', 'LIVID', 'FURIOUS', 'IRATE'], color: 'purple' },
    ],
  },
  {
    id: 11,
    groups: [
      { category: 'Types of Bread', words: ['BAGUETTE', 'BRIOCHE', 'CIABATTA', 'FOCACCIA'], color: 'yellow' },
      { category: 'Rivers', words: ['NILE', 'AMAZON', 'VOLGA', 'YANGTZE'], color: 'green' },
      { category: 'Ancient Wonders', words: ['PYRAMID', 'COLOSSUS', 'LIGHTHOUSE', 'MAUSOLEUM'], color: 'blue' },
      { category: '___ Cat', words: ['COPY', 'WILD', 'TOM', 'FAT'], color: 'purple' },
    ],
  },
  {
    id: 12,
    groups: [
      { category: 'Types of Fish', words: ['SALMON', 'TROUT', 'TILAPIA', 'HALIBUT'], color: 'yellow' },
      { category: 'Shades of Green', words: ['EMERALD', 'JADE', 'OLIVE', 'MINT'], color: 'green' },
      { category: 'Computing Terms', words: ['CACHE', 'KERNEL', 'PROXY', 'DAEMON'], color: 'blue' },
      { category: 'Words Before "Walk"', words: ['SLEEP', 'BOARD', 'CAKE', 'CROSS'], color: 'purple' },
    ],
  },
  {
    id: 13,
    groups: [
      { category: 'Parts of a Flower', words: ['PETAL', 'SEPAL', 'STAMEN', 'PISTIL'], color: 'yellow' },
      { category: 'Currencies', words: ['FRANC', 'KRONA', 'PESO', 'RUPEE'], color: 'green' },
      { category: 'Types of Soup', words: ['BISQUE', 'CHOWDER', 'MINESTRONE', 'GAZPACHO'], color: 'blue' },
      { category: 'Homophones of Numbers', words: ['WON', 'TOO', 'FOR', 'ATE'], color: 'purple' },
    ],
  },
  {
    id: 14,
    groups: [
      { category: 'Insect Types', words: ['MOTH', 'WASP', 'APHID', 'LOCUST'], color: 'yellow' },
      { category: 'Shakespeare Plays', words: ['HAMLET', 'OTHELLO', 'MACBETH', 'LEAR'], color: 'green' },
      { category: 'Types of Window', words: ['SASH', 'BAY', 'CASEMENT', 'SKYLIGHT'], color: 'blue' },
      { category: 'Words That Follow "Over"', words: ['LOAD', 'NIGHT', 'BOARD', 'COAT'], color: 'purple' },
    ],
  },
  {
    id: 15,
    groups: [
      { category: 'Yoga Poses', words: ['COBRA', 'WARRIOR', 'LOTUS', 'PLANK'], color: 'yellow' },
      { category: 'Types of Sauce', words: ['PESTO', 'AIOLI', 'TAHINI', 'HARISSA'], color: 'green' },
      { category: 'Great Lakes', words: ['HURON', 'ERIE', 'ONTARIO', 'SUPERIOR'], color: 'blue' },
      { category: 'Anagram of Colors', words: ['LUBE', 'YARG', 'WIPTE', 'ELVER'], color: 'purple' },
    ],
  },
  {
    id: 16,
    groups: [
      { category: 'Countries in Africa', words: ['GHANA', 'KENYA', 'MALI', 'TOGO'], color: 'yellow' },
      { category: 'Types of Wine', words: ['MERLOT', 'RIESLING', 'MALBEC', 'VIOGNIER'], color: 'green' },
      { category: 'Constellations', words: ['ORION', 'LYRA', 'CYGNUS', 'DRACO'], color: 'blue' },
      { category: '___ Time', words: ['BED', 'OVER', 'HALF', 'PRIME'], color: 'purple' },
    ],
  },
  {
    id: 17,
    groups: [
      { category: 'Card Suits', words: ['HEARTS', 'SPADES', 'CLUBS', 'DIAMONDS'], color: 'yellow' },
      { category: 'Types of Cloud Computing', words: ['SAAS', 'PAAS', 'IAAS', 'FAAS'], color: 'green' },
      { category: 'Famous Inventors', words: ['TESLA', 'EDISON', 'WATT', 'BELL'], color: 'blue' },
      { category: 'Phobias', words: ['VERTIGO', 'CLAUSTRO', 'ARACHNO', 'XENO'], color: 'purple' },
    ],
  },
  {
    id: 18,
    groups: [
      { category: 'Breakfast Foods', words: ['WAFFLE', 'OMELETTE', 'GRANOLA', 'CREPE'], color: 'yellow' },
      { category: 'Types of Knife', words: ['BOWIE', 'SWITCHBLADE', 'CLEAVER', 'PARING'], color: 'green' },
      { category: 'Dinosaurs', words: ['RAPTOR', 'TRICERATOPS', 'BRACHIOSAURUS', 'IGUANODON'], color: 'blue' },
      { category: 'Words That Can Follow "White"', words: ['BOARD', 'WASH', 'OUT', 'CAP'], color: 'purple' },
    ],
  },
  {
    id: 19,
    groups: [
      { category: 'Types of Shark', words: ['HAMMERHEAD', 'BULL', 'TIGER', 'NURSE'], color: 'yellow' },
      { category: 'Tools in a Toolbox', words: ['WRENCH', 'PLIERS', 'CHISEL', 'AWL'], color: 'green' },
      { category: 'Mediterranean Countries', words: ['SPAIN', 'GREECE', 'TURKEY', 'CROATIA'], color: 'blue' },
      { category: 'Words Meaning "Begin"', words: ['LAUNCH', 'INAUGURATE', 'COMMENCE', 'INITIATE'], color: 'purple' },
    ],
  },
  {
    id: 20,
    groups: [
      { category: 'Fairy Tale Characters', words: ['CINDERELLA', 'RAPUNZEL', 'THUMBELINA', 'RUMPELSTILTSKIN'], color: 'yellow' },
      { category: 'Types of Medal', words: ['GOLD', 'SILVER', 'BRONZE', 'PLATINUM'], color: 'green' },
      { category: 'Types of Steak', words: ['SIRLOIN', 'RIBEYE', 'TENDERLOIN', 'PORTERHOUSE'], color: 'blue' },
      { category: '___ Fox', words: ['ARCTIC', 'RED', 'SILVER', 'GRAY'], color: 'purple' },
    ],
  },
  {
    id: 21,
    groups: [
      { category: 'Asian Capitals', words: ['TOKYO', 'BEIJING', 'SEOUL', 'BANGKOK'], color: 'yellow' },
      { category: 'Types of Poetry', words: ['HAIKU', 'SONNET', 'ODE', 'LIMERICK'], color: 'green' },
      { category: 'Martial Arts', words: ['JUDO', 'KARATE', 'AIKIDO', 'TAEKWONDO'], color: 'blue' },
      { category: 'Things That Can "Run"', words: ['NOSE', 'TAP', 'PROGRAM', 'RIVER'], color: 'purple' },
    ],
  },
  {
    id: 22,
    groups: [
      { category: 'Types of Rock', words: ['GRANITE', 'BASALT', 'SHALE', 'PUMICE'], color: 'yellow' },
      { category: 'Words for "Beautiful"', words: ['GORGEOUS', 'STUNNING', 'RADIANT', 'EXQUISITE'], color: 'green' },
      { category: 'Classic Board Games', words: ['MONOPOLY', 'SCRABBLE', 'TRIVIAL', 'STRATEGO'], color: 'blue' },
      { category: 'Things With Rings', words: ['TREE', 'PLANET', 'PHONE', 'BOXING'], color: 'purple' },
    ],
  },
  {
    id: 23,
    groups: [
      { category: 'Parts of a Castle', words: ['DRAWBRIDGE', 'TURRET', 'MOAT', 'BATTLEMENT'], color: 'yellow' },
      { category: 'Words Ending in "-ling"', words: ['DUCKLING', 'YEARLING', 'SAPLING', 'FLEDGLING'], color: 'green' },
      { category: 'Types of Government', words: ['DEMOCRACY', 'OLIGARCHY', 'THEOCRACY', 'MONARCHY'], color: 'blue' },
      { category: 'Words Before "House"', words: ['TREE', 'OPEN', 'STORE', 'GREEN'], color: 'purple' },
    ],
  },
  {
    id: 24,
    groups: [
      { category: 'Pizza Toppings', words: ['PEPPERONI', 'ANCHOVY', 'PROSCIUTTO', 'ARUGULA'], color: 'yellow' },
      { category: 'Shades of Yellow', words: ['AMBER', 'SAFFRON', 'GOLDENROD', 'CREAM'], color: 'green' },
      { category: 'Words After "Eye"', words: ['BROW', 'LID', 'LASH', 'BALL'], color: 'blue' },
      { category: 'Famous Duos (first names)', words: ['TOM', 'SHERLOCK', 'FRODO', 'ROMEO'], color: 'purple' },
    ],
  },
  {
    id: 25,
    groups: [
      { category: 'Compass Directions', words: ['NORTH', 'SOUTH', 'EAST', 'WEST'], color: 'yellow' },
      { category: 'Things in Space', words: ['NEBULA', 'PULSAR', 'QUASAR', 'COMET'], color: 'green' },
      { category: 'Words That Follow "Out"', words: ['BREAK', 'DOOR', 'LOOK', 'RAGE'], color: 'blue' },
      { category: 'Types of Beer', words: ['LAGER', 'STOUT', 'PILSNER', 'ALE'], color: 'purple' },
    ],
  },
  {
    id: 26,
    groups: [
      { category: 'Olympic Summer Sports', words: ['ARCHERY', 'FENCING', 'ROWING', 'DIVING'], color: 'yellow' },
      { category: 'Things You Throw', words: ['DICE', 'FRISBEE', 'JAVELIN', 'PARTY'], color: 'green' },
      { category: 'Types of Lens', words: ['CONVEX', 'CONCAVE', 'BIFOCAL', 'WIDE'], color: 'blue' },
      { category: '___ Apple', words: ['PINE', 'OAK', 'CRAB', 'ADAM\'S'], color: 'purple' },
    ],
  },
  {
    id: 27,
    groups: [
      { category: 'Words for "Tired"', words: ['WEARY', 'DROWSY', 'LETHARGIC', 'FATIGUED'], color: 'yellow' },
      { category: 'Types of Bear', words: ['POLAR', 'KODIAK', 'GRIZZLY', 'PANDA'], color: 'green' },
      { category: 'Waterfall Names', words: ['NIAGARA', 'VICTORIA', 'ANGEL', 'IGUAZU'], color: 'blue' },
      { category: 'Things You Can "Drop"', words: ['BALL', 'HINT', 'ANCHOR', 'NAME'], color: 'purple' },
    ],
  },
  {
    id: 28,
    groups: [
      { category: 'Countries in South America', words: ['CHILE', 'PERU', 'ECUADOR', 'URUGUAY'], color: 'yellow' },
      { category: 'Types of Punctuation', words: ['COLON', 'HYPHEN', 'TILDE', 'COMMA'], color: 'green' },
      { category: 'Ancient Civilizations', words: ['AZTEC', 'ROMAN', 'MAYAN', 'INCA'], color: 'blue' },
      { category: 'Things That Can "Crack"', words: ['CODE', 'EGG', 'JOKE', 'KNUCKLE'], color: 'purple' },
    ],
  },
  {
    id: 29,
    groups: [
      { category: 'Famous Scientists', words: ['NEWTON', 'DARWIN', 'CURIE', 'HAWKING'], color: 'yellow' },
      { category: 'Types of Chocolate', words: ['DARK', 'MILK', 'WHITE', 'RUBY'], color: 'green' },
      { category: 'Things in a Courtroom', words: ['BAILIFF', 'GAVEL', 'WITNESS', 'VERDICT'], color: 'blue' },
      { category: 'Words Before "Cake"', words: ['CUP', 'CHEESE', 'PAN', 'LAYER'], color: 'purple' },
    ],
  },
  {
    id: 30,
    groups: [
      { category: 'Types of Volcano', words: ['SHIELD', 'CINDER', 'CALDERA', 'COMPOSITE'], color: 'yellow' },
      { category: 'Things That Come in Dozens', words: ['EGGS', 'ROSES', 'DONUTS', 'MUFFINS'], color: 'green' },
      { category: 'Nobel Prize Categories', words: ['PHYSICS', 'CHEMISTRY', 'PEACE', 'LITERATURE'], color: 'blue' },
      { category: 'Words Meaning "Fake"', words: ['PHONY', 'SHAM', 'BOGUS', 'COUNTERFEIT'], color: 'purple' },
    ],
  },
  {
    id: 31,
    groups: [
      { category: 'Words Associated with Magic', words: ['WAND', 'SPELL', 'POTION', 'CHARM'], color: 'yellow' },
      { category: 'Languages', words: ['SWAHILI', 'BASQUE', 'CATALAN', 'WELSH'], color: 'green' },
      { category: 'Types of Triangle', words: ['SCALENE', 'ISOCELES', 'EQUILATERAL', 'OBTUSE'], color: 'blue' },
      { category: 'Something ___ (can precede "thing")', words: ['EVERY', 'NO', 'ANY', 'SOME'], color: 'purple' },
    ],
  },
  {
    id: 32,
    groups: [
      { category: 'Words for "House"', words: ['ABODE', 'DOMICILE', 'DWELLING', 'RESIDENCE'], color: 'yellow' },
      { category: 'Types of Map', words: ['TOPOGRAPHIC', 'POLITICAL', 'WEATHER', 'STREET'], color: 'green' },
      { category: 'Video Game Genres', words: ['RPG', 'FPS', 'RTS', 'MMORPG'], color: 'blue' },
      { category: 'Words Before "Book"', words: ['NOTE', 'TEXT', 'GUIDE', 'COOK'], color: 'purple' },
    ],
  },
];
