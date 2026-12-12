window.ShamrockData = (() => {
  const QUESTION_BANKS = {
    fifth: {
      label: "5th Grade",
      focus: "St. Patrick's Day + Adverbs of Frequency",
      regular: [
        { category: "Trivia", prompt: "What country is connected to St. Patrick's Day?", answer: "Ireland." },
        { category: "Trivia", prompt: "What color do many people wear on St. Patrick's Day?", answer: "Green." },
        { category: "Trivia", prompt: "What lucky plant has three leaves?", answer: "A shamrock." },
        { category: "Trivia", prompt: "What lucky plant can have four leaves?", answer: "A four-leaf clover." },
        { category: "Trivia", prompt: "Who is the small magical man in green stories?", answer: "A leprechaun." },
        { category: "Trivia", prompt: "What is at the end of the rainbow in the story?", answer: "A pot of gold / gold coins." },
        { category: "Trivia", prompt: "What month has St. Patrick's Day?", answer: "March." },
        { category: "Trivia", prompt: "What date is St. Patrick's Day?", answer: "March 17." },
        { category: "Trivia", prompt: "What do leprechauns like to hide?", answer: "Gold / gold coins." },
        { category: "Trivia", prompt: "What weather picture has many colors in the sky?", answer: "A rainbow." },
        { category: "Trivia", prompt: "What holiday uses shamrocks and rainbows?", answer: "St. Patrick's Day." },
        { category: "Trivia", prompt: "What word means good things happen by chance?", answer: "Luck." },
        { category: "Grammar", prompt: "Complete: I ____ brush my teeth before bed. (100%)", answer: "always" },
        { category: "Grammar", prompt: "Complete: She ____ plays soccer after school. (many times)", answer: "often" },
        { category: "Grammar", prompt: "Complete: We ____ eat pizza on Fridays. (a few times)", answer: "sometimes" },
        { category: "Grammar", prompt: "Complete: He ____ drinks coffee. (0%)", answer: "never" },
        { category: "Grammar", prompt: "Answer with a full sentence: How often do you study English?", answer: "Example: I always/often/sometimes/never study English." },
        { category: "Grammar", prompt: "Answer with a full sentence: How often do you clean your room?", answer: "Example: I always/often/sometimes/never clean my room." },
        { category: "Grammar", prompt: "Choose the best word: I ____ get up at 6:30 on school days.", answer: "always" },
        { category: "Grammar", prompt: "Make a sentence with 'sometimes' and 'play outside'.", answer: "Example: I sometimes play outside." },
        { category: "Grammar", prompt: "Make a sentence with 'never' and 'eat candy at school'.", answer: "Example: I never eat candy at school." },
        { category: "Grammar", prompt: "Fix the sentence: She always is happy on Fridays.", answer: "She is always happy on Fridays." },
        { category: "Grammar", prompt: "Complete: They are ____ late for class. (0%)", answer: "never" },
        { category: "Grammar", prompt: "Answer with a full sentence: How often do you help at home?", answer: "Example: I always/often/sometimes/never help at home." }
      ],
      speed: [
        { category: "Speed Run", prompt: "Write one sentence with ALWAYS.", answer: "Example: I always do my homework." },
        { category: "Speed Run", prompt: "Write the country of St. Patrick's Day.", answer: "Ireland." },
        { category: "Speed Run", prompt: "Write one question with 'How often...?'", answer: "Example: How often do you play soccer?" },
        { category: "Speed Run", prompt: "Write one sentence with NEVER.", answer: "Example: I never eat gum in class." },
        { category: "Speed Run", prompt: "Write the word: leprechaun.", answer: "leprechaun" },
        { category: "Speed Run", prompt: "Write one sentence with OFTEN.", answer: "Example: We often read in English." },
        { category: "Speed Run", prompt: "Write the date of St. Patrick's Day.", answer: "March 17." },
        { category: "Speed Run", prompt: "Write the answer: What is at the end of the rainbow?", answer: "A pot of gold / gold coins." },
        { category: "Speed Run", prompt: "Write one sentence with SOMETIMES.", answer: "Example: I sometimes ride my bike." },
        { category: "Speed Run", prompt: "Write one lucky St. Patrick's Day word.", answer: "Example: shamrock / rainbow / clover / gold." }
      ]
    },
    sixth: {
      label: "6th Grade",
      focus: "St. Patrick's Day + Countable / Uncountable Nouns",
      regular: [
        { category: "Trivia", prompt: "What country is connected to St. Patrick's Day?", answer: "Ireland." },
        { category: "Trivia", prompt: "What color do many people wear on St. Patrick's Day?", answer: "Green." },
        { category: "Trivia", prompt: "What magical character hides gold?", answer: "A leprechaun." },
        { category: "Trivia", prompt: "What is at the end of the rainbow in the story?", answer: "A pot of gold / gold coins." },
        { category: "Trivia", prompt: "What lucky plant can have four leaves?", answer: "A four-leaf clover." },
        { category: "Trivia", prompt: "What date is St. Patrick's Day?", answer: "March 17." },
        { category: "Trivia", prompt: "What month has St. Patrick's Day?", answer: "March." },
        { category: "Trivia", prompt: "What holiday uses shamrocks and rainbows?", answer: "St. Patrick's Day." },
        { category: "Trivia", prompt: "What do people hope to have on this holiday: good luck or bad luck?", answer: "Good luck." },
        { category: "Trivia", prompt: "What color is a shamrock?", answer: "Green." },
        { category: "Grammar", prompt: "Complete: There ___ some apples on the table.", answer: "are" },
        { category: "Grammar", prompt: "Complete: There ___ some milk in the glass.", answer: "is" },
        { category: "Grammar", prompt: "Complete: ___ there any pencils in your bag?", answer: "Are" },
        { category: "Grammar", prompt: "Complete: ___ there any juice in the fridge?", answer: "Is" },
        { category: "Grammar", prompt: "Complete: There aren't ___ cookies left.", answer: "any" },
        { category: "Grammar", prompt: "Complete: There isn't ___ rice in the bowl.", answer: "any" },
        { category: "Grammar", prompt: "Complete: There are ___ bananas in the basket.", answer: "some" },
        { category: "Grammar", prompt: "Complete: There is ___ water in the bottle.", answer: "some" },
        { category: "Grammar", prompt: "Choose the countable noun: chair or water?", answer: "chair" },
        { category: "Grammar", prompt: "Choose the uncountable noun: bread or orange?", answer: "bread" },
        { category: "Grammar", prompt: "Change to negative: There is some cheese.", answer: "There isn't any cheese." },
        { category: "Grammar", prompt: "Change to negative: There are some carrots.", answer: "There aren't any carrots." },
        { category: "Grammar", prompt: "Answer: Is there any sugar in the tea?", answer: "Example: Yes, there is some sugar. / No, there isn't any sugar." },
        { category: "Grammar", prompt: "Answer: Are there any books on the desk?", answer: "Example: Yes, there are some books. / No, there aren't any books." }
      ],
      speed: [
        { category: "Speed Run", prompt: "Write one sentence with There are some.", answer: "Example: There are some apples on the desk." },
        { category: "Speed Run", prompt: "Write one sentence with There isn't any.", answer: "Example: There isn't any juice in the glass." },
        { category: "Speed Run", prompt: "Write the correct question: ___ there any milk?", answer: "Is there any milk?" },
        { category: "Speed Run", prompt: "Write the correct question: ___ there any pencils?", answer: "Are there any pencils?" },
        { category: "Speed Run", prompt: "Write one countable noun.", answer: "Example: apple / chair / coin." },
        { category: "Speed Run", prompt: "Write one uncountable noun.", answer: "Example: milk / bread / rice." },
        { category: "Speed Run", prompt: "Change to negative: There is some juice.", answer: "There isn't any juice." },
        { category: "Speed Run", prompt: "Change to negative: There are some cookies.", answer: "There aren't any cookies." },
        { category: "Speed Run", prompt: "Write one sentence with There is some.", answer: "Example: There is some water in the bottle." },
        { category: "Speed Run", prompt: "Write a St. Patrick's Day noun and use 'some'.", answer: "Example: There are some gold coins in the pot." }
      ]
    }
  };

  const TRAP_PROMPTS = [
    "Hop like a leprechaun for 10 seconds.",
    "Tiptoe to the rainbow and back.",
    "Pretend to carry a heavy pot of gold.",
    "Dance a lucky jig for the class.",
    "Freeze like a statue with a shamrock.",
    "March in place and say: green, green, green!",
    "Make a rainbow with your arms.",
    "Balance an invisible gold coin on your head.",
    "Walk like a sneaky leprechaun.",
    "Spin once, then pose like a lucky hero."
  ];

  const TILE_LABELS = {
    regular: "Pot of Gold",
    trap: "Leprechaun Trap",
    speed: "Rainbow Bridge",
    clover: "Four-Leaf Clover"
  };

  const TILE_COUNTS = {
    regular: 20,
    trap: 6,
    speed: 5,
    clover: 5
  };

  const GAME_RULES = {
    regularCorrectPoints: 10,
    regularPenaltyPoints: 5,
    speedRunPoints: 20,
    cloverStealAmount: 5,
    regularTimerSeconds: 20,
    trapTimerSeconds: 10,
    trapRewardOptions: [10, 5, 0],
    minimumScore: 0
  };

  const AUDIO_ASSETS = {
    correct: "../assets/sounds/correct.mp3",
    wrong: "../assets/sounds/wrong.mp3",
    siren: "../assets/sounds/siren.mp3",
    tick: "../assets/sounds/tick.mp3"
  };

  const IMAGE_ASSETS = {
    hero: {
      src: "../assets/images/hero.png",
      alt: "Smiling leprechaun beside a pot of gold under a rainbow."
    },
    winner: {
      src: "../assets/images/winner.png",
      alt: "Celebrating leprechaun with a pot of gold and rainbow."
    },
    event: {
      regular: {
        src: "../assets/images/pot-of-gold.png",
        alt: "Glowing pot of gold with shamrocks."
      },
      trap: {
        src: "../assets/images/trap.png",
        alt: "Playful leprechaun doing a silly jump."
      },
      speed: {
        src: "../assets/images/rainbow-bridge.png",
        alt: "Rainbow bridge with fast-moving gold coins."
      },
      clover: {
        src: "../assets/images/clover.png",
        alt: "Glowing four-leaf clover with gold coins."
      }
    }
  };

  return {
    QUESTION_BANKS,
    TRAP_PROMPTS,
    TILE_LABELS,
    TILE_COUNTS,
    GAME_RULES,
    AUDIO_ASSETS,
    IMAGE_ASSETS
  };
})();
