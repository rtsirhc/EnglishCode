import { useState, useEffect, useRef, useCallback } from 'react';
import { drawWord, levelForRound, uniqueBanks, uniqueWords } from '../data/words';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const INITIAL_STATE = {
  students: [],
  eliminated: [],
  banks: [],          // word lists, easiest first
  round: 1,           // laps around the class; each lap moves up one bank
  usedWords: [],      // words already given in this game
  spinQueue: [],
  currentStudent: null,
  liveText: '',
  currentWord: null,
  phase: 'setup',     // 'setup' | 'playing' | 'result' | 'champion'
  lastResult: null,
  podium: [],
};

/**
 * All game logic, previously on the Socket.IO server.
 * The teacher tab is the single source of truth.
 *
 * @param {Function} broadcastState  – called on every state change
 * @param {Function} broadcastSpin   – called when the wheel should spin
 */
export const useGameState = (broadcastState, broadcastSpin) => {
  const [state, setState] = useState(INITIAL_STATE);
  const stateRef = useRef(state);

  // Keep ref in sync + broadcast on every change
  useEffect(() => {
    stateRef.current = state;
    if (broadcastState) broadcastState(state);
  }, [state, broadcastState]);

  /* ── Actions ─────────────────────────────────────────── */

  const setupComplete = useCallback(({ students, banks }) => {
    setState({
      ...INITIAL_STATE,
      students,
      banks: uniqueBanks(banks),
      spinQueue: shuffle([...students]),
      phase: 'playing',
    });
  }, []);

  const spinWheel = useCallback(() => {
    setState((prev) => {
      if (prev.students.length === 0) return prev;
      let queue = prev.spinQueue.filter((s) => prev.students.includes(s));
      let round = prev.round;
      if (queue.length === 0) {
        queue = shuffle([...prev.students]);
        // Everyone has had a turn: the next lap is harder
        if (prev.spinNumber) round += 1;
      }

      const targetStudent = queue.shift();
      const targetIndex = prev.students.indexOf(targetStudent);

      // Fire the spin animation event
      if (broadcastSpin) broadcastSpin(targetIndex);

      return {
        ...prev,
        spinQueue: queue,
        round,
        currentStudent: targetStudent,
        currentWord: null,
        liveText: '',
        // Return targetIndex so TeacherPanel / App can use it
        _lastSpinTarget: targetIndex,
        spinNumber: (prev.spinNumber || 0) + 1,
      };
    });
  }, [broadcastSpin]);

  const giveWord = (prev, word) => ({
    ...prev,
    currentWord: word,
    usedWords: prev.usedWords.includes(word) ? prev.usedWords : [...prev.usedWords, word],
    liveText: '',
  });

  const revealWord = useCallback(() => {
    setState((prev) => {
      if (prev.currentWord) return prev;
      const word = drawWord(prev.banks, prev.usedWords, levelForRound(prev.round, prev.banks));
      return word ? giveWord(prev, word) : prev;
    });
  }, []);

  // The skipped word stays used, so it does not come back later
  const changeWord = useCallback(() => {
    setState((prev) => {
      if (prev.phase !== 'playing' || !prev.currentWord) return prev;
      const word = drawWord(prev.banks, prev.usedWords, levelForRound(prev.round, prev.banks));
      return word ? giveWord(prev, word) : prev;
    });
  }, []);

  const chooseWord = useCallback((word) => {
    setState((prev) => (prev.phase === 'playing' && prev.currentStudent && !prev.usedWords.includes(word)
      ? giveWord(prev, word) : prev));
  }, []);

  // Deleting the word in play replaces it with another one
  const removeWord = useCallback((word) => {
    setState((prev) => {
      const next = {
        ...prev,
        banks: prev.banks.map((bank) => bank.filter((w) => w !== word)),
        usedWords: prev.usedWords.filter((w) => w !== word),
      };
      if (prev.phase !== 'playing' || prev.currentWord !== word) return next;
      const replacement = drawWord(next.banks, next.usedWords, levelForRound(next.round, next.banks));
      return replacement ? giveWord(next, replacement) : { ...next, currentWord: null, liveText: '' };
    });
  }, []);

  // Only on the teacher's request, once every word has been given
  const reuseWords = useCallback(() => {
    setState((prev) => ({ ...prev, usedWords: [] }));
  }, []);

  const liveUpdate = useCallback((text) => {
    setState((prev) => ({ ...prev, liveText: text }));
  }, []);

  const answerCheck = useCallback((answer) => {
    setState((prev) => {
      if (!prev.currentWord) return prev;
      const correct = answer.trim().toLowerCase() === prev.currentWord.trim().toLowerCase();

      let newStudents = prev.students;
      let newEliminated = prev.eliminated;
      let newSpinQueue = prev.spinQueue;

      const practiceRetry = !correct && prev.students.length === 1;
      if (!correct && !practiceRetry) {
        newEliminated = [...prev.eliminated, prev.currentStudent];
        newStudents = prev.students.filter((s) => s !== prev.currentStudent);
        newSpinQueue = prev.spinQueue.filter((s) => s !== prev.currentStudent);
      }

      return {
        ...prev,
        students: newStudents,
        eliminated: newEliminated,
        spinQueue: newSpinQueue,
        lastResult: {
          correct,
          practiceRetry,
          answer: answer.trim(),
          word: prev.currentWord,
          eliminatedName: !correct ? prev.currentStudent : null,
          remaining: newStudents.length,
        },
        liveText: '',
        phase: 'result',
      };
    });
  }, []);

  const gameNext = useCallback(() => {
    setState((prev) => {
      if (prev.lastResult?.practiceRetry) return { ...prev, phase: 'playing', lastResult: null };
      if (prev.students.length === 1) {
        // Build podium
        const champion = prev.students[0];
        const podium = [champion];
        for (let i = prev.eliminated.length - 1; i >= 0 && podium.length < 3; i--) {
          podium.push(prev.eliminated[i]);
        }
        return { ...prev, podium, phase: 'champion' };
      }
      return {
        ...prev,
        currentStudent: null,
        currentWord: null,
        liveText: '',
        lastResult: null,
        phase: 'playing',
      };
    });
  }, []);

  const vocabAdd = useCallback((word, level) => {
    setState((prev) => {
      const [value] = uniqueWords([word]);
      if (!value || prev.banks.flat().some((w) => w.toLowerCase() === value.toLowerCase())) return prev;
      return { ...prev, banks: prev.banks.map((bank, i) => (i === level ? [...bank, value] : bank)) };
    });
  }, []);

  const studentAdd = useCallback((name) => {
    const t = name.trim();
    if (!t) return;
    setState((prev) => {
      if ([...prev.students, ...prev.eliminated].some(name => name.toLowerCase() === t.toLowerCase())) return prev;
      return { ...prev, students: [...prev.students, t] };
    });
  }, []);

  const studentRemove = useCallback((name) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s !== name),
      spinQueue: prev.spinQueue.filter((s) => s !== name),
      currentStudent: prev.currentStudent === name ? null : prev.currentStudent,
    }));
  }, []);

  const gameReset = useCallback(() => {
    setState(INITIAL_STATE);
  }, []);

  return {
    state,
    actions: {
      setupComplete,
      spinWheel,
      revealWord,
      reuseWords,
      changeWord,
      chooseWord,
      removeWord,
      liveUpdate,
      answerCheck,
      gameNext,
      vocabAdd,
      studentAdd,
      studentRemove,
      gameReset,
    },
  };
};
