// Curriculum-aligned English banks for Instituto Faro (1st, 2nd, 3rd Grade Secundaria)
// Single clear answers only. 1st grade includes literal Spanish translation underneath.

export const GRADE_BANKS = {
  1: {
    label: '1st Grade',
    topic: 'be & have got · Describing People & Family',
    questions: [
      {
        prompt: 'My sister ___ curly hair.',
        literal: 'Mi hermana tiene cabello rizado.',
        options: ['has got', 'have got', 'is got'],
        answer: 0,
        explain: 'Use "has got" with he / she / it.',
      },
      {
        prompt: 'I ___ brown eyes and short hair.',
        literal: 'Yo tengo ojos cafés y cabello corto.',
        options: ['has got', 'have got', 'am got'],
        answer: 1,
        explain: 'Use "have got" with I / you / we / they.',
      },
      {
        prompt: 'My dad ___ very tall.',
        literal: 'Mi papá es muy alto.',
        options: ['has got', 'are', 'is'],
        answer: 2,
        explain: 'Use "is" with height and adjectives (tall, short, funny).',
      },
      {
        prompt: 'They ___ twins.',
        literal: 'Ellos son gemelos.',
        options: ['is', 'are', 'have got'],
        answer: 1,
        explain: 'Use "are" with they / we / you.',
      },
      {
        prompt: 'My grandpa ___ a white beard.',
        literal: 'Mi abuelo tiene una barba blanca.',
        options: ['is', 'have got', 'has got'],
        answer: 2,
        explain: 'Beard is a thing you have: "has got a beard".',
      },
      {
        prompt: 'We ___ a big family.',
        literal: 'Nosotros tenemos una familia grande.',
        options: ['have got', 'has got', 'are'],
        answer: 0,
        explain: 'Use "have got" with "we".',
      },
      {
        prompt: 'She ___ glasses.',
        literal: 'Ella tiene lentes.',
        options: ['is', 'has got', 'have got'],
        answer: 1,
        explain: 'Use "has got" with "she".',
      },
      {
        prompt: '___ your brother got dark hair?',
        literal: '¿Tu hermano tiene cabello oscuro?',
        options: ['Has', 'Have', 'Is'],
        answer: 0,
        explain: 'Questions with he/she start with "Has ... got?"',
      },
      {
        prompt: 'He ___ not got freckles.',
        literal: 'Él no tiene pecas.',
        options: ['have', 'is', 'has'],
        answer: 2,
        explain: 'Negative with "he": "He has not got" (hasn\'t got).',
      },
      {
        prompt: 'My cousins ___ twelve years old.',
        literal: 'Mis primos tienen doce años.',
        options: ['have got', 'are', 'is'],
        answer: 1,
        explain: 'In English, age uses "be": "are twelve years old".',
      },
      {
        prompt: 'Her name ___ Ana.',
        literal: 'Su nombre es Ana.',
        options: ['is', 'are', 'has got'],
        answer: 0,
        explain: '"Her name" is singular: "Her name is Ana."',
      },
      {
        prompt: 'You ___ a cool backpack!',
        literal: '¡Tú tienes una mochila genial!',
        options: ['has got', 'have got', 'is'],
        answer: 1,
        explain: 'Use "have got" with "you".',
      },
      {
        prompt: 'My dog ___ big ears.',
        literal: 'Mi perro tiene orejas grandes.',
        options: ['has got', 'have got', 'are'],
        answer: 0,
        explain: 'Use "has got" for an animal (it).',
      },
      {
        prompt: 'I ___ from Saltillo.',
        literal: 'Yo soy de Saltillo.',
        options: ['is', 'am', 'have got'],
        answer: 1,
        explain: 'Use "I am" for origin and identity.',
      },
      {
        prompt: 'My best friend ___ straight black hair.',
        literal: 'Mi mejor amigo tiene cabello negro lacio.',
        options: ['have got', 'is', 'has got'],
        answer: 2,
        explain: 'Singular friend (he/she) uses "has got".',
      },
      {
        prompt: 'Are they your brothers? — Yes, they ___.',
        literal: '¿Ellos son tus hermanos? — Sí, ellos son.',
        options: ['are', 'have', 'is'],
        answer: 0,
        explain: 'Short answer matches "Are they?" → "Yes, they are."',
      },
    ],
  },
  2: {
    label: '2nd Grade',
    topic: 'Past Simple & Past Continuous (when)',
    questions: [
      {
        prompt: 'I was drawing a cat when my pencil ___.',
        options: ['broke', 'breaking', 'was break'],
        answer: 0,
        explain: 'Short interruption after "when" uses Past Simple: "broke".',
      },
      {
        prompt: 'She ___ painting when the bell rang.',
        options: ['were', 'was', 'did'],
        answer: 1,
        explain: 'Past Continuous with "she": "was + -ing".',
      },
      {
        prompt: 'They ___ walking to school when it started to rain.',
        options: ['was', 'were', 'are'],
        answer: 1,
        explain: 'Past Continuous with "they": "were + -ing".',
      },
      {
        prompt: 'He was running when he ___ his phone.',
        options: ['dropped', 'dropping', 'was drop'],
        answer: 0,
        explain: 'Past Simple of "drop" is "dropped".',
      },
      {
        prompt: 'What were you ___ at 8 p.m. yesterday?',
        options: ['do', 'did', 'doing'],
        answer: 2,
        explain: '"Were you + verb-ing" for Past Continuous questions.',
      },
      {
        prompt: 'We ___ a movie when the lights went out.',
        options: ['were watching', 'watched', 'was watching'],
        answer: 0,
        explain: 'Action in progress uses "were watching".',
      },
      {
        prompt: 'Past simple of DRAW: Yesterday I ___ a portrait.',
        options: ['drawed', 'drew', 'drawn'],
        answer: 1,
        explain: '"Draw" is irregular: draw → drew.',
      },
      {
        prompt: 'Past simple of SEE: She ___ a famous painting.',
        options: ['seed', 'saw', 'seen'],
        answer: 1,
        explain: '"See" is irregular: see → saw.',
      },
      {
        prompt: 'I ___ sleeping when my alarm rang.',
        options: ['was', 'were', 'did'],
        answer: 0,
        explain: '"I" uses "was" in Past Continuous.',
      },
      {
        prompt: 'My friend was texting when he ___ into a door.',
        options: ['walk', 'walked', 'walking'],
        answer: 1,
        explain: 'The interruption uses Past Simple: "walked".',
      },
      {
        prompt: 'Past simple of FLY: The bird ___ out the window.',
        options: ['flied', 'flew', 'flying'],
        answer: 1,
        explain: '"Fly" is irregular: fly → flew.',
      },
      {
        prompt: 'Past simple of WRITE: He ___ a comic story.',
        options: ['wrote', 'writed', 'writing'],
        answer: 0,
        explain: '"Write" is irregular: write → wrote.',
      },
      {
        prompt: 'We weren\'t ___ loudly during the gallery tour.',
        options: ['talk', 'talked', 'talking'],
        answer: 2,
        explain: '"Weren\'t + verb-ing" for negative Past Continuous.',
      },
      {
        prompt: 'She was riding her bike when she ___ a dog.',
        options: ['saw', 'seeing', 'was see'],
        answer: 0,
        explain: 'Sudden event after "when": Past Simple "saw".',
      },
      {
        prompt: 'Past simple of FALL: The brush ___ on the floor.',
        options: ['falled', 'fell', 'falling'],
        answer: 1,
        explain: '"Fall" is irregular: fall → fell.',
      },
      {
        prompt: '___ it raining when you left Faro?',
        options: ['Was', 'Were', 'Did'],
        answer: 0,
        explain: '"It" takes "Was" in Past Continuous.',
      },
    ],
  },
  3: {
    label: '3rd Grade',
    topic: 'Where in the world? · Travel & Future',
    questions: [
      {
        prompt: 'Visit Monterrey! You ___ the mountains.',
        options: ['will see', 'seeing', 'are see'],
        answer: 0,
        explain: 'Prediction / promise uses "will + base verb": "will see".',
      },
      {
        prompt: 'Next summer, we ___ to visit Oaxaca.',
        options: ['going', 'are going', 'will going'],
        answer: 1,
        explain: 'Future plan: "be + going to + verb" → "are going to visit".',
      },
      {
        prompt: '___ a walk in Fundidora Park!',
        options: ['Take', 'Taking', 'Took'],
        answer: 0,
        explain: 'Travel recommendations use the imperative: "Take a walk!"',
      },
      {
        prompt: 'She is going to ___ her passport tonight.',
        options: ['packs', 'packing', 'pack'],
        answer: 2,
        explain: 'After "going to", always use the base verb: "pack".',
      },
      {
        prompt: 'I think it ___ tomorrow in Cancun.',
        options: ['will be sunny', 'is sun', 'going to sunny'],
        answer: 0,
        explain: 'Use "will be + adjective" for weather predictions.',
      },
      {
        prompt: 'Don\'t forget to ___ the local museum!',
        options: ['visiting', 'visit', 'visited'],
        answer: 1,
        explain: '"Don\'t forget to + base verb" → "visit".',
      },
      {
        prompt: 'They ___ going to stay at a beach hotel.',
        options: ['is', 'will', 'are'],
        answer: 2,
        explain: '"They" takes "are going to".',
      },
      {
        prompt: 'You\'ll ___ the street food in Mexico City!',
        options: ['love', 'loving', 'loved'],
        answer: 0,
        explain: 'After "You\'ll" (you will), use the base verb: "love".',
      },
      {
        prompt: 'We need a ___ to fly to another country.',
        options: ['passport', 'notebook', 'helmet'],
        answer: 0,
        explain: 'International flights require a passport.',
      },
      {
        prompt: '___ you going to travel in December?',
        options: ['Will', 'Are', 'Do'],
        answer: 1,
        explain: '"Going to" questions use "Are you going to...?"',
      },
      {
        prompt: 'He ___ miss the flight if he wakes up late.',
        options: ['will', 'is', 'going'],
        answer: 0,
        explain: 'First conditional result uses "will + base verb".',
      },
      {
        prompt: 'Our flight ___ at 7:00 a.m. tomorrow.',
        options: ['leaves', 'leaving', 'left'],
        answer: 0,
        explain: 'Schedules and timetables use Present Simple: "leaves".',
      },
      {
        prompt: 'I won\'t ___ my umbrella—it never rains there.',
        options: ['took', 'taking', 'take'],
        answer: 2,
        explain: 'After "won\'t" (will not), use the base verb: "take".',
      },
      {
        prompt: 'Which word means "a trip by plane"?',
        options: ['flight', 'luggage', 'brochure'],
        answer: 0,
        explain: 'A trip by plane is a "flight".',
      },
      {
        prompt: 'What ___ you do when you arrive in Tokyo?',
        options: ['will', 'are', 'have'],
        answer: 0,
        explain: '"What will you do?" asks about a future action.',
      },
      {
        prompt: 'You should ___ warm clothes for the mountains.',
        options: ['wearing', 'wear', 'wore'],
        answer: 1,
        explain: 'Advice with "should" always takes the base verb: "wear".',
      },
    ],
  },
};

