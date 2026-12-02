import { read } from '../../../gallery/shared/storage.js';
import { validatePack } from '../../../gallery/shared/content.js';
import { DEFAULT_BANKS, LEVEL_NAMES, parseNames, splitByDifficulty, uniqueBanks } from '../data/words';
import { useState, useRef, useEffect } from 'react';

export default function Setup({ onSetupComplete }) {
  const [step, setStep] = useState('paste');
  const [count, setCount] = useState('');
  const [names, setNames] = useState([]);
  const [namesText, setNamesText] = useState('');
  const [bankTexts, setBankTexts] = useState(() => {
    let banks = DEFAULT_BANKS;
    try {
      const pack = read('pack:spelling-bee', null);
      if (pack) banks = splitByDifficulty(validatePack(pack, 'words').items.map((item) => item.word));
    } catch { /* An invalid saved pack falls back to the built-in banks. */ }
    return banks.map((bank) => bank.join('\n'));
  });
  const inputRefs = useRef([]);

  const handleCountSubmit = (e) => {
    e.preventDefault();
    const n = parseInt(count, 10);
    if (n >= 1 && n <= 30) {
      setNames(Array.from({ length: n }, (_, index) => `Player ${index + 1}`));
      setStep('names');
    }
  };

  useEffect(() => {
    if (step === 'names') inputRefs.current[0]?.focus();
  }, [step]);

  const handleNameChange = (i, val) => {
    setNames((prev) => { const n = [...prev]; n[i] = val; return n; });
  };

  const handleNameKey = (e, i) => {
    if (e.key === 'Enter' && i < names.length - 1) inputRefs.current[i + 1]?.focus();
  };

  const duplicateNames = new Set(names.map(name => name.trim().toLowerCase())).size < names.length;
  const allFilled = !duplicateNames && names.length > 0 && names.every((n) => n.trim());

  const banks = uniqueBanks(bankTexts.map((text) => text.split('\n')));
  const wordTotal = banks.flat().length;

  const handleStart = () => {
    if (allFilled && wordTotal > 0) {
      onSetupComplete({ students: names.map((n) => n.trim()), banks });
    }
  };

  const pasted = parseNames(namesText);
  const pastedDuplicate = new Set(pasted.map((n) => n.toLowerCase())).size < pasted.length;
  const pastedReady = pasted.length > 0 && pasted.length <= 30 && !pastedDuplicate;

  // ── Step 1: paste all names ──
  if (step === 'paste') return (
    <div className="setup-screen">
      <div className="setup-card names-card">
        <div className="setup-bee">🐝</div>
        <h1 className="setup-title">Spelling Bee</h1>
        <p className="setup-sub">Type or paste your students, one name per line.</p>
        <textarea
          className="word-list-textarea"
          aria-label="Student names, one per line"
          value={namesText}
          onChange={(e) => setNamesText(e.target.value)}
          placeholder={'Ana\nLuis\nSofía'}
          autoFocus
        />
        <p className="word-count-hint">{pasted.length} student{pasted.length !== 1 ? 's' : ''}</p>
        {pastedDuplicate && <p role="alert">Choose a different nickname for each player.</p>}
        {pasted.length > 30 && <p role="alert">The limit is 30 students.</p>}
        <div className="setup-actions">
          <button className="back-btn" onClick={() => setStep('count')}>One by one</button>
          <button
            className="setup-btn"
            disabled={!pastedReady}
            onClick={() => { setNames(pasted); setStep('words'); }}
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );

  // ── Alternative: count, then one box per name ──
  if (step === 'count') return (
    <div className="setup-screen">
      <div className="setup-card">
        <div className="setup-bee">🐝</div>
        <h1 className="setup-title">Spelling Bee</h1>
        <p className="setup-sub">How many students are playing today?</p>
        <button className="back-btn paste-link" onClick={() => setStep('paste')}>← Paste a list</button>
        <form onSubmit={handleCountSubmit} className="setup-form">
          <input
            className="setup-number-input"
            type="number" min="1" max="30"
            value={count}
            onChange={(e) => setCount(e.target.value)}
            placeholder="e.g. 6"
            autoFocus
          />
          <button className="setup-btn" type="submit" disabled={!count || parseInt(count, 10) < 1}>
            Next →
          </button>
        </form>
      </div>
    </div>
  );

  // ── Step 2: Names ──
  if (step === 'names') return (
    <div className="setup-screen">
      <div className="setup-card names-card">
        <div className="setup-bee">🐝</div>
        <h1 className="setup-title">Student Names</h1>
        <p className="setup-sub">{names.length} student{names.length !== 1 ? 's' : ''}</p>
        {duplicateNames && <p role="alert">Choose a different nickname for each player.</p>}
        <div className="names-grid">
          {names.map((name, i) => (
            <div key={i} className="name-row">
              <span className="name-num">{i + 1}</span>
              <input
                ref={(el) => (inputRefs.current[i] = el)}
                className="name-input"
                type="text"
                value={name}
                onChange={(e) => handleNameChange(i, e.target.value)}
                onKeyDown={(e) => handleNameKey(e, i)}
                placeholder={`Student ${i + 1}`}
              />
            </div>
          ))}
        </div>
        <div className="setup-actions">
          <button className="back-btn" onClick={() => setStep('count')}>← Back</button>
          <button
            className="setup-btn"
            onClick={() => allFilled && setStep('words')}
            disabled={!allFilled}
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );

  // ── Last step: word banks ──
  return (
    <div className="setup-screen">
      <div className="setup-card words-card">
        <div className="setup-bee">🐝</div>
        <h1 className="setup-title">Word Banks</h1>
        <p className="setup-sub">
          Each time everyone has had a turn, the game moves to the next, harder bank. One word per line.
        </p>
        <div className="bank-list">
          {bankTexts.map((text, i) => (
            <details key={i} open={i === 0}>
              <summary>Round {i + 1}{i === bankTexts.length - 1 ? '+' : ''} · {LEVEL_NAMES[i]} ({banks[i].length} words)</summary>
              <textarea
                className="word-list-textarea"
                aria-label={`${LEVEL_NAMES[i]} words`}
                value={text}
                onChange={(e) => setBankTexts((prev) => prev.map((t, k) => (k === i ? e.target.value : t)))}
              />
            </details>
          ))}
        </div>
        <p className="word-count-hint">{wordTotal} different words — none repeats during a game</p>
        <div className="setup-actions">
          <button
            className="back-btn"
            onClick={() => {
              setNamesText(names.join('\n'));
              setStep('paste');
            }}
          >
            ← Back
          </button>
          <button className="setup-btn start-btn" onClick={handleStart} disabled={!wordTotal}>
            Start Game 🚀
          </button>
        </div>
      </div>
    </div>
  );
}
