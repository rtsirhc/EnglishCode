// Gift Heist — Holiday Speaking Showdown
// 84 single-answer spoken English challenges across 3 grade levels (A1, A2, B1).
// Every challenge has ONE unambiguous spoken sentence answer.

export const LEVELS = {
  1: {
    id: 1,
    cefr: 'A1',
    name: 'Level 1',
    grade: '1st Grade · A1',
    shortLabel: '1st · A1',
    focus: 'be · have got · family & winter visuals',
    accent: '#2c8c67',
    hasLiteralBridge: true,
    items: [
      // --- VISUAL FILL-IN (10) ---
      {
        id: 'l1-01',
        type: 'fill',
        scene: 'snowman',
        prompt: 'The snowman ___ a red scarf and a carrot nose.',
        choices: ['has got', 'have got', 'is'],
        answer: 'The snowman has got a red scarf and a carrot nose.',
        highlight: 'has got',
        hint: 'One snowman (it) -> use "has got" for things it has.',
        literal: 'El muñeco de nieve tiene una bufanda roja y una nariz de zanahoria.'
      },
      {
        id: 'l1-02',
        type: 'fill',
        scene: 'santa',
        prompt: 'Santa ___ a long white beard.',
        choices: ['is', 'has got', 'have got'],
        answer: 'Santa has got a long white beard.',
        highlight: 'has got',
        hint: 'Santa (he) -> use "has got" for appearance.',
        literal: 'Santa tiene una barba blanca larga.'
      },
      {
        id: 'l1-03',
        type: 'fill',
        scene: 'tree',
        prompt: 'Our Christmas tree ___ very tall and bright.',
        choices: ['is', 'are', 'has got'],
        answer: 'Our Christmas tree is very tall and bright.',
        highlight: 'is',
        hint: 'Adjectives (tall, bright) use "be": is.',
        literal: 'Nuestro árbol de Navidad es muy alto y brillante.'
      },
      {
        id: 'l1-04',
        type: 'fill',
        scene: 'gifts',
        prompt: 'We ___ ten big presents under the tree.',
        choices: ['has got', 'have got', 'are'],
        answer: 'We have got ten big presents under the tree.',
        highlight: 'have got',
        hint: 'With "we", always use "have got".',
        literal: 'Nosotros tenemos diez regalos grandes debajo del árbol.'
      },
      {
        id: 'l1-05',
        type: 'fill',
        scene: 'reindeer',
        prompt: 'The reindeer ___ brown fur and a shiny red nose.',
        choices: ['has got', 'have got', 'is'],
        answer: 'The reindeer has got brown fur and a shiny red nose.',
        highlight: 'has got',
        hint: 'One reindeer (it) -> "has got".',
        literal: 'El reno tiene pelaje café y una nariz roja brillante.'
      },
      {
        id: 'l1-06',
        type: 'fill',
        scene: 'family',
        prompt: 'My cousins ___ happy on Christmas Eve.',
        choices: ['is', 'are', 'have got'],
        answer: 'My cousins are happy on Christmas Eve.',
        highlight: 'are',
        hint: 'Plural subject (my cousins = they) + feeling -> "are".',
        literal: 'Mis primos están felices en Nochebuena.'
      },
      {
        id: 'l1-07',
        type: 'fill',
        scene: 'cocoa',
        prompt: 'I ___ a warm mug of hot chocolate.',
        choices: ['has got', 'am', 'have got'],
        answer: 'I have got a warm mug of hot chocolate.',
        highlight: 'have got',
        hint: 'With "I", use "have got".',
        literal: 'Yo tengo una taza tibia de chocolate caliente.'
      },
      {
        id: 'l1-08',
        type: 'fill',
        scene: 'fireplace',
        prompt: '___ your sister got a red winter sweater?',
        choices: ['Has', 'Have', 'Is'],
        answer: 'Has your sister got a red winter sweater?',
        highlight: 'Has',
        hint: 'Question with "she" (your sister) -> "Has ... got?"',
        literal: '¿Tu hermana tiene un suéter rojo de invierno?'
      },
      {
        id: 'l1-09',
        type: 'fill',
        scene: 'cabin',
        prompt: 'The winter cabin ___ in the snowy mountains.',
        choices: ['are', 'is', 'has got'],
        answer: 'The winter cabin is in the snowy mountains.',
        highlight: 'is',
        hint: 'One place (the cabin) -> use "is".',
        literal: 'La cabaña de invierno está en las montañas nevadas.'
      },
      {
        id: 'l1-10',
        type: 'fill',
        scene: 'bells',
        prompt: 'They ___ got silver bells on their sled.',
        choices: ['has', 'have', 'are'],
        answer: 'They have got silver bells on their sled.',
        highlight: 'have',
        hint: 'With "they", use "have got".',
        literal: 'Ellos tienen campanas plateadas en su trineo.'
      },

      // --- FIX THE GRINCH'S MISTAKE (6) ---
      {
        id: 'l1-11',
        type: 'fix',
        scene: 'family',
        prompt: 'My grandparents has got a big fireplace.',
        wrongWord: 'has got',
        answer: 'My grandparents have got a big fireplace.',
        highlight: 'have got',
        hint: '"My grandparents" is plural (they) -> change "has got".',
        literal: 'Mis abuelos tienen una chimenea grande.'
      },
      {
        id: 'l1-12',
        type: 'fix',
        scene: 'snowman',
        prompt: 'My brother is got curly brown hair.',
        wrongWord: 'is got',
        answer: 'My brother has got curly brown hair.',
        highlight: 'has got',
        hint: 'Never say "is got" -> use "has got" with "he".',
        literal: 'Mi hermano tiene cabello café rizado.'
      },
      {
        id: 'l1-13',
        type: 'fix',
        scene: 'fireworks',
        prompt: 'The New Year fireworks is very loud.',
        wrongWord: 'is',
        answer: 'The New Year fireworks are very loud.',
        highlight: 'are',
        hint: '"Fireworks" is plural -> use "are".',
        literal: 'Los fuegos artificiales de Año Nuevo son muy ruidosos.'
      },
      {
        id: 'l1-14',
        type: 'fix',
        scene: 'santa',
        prompt: 'My aunt have got green eyes and glasses.',
        wrongWord: 'have got',
        answer: 'My aunt has got green eyes and glasses.',
        highlight: 'has got',
        hint: '"My aunt" (she) takes "has got".',
        literal: 'Mi tía tiene ojos verdes y lentes.'
      },
      {
        id: 'l1-15',
        type: 'fix',
        scene: 'gingerbread',
        prompt: 'I has got three gingerbread cookies.',
        wrongWord: 'has got',
        answer: 'I have got three gingerbread cookies.',
        highlight: 'have got',
        hint: 'With "I", always use "have got".',
        literal: 'Yo tengo tres galletas de jengibre.'
      },
      {
        id: 'l1-16',
        type: 'fix',
        scene: 'skaters',
        prompt: 'My cousin have twelve years old today.',
        wrongWord: 'have',
        answer: 'My cousin is twelve years old today.',
        highlight: 'is',
        hint: 'In English, age uses "be" (is), not "have"!',
        literal: 'Mi primo tiene doce años hoy (en inglés: es doce años viejo).'
      },

      // --- WORD BLAST / COMPLETE THE WORD (6) ---
      {
        id: 'l1-17',
        type: 'swap',
        scene: 'snowman',
        prompt: 'In December, the weather is very [opposite of HOT].',
        clue: 'C _ _ _',
        answer: 'In December, the weather is very cold.',
        highlight: 'cold',
        hint: '4 letters, starts with C. Opposite of hot.',
        literal: 'En diciembre, el clima está muy frío.'
      },
      {
        id: 'l1-18',
        type: 'swap',
        scene: 'tree',
        prompt: 'There is a bright golden [shape in the night sky] on top of the tree.',
        clue: 'S _ _ _',
        answer: 'There is a bright golden star on top of the tree.',
        highlight: 'star',
        hint: '4 letters, starts with S. It shines at the top of the tree.',
        literal: 'Hay una estrella dorada brillante arriba del árbol.'
      },
      {
        id: 'l1-19',
        type: 'swap',
        scene: 'gifts',
        prompt: 'My best friend has got a red [present / box with a ribbon] for me.',
        clue: 'G _ _ _',
        answer: 'My best friend has got a red gift for me.',
        highlight: 'gift',
        hint: '4 letters, starts with G. Another word for present.',
        literal: 'Mi mejor amigo tiene un regalo rojo para mí.'
      },
      {
        id: 'l1-20',
        type: 'swap',
        scene: 'clock',
        prompt: 'New Year starts at twelve o’clock at [opposite of DAY].',
        clue: 'N _ _ _ _',
        answer: 'New Year starts at twelve o’clock at night.',
        highlight: 'night',
        hint: '5 letters, starts with N. Opposite of day.',
        literal: 'El Año Nuevo empieza a las doce de la noche.'
      },
      {
        id: 'l1-21',
        type: 'swap',
        scene: 'snowglobe',
        prompt: 'White [frozen flakes falling from the sky] covers the street.',
        clue: 'S _ _ _',
        answer: 'White snow covers the street.',
        highlight: 'snow',
        hint: '4 letters, starts with S. Cold and white in winter.',
        literal: 'La nieve blanca cubre la calle.'
      },
      {
        id: 'l1-22',
        type: 'swap',
        scene: 'family',
        prompt: 'My [mom and dad] are cooking Christmas dinner.',
        clue: 'P _ _ _ _ _ _',
        answer: 'My parents are cooking Christmas dinner.',
        highlight: 'parents',
        hint: '7 letters, starts with P. One word for mom and dad.',
        literal: 'Mis papás están cocinando la cena de Navidad.'
      },

      // --- UNSCRAMBLE & SHOUT (6) ---
      {
        id: 'l1-23',
        type: 'scramble',
        scene: 'santa',
        tokens: ['got', 'Santa', 'a', 'has', 'red', 'coat'],
        answer: 'Santa has got a red coat.',
        highlight: 'Santa has got a red coat.',
        hint: 'Start with "Santa has got..."',
        literal: 'Santa tiene un abrigo rojo.'
      },
      {
        id: 'l1-24',
        type: 'scramble',
        scene: 'family',
        tokens: ['eyes', 'brown', 'got', 'My', 'has', 'sister'],
        answer: 'My sister has got brown eyes.',
        highlight: 'My sister has got brown eyes.',
        hint: 'Start with "My sister has got..."',
        literal: 'Mi hermana tiene ojos cafés.'
      },
      {
        id: 'l1-25',
        type: 'scramble',
        scene: 'tree',
        tokens: ['very', 'The', 'is', 'Christmas', 'bright', 'tree'],
        answer: 'The Christmas tree is very bright.',
        highlight: 'The Christmas tree is very bright.',
        hint: 'Start with "The Christmas tree is..."',
        literal: 'El árbol de Navidad es muy brillante.'
      },
      {
        id: 'l1-26',
        type: 'scramble',
        scene: 'gifts',
        tokens: ['got', 'We', 'gifts', 'many', 'have', 'today'],
        answer: 'We have got many gifts today.',
        highlight: 'We have got many gifts today.',
        hint: 'Start with "We have got..."',
        literal: 'Nosotros tenemos muchos regalos hoy.'
      },
      {
        id: 'l1-27',
        type: 'scramble',
        scene: 'cocoa',
        tokens: ['hot', 'chocolate', 'My', 'is', 'sweet'],
        answer: 'My hot chocolate is sweet.',
        highlight: 'My hot chocolate is sweet.',
        hint: 'Start with "My hot chocolate..."',
        literal: 'Mi chocolate caliente está dulce.'
      },
      {
        id: 'l1-28',
        type: 'scramble',
        scene: 'fireplace',
        tokens: ['are', 'The', 'red', 'socks', 'warm'],
        answer: 'The red socks are warm.',
        highlight: 'The red socks are warm.',
        hint: 'Start with "The red socks..."',
        literal: 'Los calcetines rojos están calientitos.'
      }
    ]
  },

  2: {
    id: 2,
    cefr: 'A2',
    name: 'Level 2',
    grade: '2nd Grade · A2',
    shortLabel: '2nd · A2',
    focus: 'past continuous · when · vivid synonyms',
    accent: '#2b7da8',
    hasLiteralBridge: false,
    items: [
      // --- VISUAL FILL-IN: PAST CONTINUOUS + PAST SIMPLE (10) ---
      {
        id: 'l2-01',
        type: 'fill',
        scene: 'tree',
        prompt: 'We ___ the Christmas tree when the star fell off.',
        choices: ['were decorating', 'was decorating', 'decorated'],
        answer: 'We were decorating the Christmas tree when the star fell off.',
        highlight: 'were decorating',
        hint: 'Action in progress with "we" -> "were + -ing".'
      },
      {
        id: 'l2-02',
        type: 'fill',
        scene: 'cocoa',
        prompt: 'I was drinking hot chocolate when my phone ___.',
        choices: ['rang', 'was ringing', 'ringed'],
        answer: 'I was drinking hot chocolate when my phone rang.',
        highlight: 'rang',
        hint: 'Short interruption after "when" -> irregular past simple of "ring".'
      },
      {
        id: 'l2-03',
        type: 'fill',
        scene: 'skaters',
        prompt: 'She ___ on the ice when her hat flew away.',
        choices: ['was skating', 'were skating', 'skates'],
        answer: 'She was skating on the ice when her hat flew away.',
        highlight: 'was skating',
        hint: 'One person (she) in progress -> "was + -ing".'
      },
      {
        id: 'l2-04',
        type: 'fill',
        scene: 'gingerbread',
        prompt: 'Dad was baking cookies when the lights ___ out.',
        choices: ['went', 'were going', 'goed'],
        answer: 'Dad was baking cookies when the lights went out.',
        highlight: 'went',
        hint: 'Sudden interruption after "when" -> past simple of "go".'
      },
      {
        id: 'l2-05',
        type: 'fill',
        scene: 'gifts',
        prompt: 'They ___ presents when the cat jumped into the box.',
        choices: ['were wrapping', 'was wrapping', 'wrap'],
        answer: 'They were wrapping presents when the cat jumped into the box.',
        highlight: 'were wrapping',
        hint: 'Plural subject (they) + ongoing action -> "were wrapping".'
      },
      {
        id: 'l2-06',
        type: 'fill',
        scene: 'snowman',
        prompt: 'It ___ heavily when we walked out of school.',
        choices: ['was snowing', 'were snowing', 'snowed'],
        answer: 'It was snowing heavily when we walked out of school.',
        highlight: 'was snowing',
        hint: 'Background weather in progress -> "It was snowing".'
      },
      {
        id: 'l2-07',
        type: 'fill',
        scene: 'fireworks',
        prompt: 'Everyone was counting down when the fireworks ___.',
        choices: ['started', 'were starting', 'start'],
        answer: 'Everyone was counting down when the fireworks started.',
        highlight: 'started',
        hint: 'Sudden event after "when" -> past simple "started".'
      },
      {
        id: 'l2-08',
        type: 'fill',
        scene: 'reindeer',
        prompt: 'Santa ___ his sleigh when Rudolph sneezed.',
        choices: ['was flying', 'were flying', 'flew'],
        answer: 'Santa was flying his sleigh when Rudolph sneezed.',
        highlight: 'was flying',
        hint: 'Ongoing action with "he" (Santa) -> "was flying".'
      },
      {
        id: 'l2-09',
        type: 'fill',
        scene: 'family',
        prompt: 'My friends were singing carols when a neighbor ___ the door.',
        choices: ['opened', 'was opening', 'opens'],
        answer: 'My friends were singing carols when a neighbor opened the door.',
        highlight: 'opened',
        hint: 'Short action after "when" -> past simple "opened".'
      },
      {
        id: 'l2-10',
        type: 'fill',
        scene: 'fireplace',
        prompt: 'While I ___ a holiday drawing, my pencil broke.',
        choices: ['was making', 'were making', 'made'],
        answer: 'While I was making a holiday drawing, my pencil broke.',
        highlight: 'was making',
        hint: '"While" introduces the longer action in progress -> "was making".'
      },

      // --- FIX THE GRINCH'S MISTAKE (6) ---
      {
        id: 'l2-11',
        type: 'fix',
        scene: 'fireworks',
        prompt: 'Yesterday we was watching fireworks at midnight.',
        wrongWord: 'was watching',
        answer: 'Yesterday we were watching fireworks at midnight.',
        highlight: 'were watching',
        hint: 'With "we", use "were", not "was".'
      },
      {
        id: 'l2-12',
        type: 'fix',
        scene: 'gifts',
        prompt: 'She was open her gift when the dog barked.',
        wrongWord: 'was open',
        answer: 'She was opening her gift when the dog barked.',
        highlight: 'was opening',
        hint: 'Past continuous always needs "-ing" after was/were.'
      },
      {
        id: 'l2-13',
        type: 'fix',
        scene: 'skaters',
        prompt: 'I was walking home when I falled in the snow.',
        wrongWord: 'falled',
        answer: 'I was walking home when I fell in the snow.',
        highlight: 'fell',
        hint: '"Fall" is irregular! Past simple is "fell".'
      },
      {
        id: 'l2-14',
        type: 'fix',
        scene: 'cocoa',
        prompt: 'They were drink hot cocoa when the bell rang.',
        wrongWord: 'were drink',
        answer: 'They were drinking hot cocoa when the bell rang.',
        highlight: 'were drinking',
        hint: 'Use "were + verb-ing" -> "were drinking".'
      },
      {
        id: 'l2-15',
        type: 'fix',
        scene: 'cabin',
        prompt: 'He were painting a winter poster when paint spilled.',
        wrongWord: 'were painting',
        answer: 'He was painting a winter poster when paint spilled.',
        highlight: 'was painting',
        hint: 'With "he", use "was", not "were".'
      },
      {
        id: 'l2-16',
        type: 'fix',
        scene: 'bells',
        prompt: 'We was listening to music when the song stopped.',
        wrongWord: 'was listening',
        answer: 'We were listening to music when the song stopped.',
        highlight: 'were listening',
        hint: 'Plural "we" takes "were listening".'
      },

      // --- SYNONYM BLAST (6) — curriculum adjectives! ---
      {
        id: 'l2-17',
        type: 'swap',
        scene: 'tree',
        prompt: 'The Christmas tree in the plaza is [VERY BIG]!',
        clue: 'E _ _ _ _ _ _ _',
        answer: 'The Christmas tree in the plaza is enormous!',
        highlight: 'enormous',
        hint: '8 letters, starts with E. Synonym of huge / very big.'
      },
      {
        id: 'l2-18',
        type: 'swap',
        scene: 'fireworks',
        prompt: 'The New Year light show was [INCREDIBLE]!',
        clue: 'B _ _ _ _ _ _ _ _',
        answer: 'The New Year light show was brilliant!',
        highlight: 'brilliant',
        hint: '9 letters, starts with B. Synonym of incredible.'
      },
      {
        id: 'l2-19',
        type: 'swap',
        scene: 'snowman',
        prompt: 'The ice storm was [TERRIBLE] last December.',
        clue: 'A _ _ _ _',
        answer: 'The ice storm was awful last December.',
        highlight: 'awful',
        hint: '5 letters, starts with A. Synonym of terrible.'
      },
      {
        id: 'l2-20',
        type: 'swap',
        scene: 'snowglobe',
        prompt: 'My cousin painted an [STRANGE] blue snowman.',
        clue: 'U _ _ _ _ _ _',
        answer: 'My cousin painted an unusual blue snowman.',
        highlight: 'unusual',
        hint: '7 letters, starts with U. Synonym of strange.'
      },
      {
        id: 'l2-21',
        type: 'swap',
        scene: 'gifts',
        prompt: 'The wrapping paper is so [COLORFUL] and shiny.',
        clue: 'B _ _ _ _ _',
        answer: 'The wrapping paper is so bright and shiny.',
        highlight: 'bright',
        hint: '6 letters, starts with B. Synonym of colorful / vivid.'
      },
      {
        id: 'l2-22',
        type: 'swap',
        scene: 'gingerbread',
        prompt: 'That giant gingerbread house is [ENORMOUS]!',
        clue: 'H _ _ _',
        answer: 'That giant gingerbread house is huge!',
        highlight: 'huge',
        hint: '4 letters, starts with H. Synonym of enormous.'
      },

      // --- UNSCRAMBLE & SHOUT (6) ---
      {
        id: 'l2-23',
        type: 'scramble',
        scene: 'cabin',
        tokens: ['when', 'It', 'arrived', 'snowing', 'was', 'we'],
        answer: 'It was snowing when we arrived.',
        highlight: 'It was snowing when we arrived.',
        hint: 'Start with "It was snowing..."'
      },
      {
        id: 'l2-24',
        type: 'scramble',
        scene: 'fireplace',
        tokens: ['when', 'sleeping', 'Santa', 'I', 'arrived', 'was'],
        answer: 'I was sleeping when Santa arrived.',
        highlight: 'I was sleeping when Santa arrived.',
        hint: 'Start with "I was sleeping..."'
      },
      {
        id: 'l2-25',
        type: 'scramble',
        scene: 'gifts',
        tokens: ['opened', 'we', 'was', 'laughing', 'She', 'when', 'it'],
        answer: 'She was laughing when we opened it.',
        highlight: 'She was laughing when we opened it.',
        hint: 'Start with "She was laughing..."'
      },
      {
        id: 'l2-26',
        type: 'scramble',
        scene: 'clock',
        tokens: ['midnight', 'at', 'rang', 'bells', 'The'],
        answer: 'The bells rang at midnight.',
        highlight: 'The bells rang at midnight.',
        hint: 'Start with "The bells rang..."'
      },
      {
        id: 'l2-27',
        type: 'scramble',
        scene: 'skaters',
        tokens: ['were', 'skating', 'They', 'music', 'stopped', 'when', 'the'],
        answer: 'They were skating when the music stopped.',
        highlight: 'They were skating when the music stopped.',
        hint: 'Start with "They were skating..."'
      },
      {
        id: 'l2-28',
        type: 'scramble',
        scene: 'tree',
        tokens: ['bright', 'looks', 'enormous', 'The', 'tree'],
        answer: 'The enormous tree looks bright.',
        highlight: 'The enormous tree looks bright.',
        hint: 'Start with "The enormous tree..."'
      }
    ]
  },

  3: {
    id: 3,
    cefr: 'B1',
    name: 'Level 3',
    grade: '3rd Grade · B1',
    shortLabel: '3rd · B1',
    focus: 'going to · will · travel & past participles',
    accent: '#c92a2a',
    hasLiteralBridge: false,
    items: [
      // --- VISUAL FILL-IN: FUTURE & PRESENT PERFECT (10) ---
      {
        id: 'l3-01',
        type: 'fill',
        scene: 'travel',
        prompt: 'Next week, my family ___ to visit the mountains.',
        choices: ['is going', 'will going', 'are go'],
        answer: 'Next week, my family is going to visit the mountains.',
        highlight: 'is going',
        hint: 'Decided plan with "my family" (singular) -> "is going to".'
      },
      {
        id: 'l3-02',
        type: 'fill',
        scene: 'fireworks',
        prompt: 'I think the midnight fireworks ___ look amazing tonight.',
        choices: ['will', 'are going', 'going to'],
        answer: 'I think the midnight fireworks will look amazing tonight.',
        highlight: 'will',
        hint: 'Prediction after "I think..." + base verb -> "will".'
      },
      {
        id: 'l3-03',
        type: 'fill',
        scene: 'grapes',
        prompt: 'We have already ___ all twelve New Year grapes!',
        choices: ['eaten', 'ate', 'eat'],
        answer: 'We have already eaten all twelve New Year grapes!',
        highlight: 'eaten',
        hint: 'Present Perfect needs the past participle of "eat" -> "eaten".'
      },
      {
        id: 'l3-04',
        type: 'fill',
        scene: 'gifts',
        prompt: 'She has ___ a secret wish list for next year.',
        choices: ['written', 'wrote', 'writing'],
        answer: 'She has written a secret wish list for next year.',
        highlight: 'written',
        hint: 'Past participle of "write" -> "written".'
      },
      {
        id: 'l3-05',
        type: 'fill',
        scene: 'travel',
        prompt: 'Have you ever ___ on an airplane in December?',
        choices: ['flown', 'flew', 'flied'],
        answer: 'Have you ever flown on an airplane in December?',
        highlight: 'flown',
        hint: 'Past participle of "fly" -> "flown".'
      },
      {
        id: 'l3-06',
        type: 'fill',
        scene: 'mountains',
        prompt: 'Look at those dark clouds! It ___ snow very soon.',
        choices: ['is going to', 'will to', 'going to'],
        answer: 'Look at those dark clouds! It is going to snow very soon.',
        highlight: 'is going to',
        hint: 'Prediction with visible evidence right now -> "is going to".'
      },
      {
        id: 'l3-07',
        type: 'fill',
        scene: 'tree',
        prompt: 'Oh no! The cat has ___ the glass star!',
        choices: ['broken', 'broke', 'breaked'],
        answer: 'Oh no! The cat has broken the glass star!',
        highlight: 'broken',
        hint: 'Past participle of "break" -> "broken".'
      },
      {
        id: 'l3-08',
        type: 'fill',
        scene: 'bells',
        prompt: 'Our class has ___ three holiday songs this week.',
        choices: ['sung', 'sang', 'singed'],
        answer: 'Our class has sung three holiday songs this week.',
        highlight: 'sung',
        hint: 'Past participle of "sing" (sing / sang / ...) -> "sung".'
      },
      {
        id: 'l3-09',
        type: 'fill',
        scene: 'clock',
        prompt: 'I promise I ___ speak more English next semester!',
        choices: ['will', 'am going', 'have'],
        answer: 'I promise I will speak more English next semester!',
        highlight: 'will',
        hint: 'Promises ("I promise...") use "will".'
      },
      {
        id: 'l3-10',
        type: 'fill',
        scene: 'cabin',
        prompt: 'They have already ___ their favorite winter destination.',
        choices: ['chosen', 'chose', 'choosed'],
        answer: 'They have already chosen their favorite winter destination.',
        highlight: 'chosen',
        hint: 'Past participle of "choose" -> "chosen".'
      },

      // --- FIX THE GRINCH'S MISTAKE (6) ---
      {
        id: 'l3-11',
        type: 'fix',
        scene: 'travel',
        prompt: 'Next Friday we going to travel to the mountains.',
        wrongWord: 'going to',
        answer: 'Next Friday we are going to travel to the mountains.',
        highlight: 'are going to',
        hint: 'Don’t forget "be" before "going to" -> "we are going to".'
      },
      {
        id: 'l3-12',
        type: 'fix',
        scene: 'fireworks',
        prompt: 'I think next year will to be our best year ever.',
        wrongWord: 'will to be',
        answer: 'I think next year will be our best year ever.',
        highlight: 'will be',
        hint: 'Never put "to" after "will" -> "will be".'
      },
      {
        id: 'l3-13',
        type: 'fix',
        scene: 'mountains',
        prompt: 'Have you ever saw real snow in winter?',
        wrongWord: 'saw',
        answer: 'Have you ever seen real snow in winter?',
        highlight: 'seen',
        hint: 'After "Have you ever", use the past participle -> "seen".'
      },
      {
        id: 'l3-14',
        type: 'fix',
        scene: 'gifts',
        prompt: 'She has gave a thoughtful present to every friend.',
        wrongWord: 'gave',
        answer: 'She has given a thoughtful present to every friend.',
        highlight: 'given',
        hint: 'Past participle of "give" is "given".'
      },
      {
        id: 'l3-15',
        type: 'fix',
        scene: 'travel',
        prompt: 'My cousin has took fifty photos of the city lights.',
        wrongWord: 'took',
        answer: 'My cousin has taken fifty photos of the city lights.',
        highlight: 'taken',
        hint: 'Past participle of "take" is "taken".'
      },
      {
        id: 'l3-16',
        type: 'fix',
        scene: 'clock',
        prompt: 'Are you go to stay awake until midnight?',
        wrongWord: 'go to',
        answer: 'Are you going to stay awake until midnight?',
        highlight: 'going to',
        hint: 'Future plans use "going to", not "go to".'
      },

      // --- TRAVEL & YEAR-END VOCAB BLAST (6) ---
      {
        id: 'l3-17',
        type: 'swap',
        scene: 'travel',
        prompt: 'Pack your warm clothes inside your [travel bag for a flight].',
        clue: 'S _ _ _ _ _ _ _',
        answer: 'Pack your warm clothes inside your suitcase.',
        highlight: 'suitcase',
        hint: '8 letters, starts with S. You pack clothes in it for a trip.'
      },
      {
        id: 'l3-18',
        type: 'swap',
        scene: 'mountains',
        prompt: 'Switzerland is a famous winter [place tourists travel to].',
        clue: 'D _ _ _ _ _ _ _ _ _ _',
        answer: 'Switzerland is a famous winter destination.',
        highlight: 'destination',
        hint: '11 letters, starts with D. A place you travel to.'
      },
      {
        id: 'l3-19',
        type: 'swap',
        scene: 'clock',
        prompt: 'Everyone cheers loudly when the clock strikes [12:00 AM].',
        clue: 'M _ _ _ _ _ _ _',
        answer: 'Everyone cheers loudly when the clock strikes midnight.',
        highlight: 'midnight',
        hint: '8 letters, starts with M. Twelve o’clock at night.'
      },
      {
        id: 'l3-20',
        type: 'swap',
        scene: 'travel',
        prompt: 'Don’t forget your [official document for international travel] at the airport!',
        clue: 'P _ _ _ _ _ _ _',
        answer: 'Don’t forget your passport at the airport!',
        highlight: 'passport',
        hint: '8 letters, starts with P. Needed to travel to another country.'
      },
      {
        id: 'l3-21',
        type: 'swap',
        scene: 'grapes',
        prompt: 'My New Year [promise or goal for next year] is to read ten books.',
        clue: 'R _ _ _ _ _ _ _ _ _',
        answer: 'My New Year resolution is to read ten books.',
        highlight: 'resolution',
        hint: '10 letters, starts with R. A goal you make on January 1st.'
      },
      {
        id: 'l3-22',
        type: 'swap',
        scene: 'cabin',
        prompt: 'Visit the historic [famous building or monument] in the old city.',
        clue: 'L _ _ _ _ _ _ _',
        answer: 'Visit the historic landmark in the old city.',
        highlight: 'landmark',
        hint: '8 letters, starts with L. A famous tourist sight.'
      },

      // --- UNSCRAMBLE & SHOUT (6) ---
      {
        id: 'l3-23',
        type: 'scramble',
        scene: 'fireworks',
        tokens: ['going', 'We', 'to', 'fireworks', 'are', 'watch'],
        answer: 'We are going to watch fireworks.',
        highlight: 'We are going to watch fireworks.',
        hint: 'Start with "We are going to..."'
      },
      {
        id: 'l3-24',
        type: 'scramble',
        scene: 'travel',
        tokens: ['will', 'You', 'mountains', 'amazing', 'see'],
        answer: 'You will see amazing mountains.',
        highlight: 'You will see amazing mountains.',
        hint: 'Start with "You will see..."'
      },
      {
        id: 'l3-25',
        type: 'scramble',
        scene: 'grapes',
        tokens: ['have', 'already', 'eaten', 'They', 'dinner'],
        answer: 'They have already eaten dinner.',
        highlight: 'They have already eaten dinner.',
        hint: 'Start with "They have already..."'
      },
      {
        id: 'l3-26',
        type: 'scramble',
        scene: 'gifts',
        tokens: ['never', 'has', 'forgotten', 'She', 'a', 'gift'],
        answer: 'She has never forgotten a gift.',
        highlight: 'She has never forgotten a gift.',
        hint: 'Start with "She has never..."'
      },
      {
        id: 'l3-27',
        type: 'scramble',
        scene: 'cabin',
        tokens: ['are', 'going', 'stay', 'We', 'to', 'in', 'a', 'cabin'],
        answer: 'We are going to stay in a cabin.',
        highlight: 'We are going to stay in a cabin.',
        hint: 'Start with "We are going to..."'
      },
      {
        id: 'l3-28',
        type: 'scramble',
        scene: 'clock',
        tokens: ['will', 'Next', 'be', 'year', 'incredible'],
        answer: 'Next year will be incredible.',
        highlight: 'Next year will be incredible.',
        hint: 'Start with "Next year will..."'
      }
    ]
  }
};

export const TYPE_META = {
  fill: {
    badge: 'COMPLETE & SPEAK',
    instruction: 'Say the COMPLETE sentence out loud in English!'
  },
  fix: {
    badge: 'FIX THE GRINCH',
    instruction: 'Spot the mistake and say the CORRECTED sentence out loud!'
  },
  swap: {
    badge: 'WORD BLAST',
    instruction: 'Find the exact word and read the FULL sentence out loud!'
  },
  scramble: {
    badge: 'UNSCRAMBLE & SHOUT',
    instruction: 'Put the words in order and say the sentence out loud!'
  }
};