export const WORKSHOP_SENTENCES = {
  1: [
    {
      chunks: ['My sister', 'has got', 'curly', 'hair.'],
      literal: 'Mi hermana tiene cabello rizado.',
    },
    {
      chunks: ['My dad', 'is', 'very', 'tall.'],
      literal: 'Mi papá es muy alto.',
    },
    {
      chunks: ['I', 'have got', 'brown', 'eyes.'],
      literal: 'Yo tengo ojos cafés.',
    },
    {
      chunks: ['She', 'has got', 'cool', 'glasses.'],
      literal: 'Ella tiene lentes geniales.',
    },
    {
      chunks: ['We', 'have got', 'a big', 'family.'],
      literal: 'Nosotros tenemos una familia grande.',
    },
    {
      chunks: ['My grandpa', 'has got', 'a white', 'beard.'],
      literal: 'Mi abuelo tiene una barba blanca.',
    },
  ],
  2: [
    {
      chunks: ['I was', 'drawing', 'when it', 'broke.'],
      literal: 'Say the full past sentence aloud!',
    },
    {
      chunks: ['She was', 'painting', 'when the', 'bell rang.'],
      literal: 'Say the full past sentence aloud!',
    },
    {
      chunks: ['We were', 'walking', 'when it', 'rained.'],
      literal: 'Say the full past sentence aloud!',
    },
    {
      chunks: ['He was', 'running', 'when he', 'fell.'],
      literal: 'Say the full past sentence aloud!',
    },
    {
      chunks: ['They were', 'watching', 'when lights', 'went out.'],
      literal: 'Say the full past sentence aloud!',
    },
    {
      chunks: ['She was', 'riding', 'when she', 'saw it.'],
      literal: 'Say the full past sentence aloud!',
    },
  ],
  3: [
    {
      chunks: ['We are', 'going to', 'visit', 'Oaxaca.'],
      literal: 'Say the full travel plan aloud!',
    },
    {
      chunks: ['You will', 'see the', 'tall', 'mountains.'],
      literal: 'Say the full prediction aloud!',
    },
    {
      chunks: ['Take a', 'walk in', 'the big', 'park!'],
      literal: 'Say the travel recommendation aloud!',
    },
    {
      chunks: ['She is', 'going to', 'pack her', 'passport.'],
      literal: 'Say the full future plan aloud!',
    },
    {
      chunks: ['You will', 'love the', 'street', 'food!'],
      literal: 'Say the full travel promise aloud!',
    },
    {
      chunks: ['Our flight', 'leaves at', 'seven', 'tomorrow.'],
      literal: 'Say the full schedule aloud!',
    },
  ],
};

