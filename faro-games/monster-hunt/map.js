// Monster Town: 12 × 12, north at the top. Columns A–L (west → east), rows 1–12 (north → south).
// m mountains · f forest · g grass · p park · r road · b bridge · w water · s sand
export const TERRAIN = [
  'mmffgrggwggg',
  'mfffgrggwggg',
  'ffgggrggwggg',
  'gggggrggwwgg',
  'gggggrgggwgg',
  'rrrrrrrrrbrr',
  'gggggrgggwgg',
  'pppggrgggwgg',
  'pppggrggwwgg',
  'gggggrgswwww',
  'gggggrswwwww',
  'gggggrswwwww',
];

// [emoji, name, row, col]  (0-based)
export const PLACES = [
  ['🏔️', 'mountains',    0, 0],
  ['🌋', 'volcano',      0, 11],
  ['🏛️', 'museum',       1, 6],
  ['🏰', 'castle',       1, 4],
  ['🦁', 'zoo',          1, 10],
  ['⛺', 'campsite',     2, 2],
  ['📚', 'library',      3, 0],
  ['🏭', 'factory',      3, 11],
  ['⛪', 'church',       4, 1],
  ['🏫', 'school',       4, 3],
  ['🏥', 'hospital',     4, 6],
  ['🏪', 'supermarket',  3, 7],
  ['🚉', 'station',      4, 11],
  ['🚓', 'police',       6, 3],
  ['🏦', 'bank',         6, 6],
  ['🏨', 'hotel',        6, 10],
  ['⛲', 'fountain',     7, 1],
  ['🚒', 'fire station', 7, 4],
  ['🎬', 'cinema',       7, 7],
  ['🏤', 'post office',  8, 6],
  ['🍦', 'ice cream',    8, 7],
  ['🎡', 'big wheel',    8, 11],
  ['🛝', 'playground',   9, 2],
  ['🏟️', 'stadium',      9, 3],
  ['🍕', 'pizzeria',    10, 1],
  ['🏖️', 'beach',       10, 6],
  ['⛵', 'boat',        10, 9],
  ['🐄', 'farm',        11, 1],
];

// Big area labels drawn on the map (text only).
export const AREAS = [
  ['FOREST', 1.6, 1.9],
  ['RIVER', 2.5, 8.5, -90],
  ['LAKE', 11.2, 10.4],
  ['PARK', 8.6, 0.85],
];
export const ROADS = [
  ['MAIN STREET', 5, 7, 0],     // row 6, horizontal
  ['LONG ROAD', 9.5, 5, -90],    // column F, vertical
];

export const PHRASES = [
  'two squares north of the hospital',
  'next to the bank, on the east side',
  'between the school and the police station',
  'in the lake, south of the boat',
  'one square west of the cinema',
  'in the forest, next to the campsite',
  'on Main Street, near the bridge',
  'in the corner, next to the volcano',
  'south of the stadium',
  'east of the river, north of the hotel',
];
