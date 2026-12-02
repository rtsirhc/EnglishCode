/* ── Vocabulary banks for Spelling Bee: one per round, easiest first ── */

export const LEVEL_NAMES = ['Easy', 'Elementary', 'Intermediate', 'Hard', 'Expert'];

export const DEFAULT_BANKS = [
  `
    cat dog book tree desk bread water family school friend bus van pin mask flag cup bowl
    plate spoon girl man men baby boy city town golf drums plus times eggs oil nuts sugar
    honey truck taxi drive find high low safe flat cheap April July Monday green happy
    window
  `,
  `
    January February August September October November December laptop tablet camera
    hockey flute thirty forty fifty seventy minus equals model sticker shiny plain study
    teach break carry shout whisper touch share tram scooter bench flour vanilla score
    child children woman women babies person people Brazil Mexico Japan kitchen orange
    bottle chicken weather winter breakfast
  `,
  `
    xylophone volleyball calculator headphone Australia autograph bracelet colorful
    printed motorcycle expensive crowded comfortable boring exciting steep dangerous
    teenager signpost fountain Wednesday Thursday beautiful vegetable chocolate dictionary
    sandwich umbrella neighbor mountain elephant different important favorite interesting
    because tomorrow language library yesterday hospital medicine
  `,
  `
    restaurant environment knowledge temperature government separate believe receive
    successful necessary disappear beginning delicious adventure strawberry scissors
    daughter thought although through foreign island science calendar definitely
    immediately opportunity experience independent vocabulary technology photograph
    laboratory communicate competition professional responsible advertisement apologize
    surprise
  `,
  `
    accommodate embarrass conscience conscientious rhythm questionnaire entrepreneur
    bureaucracy mischievous pronunciation guarantee occurrence millennium perseverance
    maintenance privilege psychology pneumonia silhouette souvenir surveillance thorough
    unprecedented miscellaneous hierarchy hypocrisy fluorescent camouflage catastrophe
    choreography exaggerate chrysanthemum reconnaissance metamorphosis onomatopoeia
    parliament sovereignty photosynthesis archaeology bibliography kaleidoscope nauseous
  `,
].map((text) => text.trim().split(/\s+/));

/** Trim, drop blanks and remove duplicates ignoring case. */
export function uniqueWords(words) {
  const seen = new Set();
  return words.map((w) => w.trim().replace(/\s+/g, ' ')).filter((w) => {
    const key = w.toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Clean every bank and keep each word only in the easiest bank that has it. */
export function uniqueBanks(banks) {
  const all = uniqueWords(banks.flat());
  const left = new Set(all);
  return banks.map((bank) => uniqueWords(bank).filter((w) => left.delete(w)));
}

/** Bank index for a round: one level up per lap, staying on the hardest. */
export function levelForRound(round, banks) {
  return Math.min(Math.max(round, 1), banks.length) - 1;
}

/**
 * Pick a random unused word from the level. If it is exhausted, use the next
 * harder bank that has words, then the nearest easier one. Null if none is left.
 */
export function drawWord(banks, usedWords, level) {
  const order = [
    ...banks.slice(level),
    ...banks.slice(0, level).reverse(),
  ];
  for (const bank of order) {
    const unused = bank.filter((w) => !usedWords.includes(w));
    if (unused.length) return unused[Math.floor(Math.random() * unused.length)];
  }
  return null;
}

/**
 * Score a word by difficulty.
 * Higher score = harder word.
 *   - base: string length
 *   - multi-word bonus: +4 per extra word
 *   - special chars (hyphens, periods): +2 each
 */
function getDifficultyScore(word) {
  const len = word.length;
  const wordCount = word.trim().split(/\s+/).length;
  const specialChars = (word.match(/[-.']/g) || []).length;
  return len + (wordCount - 1) * 4 + specialChars * 2;
}

/** Spread a plain word list (e.g. a content pack) across the levels by difficulty. */
export function splitByDifficulty(words) {
  const sorted = uniqueWords(words).sort((a, b) => getDifficultyScore(a) - getDifficultyScore(b));
  const n = LEVEL_NAMES.length;
  return LEVEL_NAMES.map((_, i) =>
    sorted.slice(Math.floor((i * sorted.length) / n), Math.floor(((i + 1) * sorted.length) / n)));
}

/** One name per line; blank lines are ignored. */
export function parseNames(text) {
  return text.split(/\r?\n/).map((name) => name.trim().replace(/\s+/g, ' ')).filter(Boolean);
}