export const PIT_CALLOUTS = {
  1: [
    { line: 'Our driver has got a fast kart!', literal: 'Nuestro piloto tiene un kart rápido.' },
    { line: 'We have got four new tires!', literal: 'Nosotros tenemos cuatro llantas nuevas.' },
    { line: 'Our team is ready to race!', literal: 'Nuestro equipo está listo para correr.' },
    { line: 'He has got a bright helmet!', literal: 'Él tiene un casco brillante.' },
  ],
  2: [
    { line: 'We were racing when the tire popped!', literal: 'Read aloud to lock Tire 1!' },
    { line: 'He was drifting when he hit the curb!', literal: 'Read aloud to lock Tire 2!' },
    { line: 'Our kart stopped when the pit opened!', literal: 'Read aloud to lock Tire 3!' },
    { line: 'They were cheering when we finished!', literal: 'Read aloud to lock Tire 4!' },
  ],
  3: [
    { line: 'We are going to win this race!', literal: 'Read aloud to lock Tire 1!' },
    { line: 'Our driver will pass everyone!', literal: 'Read aloud to lock Tire 2!' },
    { line: 'Take the fast lane after the pit!', literal: 'Read aloud to lock Tire 3!' },
    { line: 'We will finish in first place!', literal: 'Read aloud to lock Tire 4!' },
  ],
};

export function completeSentence(q) {
  if (!q) return '';
  const correct = q.options?.[q.answer] || '';
  if (q.prompt.includes('___')) {
    return q.prompt.replace('___', correct);
  }
  return `${q.prompt} — ${correct}`;
}

export function pickWorkshop(grade, seed = 0) {
  const list = WORKSHOP_SENTENCES[grade] || WORKSHOP_SENTENCES[1];
  return list[seed % list.length];
}

export function getPitCallout(grade, boltIndex = 0) {
  const list = PIT_CALLOUTS[grade] || PIT_CALLOUTS[1];
  return list[Math.max(0, Math.min(list.length - 1, boltIndex))];
}

export function pickQuestion(grade, usedIndices, visible = new Set()) {
  const bank = GRADE_BANKS[grade] || GRADE_BANKS[1];
  const total = bank.questions.length;
  let available = [];
  for (let i = 0; i < total; i++) {
    if (!usedIndices.has(i)) available.push(i);
  }
  if (available.length === 0) {
    usedIndices.clear();
    for (let i = 0; i < total; i++) available.push(i);
  }
  // Keep each crew's cycle intact when only a shared prompt remains.
  const unique = available.filter(index => !visible.has(index));
  const pool = unique.length ? unique : available;
  const idx = pool[Math.floor(Math.random() * pool.length)];
  usedIndices.add(idx);
  return { index: idx, ...bank.questions[idx] };
}
