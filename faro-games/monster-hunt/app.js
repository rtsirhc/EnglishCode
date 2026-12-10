import { read, write } from '../../gallery/shared/storage.js';
import { bindGameControls } from '../../gallery/shared/runtime.js';
import { emojiImage } from '../ingles-shared/emoji.js';
import { monsterSVG, MONSTERS } from '../ingles-shared/monsters.js';
import { TERRAIN, PLACES, AREAS, ROADS, PHRASES } from './map.js';
import { N, COLS, SIZES, CHANCE, newGame, classFire, teacherFire, nobodyStanding, footprints, monsterAt, cellName, studentCellName, valid } from './engine.js';

const ID = 'faro-monster-hunt';
const app = document.getElementById('app'), overlay = document.getElementById('overlay'), toastEl = document.getElementById('toast'), barMid = document.getElementById('barMid');
const saved = read('progress:' + ID, null) || {};
let opts = { monsters: [4, 5, 6].includes(saved.opts?.monsters) ? saved.opts.monsters : 4, classShots: [2, 3].includes(saved.opts?.classShots) ? saved.opts.classShots : 2, labels: saved.opts?.labels !== false, coords: saved.opts?.coords === true, sound: saved.opts?.sound !== false };
let game = valid(saved.game) ? saved.game : null;
// Undo history is saved too, so after a reload the teacher can still undo a wrong click.
let history = Array.isArray(saved.history) && game ? saved.history.filter(valid).slice(-40) : [];
let sel = null, phrase = 0, last = null, screen = 'setup';
const save = () => { history = history.slice(-40); write('progress:' + ID, { opts, game, history }); };
const inProgress = () => !!(game && !game.over);
const look = id => MONSTERS.find(m => m.id === id) || MONSTERS[0];

/* ---------- Sound ---------- */
let ac;
function tone(freqs, { dur = .14, type = 'triangle', gap = .1, vol = .12 } = {}) {
  if (!opts.sound) return;
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    freqs.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * gap; o.type = type; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .02); });
  } catch { /* optional */ }
}
function splash() {
  if (!opts.sound) return;
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); const len = ac.sampleRate * .35, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = .25; s.buffer = buf; s.connect(f).connect(g).connect(ac.destination); s.start();
  } catch { /* optional */ }
}
const sfx = { select: () => tone([660], { dur: .06, vol: .06 }), miss: splash, found: () => tone([523, 659, 784, 1046, 1318], { gap: .08 }), tick: () => tone([300 + Math.random() * 400], { dur: .05, type: 'square', vol: .04 }), slam: () => tone([196, 147, 98], { dur: .35, type: 'sawtooth', gap: .12, vol: .1 }), win: () => tone([523, 659, 784, 1046, 784, 1046, 1318], { gap: .12, dur: .25 }) };

/* ---------- Small helpers ---------- */
function toast(text, cls = '') { toastEl.textContent = text; toastEl.className = cls; toastEl.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.hidden = true, 1500); }
const nestedMonster = (m, x, y, w, h) => monsterSVG(m, { viewBox: '-60 -110 520 520' }).replace('<svg class="monster"', `<svg x="${x}" y="${y}" width="${w}" height="${h}"`);

/* ---------- Student 4 × 4 grid (example + teacher overlay) ---------- */
function studentGrid({ hits = [], target = null, example = false, cls = '' } = {}) {
  const C = 60, P = 34;
  let s = `<svg class="${cls}" viewBox="0 0 ${P + C * 4 + 6} ${P + C * 4 + 6}">`;
  for (let i = 0; i < 4; i++) s += `<text x="${P + C * i + C / 2}" y="24" text-anchor="middle" font-size="22" font-weight="900" fill="#1d2433">${'ABCD'[i]}</text><text x="15" y="${P + C * i + C / 2 + 8}" text-anchor="middle" font-size="22" font-weight="900" fill="#1d2433">${i + 1}</text>`;
  for (let i = 0; i < 16; i++) {
    const x = P + (i % 4) * C, y = P + Math.floor(i / 4) * C;
    const fill = example && (i === 5 || i === 6) ? '#b9e8a8' : target === i ? '#ef476f' : '#ffffff';
    s += `<rect class="c" data-i="${i}" x="${x}" y="${y}" width="${C}" height="${C}" fill="${fill}" stroke="#1d2433" stroke-width="3"/>`;
    if (hits.includes(i) && target !== i) s += `<path d="M${x + 14} ${y + 14} L${x + C - 14} ${y + C - 14} M${x + C - 14} ${y + 14} L${x + 14} ${y + C - 14}" stroke="#ef476f" stroke-width="7" stroke-linecap="round"/>`;
  }
  if (example) s += nestedMonster(MONSTERS[0], P + C + 4, P + C + 2, C * 2 - 8, C - 4);
  return s + '</svg>';
}

/* ---------- Setup screen ---------- */
function setup() {
  screen = 'setup'; overlay.hidden = true; barMid.innerHTML = '';
  const chance = CHANCE[`${opts.monsters}-${opts.classShots}`];
  const verdict = chance >= 70 ? 'Easier for the class' : chance >= 45 ? '⚖️ Fair fight' : 'Harder for the class';
  app.innerHTML = `<section class="setup">
    <div class="panel"><h2>👩‍🎓 Students: get ready</h2>
      <ol class="steps"><li>Draw a <b>4 × 4</b> grid: A B C D · 1 2 3 4.</li><li>Hide your monster: colour <b>2 squares</b> next to each other (→ or ↓).</li><li>Everybody <b>stand up!</b></li><li>When the teacher hits a square, mark it ✗. Hit? Say <b>“Ouch!”</b></li><li>Both squares hit? Your monster is caught: <b>sit down</b> — but keep helping your class!</li></ol>
      <div class="example">${studentGrid({ example: true })}<p class="muted">Example: this monster hides in <b>B2</b> and <b>C2</b>.</p></div>
    </div>
    <div class="panel"><h1>The Class <span class="vs">vs</span> The Teacher</h1>
      <p class="steps" style="padding:0;margin:.5em 0">${opts.monsters} monsters are hiding in <b>Monster Town</b>. Find them all before the teacher catches every one of yours!</p>
      <ol class="steps"><li>Say <b>where</b> to search, using places: <i>“two squares north of the hospital”</i>.</li><li>The class shoots <b>${opts.classShots} times</b>, then the teacher shoots once (at random).</li><li>Missed? 👣 Footprints show how many monster squares are next to that square.</li></ol>
      <div class="grow"></div>
      <div class="opts">
        <div class="opt">Monsters in town: <span class="seg">${[4, 5, 6].map(n => `<button data-m="${n}" aria-pressed="${opts.monsters === n}">${n}</button>`).join('')}</span><span class="muted">sizes ${SIZES[opts.monsters].join(' · ')}</span></div>
        <div class="opt">Class shots per turn: <span class="seg">${[2, 3].map(n => `<button data-s="${n}" aria-pressed="${opts.classShots === n}">${n}</button>`).join('')}</span></div>
        <div class="fair">${verdict}<span class="meter"><i style="width:${chance}%"></i></span><span>class ≈ ${chance}%</span></div>
      </div>
      <div class="row" style="display:flex;gap:1rem;flex-wrap:wrap;margin-top:.6em">
        ${inProgress() ? `<button class="btn big primary" id="resume">↩ Continue game <small>Enter</small></button><button class="btn" id="start">🆕 New game</button>` : '<button class="btn big primary" id="start">▶ Start! <small>Enter</small></button>'}
      </div></div></section>`;
  app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { opts.monsters = +b.dataset.m; save(); setup(); });
  app.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { opts.classShots = +b.dataset.s; save(); setup(); });
  app.querySelector('#start').onclick = () => inProgress() ? askNew() : start();
  app.querySelector('#resume')?.addEventListener('click', play);
}
function askNew() {
  overlay.innerHTML = `<div class="tbox end"><div class="trophy">🔁</div><h2>Start a new game?</h2>
    <p>The game in progress (turn ${game.turn}, found ${game.monsters.filter(m => m.found).length} / ${game.monsters.length}) will be deleted.</p>
    <div style="display:flex;gap:1rem;justify-content:center;flex-wrap:wrap;margin-top:.6em"><button class="btn big pink" id="yesNew">Yes, new game</button><button class="btn big primary" id="noNew">No, continue</button></div></div>`;
  overlay.hidden = false;
  overlay.querySelector('#yesNew').onclick = start;
  overlay.querySelector('#noNew').onclick = play;
}
function start() { game = newGame({ monsters: opts.monsters, classShots: opts.classShots }); history = []; sel = null; last = null; save(); play(); }

/* ---------- Town map ---------- */
const CS = 60, M = 46, W = N * CS;
const T = { g: ['#96d378', '#8fce71'], f: ['#5fae52', '#5aa84d'], p: ['#b6e388', '#addd7e'], m: ['#aab6c4', '#a3b0bf'], w: ['#4aa8e0', '#45a2da'], r: ['#848c9c', '#848c9c'], b: ['#9c6b3f', '#9c6b3f'], s: ['#f2d892', '#eed189'] };
const placeAt = (r, c) => PLACES.find(p => p[2] === r && p[3] === c);
function mapSVG() {
  let s = `<svg class="map" viewBox="${-M} ${-M} ${W + 2 * M} ${W + 2 * M}" role="img" aria-label="Monster Town map">`;
  s += `<rect x="${-M}" y="${-M}" width="${W + 2 * M}" height="${W + 2 * M}" rx="26" fill="#2f3b66" stroke="#1d2433" stroke-width="6"/>`;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const t = TERRAIN[r][c], x = c * CS, y = r * CS;
    s += `<rect x="${x}" y="${y}" width="${CS}" height="${CS}" fill="${T[t][(r + c) % 2]}"/>`;
    if (t === 'w') s += `<path d="M${x + 10} ${y + 24} q7 -6 14 0 t14 0 M${x + 26} ${y + 42} q7 -6 14 0 t14 0" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.5"/>`;
    if (t === 'r') { const horiz = TERRAIN[r][c - 1] === 'r' || TERRAIN[r][c + 1] === 'r' || TERRAIN[r][c + 1] === 'b'; const vert = TERRAIN[r - 1]?.[c] === 'r' || TERRAIN[r + 1]?.[c] === 'r';
      if (horiz && !vert || (horiz && vert && r === 5 && c !== 5)) s += `<path d="M${x + 6} ${y + 30} H${x + 24} M${x + 36} ${y + 30} H${x + 54}" stroke="#fff" stroke-width="3"/>`;
      if (vert && !horiz) s += `<path d="M${x + 30} ${y + 6} V${y + 24} M${x + 30} ${y + 36} V${y + 54}" stroke="#fff" stroke-width="3"/>`; }
    if (t === 'b') s += `<rect x="${x}" y="${y + 6}" width="${CS}" height="${CS - 12}" fill="#b07a48"/>${[12, 24, 36, 48].map(d => `<path d="M${x + d} ${y + 6} V${y + CS - 6}" stroke="#7c5230" stroke-width="2"/>`).join('')}<path d="M${x} ${y + 6} H${x + CS} M${x} ${y + CS - 6} H${x + CS}" stroke="#5a3a20" stroke-width="4"/>`;
    if (!placeAt(r, c)) {
      if (t === 'f') s += emojiImage('🌲', x + 20, y + 26, 30) + emojiImage('🌲', x + 40, y + 38, 30);
      if (t === 'p') s += emojiImage('🌳', x + 30, y + 30, 38);
      if (t === 'm') s += emojiImage('🏔️', x + 30, y + 30, 44);
    }
  }
  for (const [txt, r, c, rot = 0] of AREAS) s += `<text class="area" x="${c * CS + CS / 2}" y="${r * CS + 8}" transform="rotate(${rot} ${c * CS + CS / 2} ${r * CS})">${txt}</text>`;
  for (const [txt, r, c, rot] of ROADS) { const cx = c * CS + CS / 2, cy = r * CS + CS / 2, w = txt.length * 9.5 + 16;
    s += `<g transform="rotate(${rot} ${cx} ${cy})"><rect x="${cx - w / 2}" y="${cy - 11}" width="${w}" height="22" rx="11" fill="#fff" stroke="#1d2433" stroke-width="2.5"/><text class="road" x="${cx}" y="${cy + 4.5}">${txt}</text></g>`; }
  for (const [e, name, r, c] of PLACES) {
    const x = c * CS + CS / 2, y = r * CS;
    s += `<circle cx="${x}" cy="${y + 26}" r="23" fill="#fff" fill-opacity=".75"/>` + emojiImage(e, x, y + 26, 40);
    if (opts.labels) s += `<text class="lbl" x="${x}" y="${y + 57}">${name}</text>`;
  }
  // grid
  let gl = '';
  for (let i = 0; i <= N; i++) gl += `M${i * CS} 0 V${W} M0 ${i * CS} H${W} `;
  s += `<path d="${gl}" stroke="#ffffff" stroke-opacity=".55" stroke-width="1.6"/>`;
  // shots
  if (game) {
    game.shots.forEach((sh, k) => {
      if (sh.hit) return;
      const x = sh.c * CS, y = sh.r * CS, n = footprints(game, sh.r, sh.c), fresh = last && last.r === sh.r && last.c === sh.c;
      s += `<g${fresh ? ' class="pop"' : ''}><rect x="${x + 3}" y="${y + 3}" width="${CS - 6}" height="${CS - 6}" rx="10" fill="#1d2433" fill-opacity=".72"/>`;
      s += n ? emojiImage('👣', x + 19, y + 30, 26) + `<text x="${x + 44}" y="${y + 41}" text-anchor="middle" font-size="30" fill="#ffd23f">${n}</text>` : `<text x="${x + 30}" y="${y + 41}" text-anchor="middle" font-size="30" fill="#ffffff" fill-opacity=".8">✕</text>`;
      s += '</g>';
      if (fresh) s += `<circle class="ripple" cx="${x + 30}" cy="${y + 30}" r="28" fill="none" stroke="#fff" stroke-width="4"/>`;
    });
    game.monsters.forEach((m, i) => {
      if (!m.found && !game.over) return;
      const rs = m.cells.map(c => c[0]), cs = m.cells.map(c => c[1]);
      const x = Math.min(...cs) * CS, y = Math.min(...rs) * CS, w = (Math.max(...cs) - Math.min(...cs) + 1) * CS, h = (Math.max(...rs) - Math.min(...rs) + 1) * CS;
      const fresh = last && last.monster === i;
      s += `<g${fresh ? ' class="pop"' : ''}${!m.found ? ' opacity=".6"' : ''}><rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" rx="16" fill="${m.found ? '#ffd23f' : '#ffffff'}" stroke="#1d2433" stroke-width="5"/>`;
      const size = Math.min(w, h) * 1.25;
      s += nestedMonster(look(m.id), x + w / 2 - size / 2, y + h / 2 - size / 2, size, size);
      s += `<text class="lbl" x="${x + w / 2}" y="${y + h - 6}" style="font-size:13px">${m.found ? look(m.id).name : 'missed!'}</text></g>`;
    });
  }
  if (sel) s += `<rect class="sel" x="${sel.c * CS + 2}" y="${sel.r * CS + 2}" width="${CS - 4}" height="${CS - 4}" rx="8" fill="#ffd23f" fill-opacity=".35" stroke="#ffd23f" stroke-width="6"/><path d="M${sel.c * CS + 30} ${sel.r * CS - 12} V${sel.r * CS + 12} M${sel.c * CS + 30} ${sel.r * CS + 48} V${sel.r * CS + 72} M${sel.c * CS - 12} ${sel.r * CS + 30} H${sel.c * CS + 12} M${sel.c * CS + 48} ${sel.r * CS + 30} H${sel.c * CS + 72}" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/>`;
  // directions + coordinates
  s += `<text class="dir" x="${W / 2}" y="${-M / 2 + 2}">▲ NORTH</text><text class="dir" x="${W / 2}" y="${W + M / 2 + 8}">SOUTH ▼</text>`;
  s += `<text class="dir" transform="translate(${-M / 2 + 6} ${W / 2}) rotate(-90)">◀ WEST</text><text class="dir" transform="translate(${W + M / 2 - 6} ${W / 2}) rotate(90)">EAST ▶</text>`;
  if (opts.coords) for (let i = 0; i < N; i++) s += `<text class="coord" x="${i * CS + CS / 2}" y="-6">${COLS[i]}</text><text class="coord" x="-12" y="${i * CS + CS / 2 + 5}">${i + 1}</text>`;
  // click targets
  if (game && !game.over && game.phase === 'class') for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) s += `<rect class="cell" data-r="${r}" data-c="${c}" x="${c * CS}" y="${r * CS}" width="${CS}" height="${CS}" fill="transparent"/>`;
  return s + '</svg>';
}

/* ---------- Game screen ---------- */
function play() {
  if (!game) return start();
  screen = 'play'; overlay.hidden = true;
  render();
  if (game.over) endScreen();
  else if (game.phase === 'teacher') teacherTurn();
}
function render() {
  const g = game, left = 16 - g.teacher.length;
  barMid.innerHTML = `<span class="chip">Turn ${g.turn}</span><span class="chip">Found ${g.monsters.filter(m => m.found).length} / ${g.monsters.length}</span>`;
  const turnCard = g.phase === 'class'
    ? `<div class="card turn class"><div class="who">🧑‍🤝‍🧑 Class turn</div><div class="dots">${Array.from({ length: g.classShots }, (_, i) => `<i class="${i < g.classShots - g.shotsLeft ? 'used' : ''}"></i>`).join('')} <span>${g.shotsLeft} shot${g.shotsLeft === 1 ? '' : 's'} left</span></div></div>`
    : `<div class="card turn teacher"><div class="who">😈 Teacher turn</div></div>`;
  app.innerHTML = `<section class="game">
    <div class="mapwrap">${mapSVG()}</div>
    <div class="side">
      ${turnCard}
      ${sel ? `<button class="btn big pink fire" id="fire">🎯 Search here! <small>Enter</small></button>` : `<div class="card say"><h3>Say where</h3><p class="ph">“${PHRASES[phrase % PHRASES.length]}”</p><div class="words">${['north of', 'south of', 'east of', 'west of', 'next to', 'between', 'near', 'in the corner', 'two squares'].map(w => `<span>${w}</span>`).join('')}</div></div>`}
      <div class="card"><h3>Monsters in town</h3><div class="mons">${g.monsters.map(m => `<div class="mon ${m.found ? 'found' : 'hidden'}">${monsterSVG(look(m.id), { viewBox: '-60 -110 520 520' })}<div class="nm">${m.found ? look(m.id).name : '?'}</div><div class="sq">${m.cells.map(() => '<b></b>').join('')}</div></div>`).join('')}</div></div>
      <div class="card kids">${studentGrid({ hits: g.teacher })}<div style="flex:1"><h3>Your monsters</h3><div class="danger">Teacher: ${g.teacher.length} / 16</div><div class="bar2"><i style="width:${g.teacher.length / 16 * 100}%"></i></div><div class="muted" style="margin-top:.3em">${left} squares left before everyone is caught</div></div></div>
      <div class="grow"></div>
      <div class="tools">
        <button class="btn" id="undo" ${history.length ? '' : 'disabled'}>↶<small>Undo U</small></button>
        <button class="btn" id="lab" aria-pressed="${opts.labels}">🏷️<small>Names L</small></button>
        <button class="btn" id="coo" aria-pressed="${opts.coords}">#️⃣<small>A1 C</small></button>
        <button class="btn" id="new">⚙️<small>Setup</small></button>
      </div>
    </div></section>`;
  app.querySelector('.map').addEventListener('click', e => { const t = e.target.closest('.cell'); if (t) pick(+t.dataset.r, +t.dataset.c); });
  app.querySelector('#fire')?.addEventListener('click', fire);
  app.querySelector('#undo').onclick = undo;
  app.querySelector('#lab').onclick = () => { opts.labels = !opts.labels; save(); render(); };
  app.querySelector('#coo').onclick = () => { opts.coords = !opts.coords; save(); render(); };
  app.querySelector('#new').onclick = setup;
}
function pick(r, c) {
  if (game.over || game.phase !== 'class') return;
  const i = monsterAt(game, r, c);
  if (game.shots.some(s => s.r === r && s.c === c) || (i >= 0 && game.monsters[i].found)) { toast('Already searched!', 'miss'); return; }
  if (sel && sel.r === r && sel.c === c) return fire();
  sel = { r, c }; last = null; sfx.select(); render();
}
function fire() {
  if (!sel || game.over || game.phase !== 'class') return;
  const { game: g, result } = classFire(game, sel.r, sel.c);
  if (result === 'invalid' || result === 'not-your-turn') return;
  history.push(game); game = g;
  const shot = g.shots.at(-1);
  last = { r: shot.r, c: shot.c, monster: shot.hit ? shot.monster : -1 };
  sel = null; phrase++; save();
  render();
  if (shot.hit) { sfx.found(); toast(`🎉 You found ${look(g.monsters[shot.monster].id).name}!`); }
  else { sfx.miss(); const n = footprints(g, shot.r, shot.c); toast(n ? `👣 ${n} footprint${n > 1 ? 's' : ''} nearby!` : '💨 Nothing here', 'miss'); }
  if (g.over) setTimeout(endScreen, 1300);
  else if (g.phase === 'teacher') setTimeout(teacherTurn, 1400);
}
function undo() {
  if (!history.length) return;
  game = history.pop(); sel = null; last = null; overlay.hidden = true; save(); render();
  if (game.phase === 'teacher' && !game.over) teacherTurn();
}

/* ---------- Teacher turn ---------- */
function teacherTurn() {
  if (screen !== 'play' || game.over || game.phase !== 'teacher') return;
  render();
  const done = game.teacher;
  overlay.innerHTML = `<div class="tbox"><div>${studentGrid({ hits: done, cls: 'tgrid' })}</div>
    <div><h2>😈 Teacher's turn!</h2><p>${done.length} / 16 squares hit so far.</p><p class="muted">The computer chooses at random.</p>
    <div style="margin-top:1em;display:flex;gap:1rem;flex-wrap:wrap"><button class="btn big pink" id="shoot">🎲 Shoot! <small>Space</small></button>${history.length ? '<button class="btn" id="tUndo">↶ Undo <small>U</small></button>' : ''}<button class="btn" id="tSetup">⚙️ Setup</button></div></div></div>`;
  overlay.hidden = false;
  overlay.querySelector('#shoot').onclick = shoot;
  overlay.querySelector('#tUndo')?.addEventListener('click', undo);
  overlay.querySelector('#tSetup').onclick = setup;
}
let rolling = false;
function shoot() {
  if (rolling || game.phase !== 'teacher' || game.over) return;
  rolling = true;
  const before = game;
  const { game: g, cell } = teacherFire(game);
  const free = Array.from({ length: 16 }, (_, i) => i).filter(i => !before.teacher.includes(i));
  const grid = overlay.querySelector('.tgrid');
  let k = 0; const steps = 16;
  const spin = () => {
    grid.querySelectorAll('.c').forEach(r => { const i = +r.dataset.i; r.setAttribute('fill', before.teacher.includes(i) ? '#ffffff' : '#ffffff'); });
    const i = k < steps ? free[Math.floor(Math.random() * free.length)] : cell;
    grid.querySelector(`.c[data-i="${i}"]`).setAttribute('fill', k < steps ? '#ffd23f' : '#ef476f');
    sfx.tick();
    if (k++ < steps) setTimeout(spin, 50 + k * 9); else land();
  };
  const land = () => {
    history.push(before); game = g; save(); sfx.slam(); rolling = false;
    const name = studentCellName(cell);
    overlay.innerHTML = `<div class="tbox"><div>${studentGrid({ hits: g.teacher, target: cell, cls: 'tgrid' })}</div>
      <div><div class="callout">${name}!</div><p>✗ Mark <b>${name}</b> on your grid.</p><p>Your monster is there? Say <b>“Ouch!”</b> 😖</p><p>Both squares hit? <b>Sit down.</b> 😵</p>
      <div style="margin-top:1em;display:flex;gap:1rem;flex-wrap:wrap;align-items:center">${g.over ? '<button class="btn big pink" id="cont">See result ▶ <small>Space</small></button>' : '<button class="btn big primary" id="cont">Class turn ▶ <small>Space</small></button><button class="btn" id="nobody">😵 Nobody is standing</button>'}</div></div></div>`;
    overlay.querySelector('#cont').onclick = cont;
    overlay.querySelector('#nobody')?.addEventListener('click', () => { history.push(game); game = nobodyStanding(game); save(); endScreen(); });
  };
  spin();
}
function cont() { overlay.hidden = true; if (game.over) endScreen(); else render(); }

/* ---------- End ---------- */
function confetti() {
  const colors = ['#ffd23f', '#ff6b9a', '#4cc9f0', '#5fd07a', '#9b72ff'];
  for (let i = 0; i < 90; i++) { const d = document.createElement('i'); d.className = 'confetti'; d.style.left = Math.random() * 100 + 'vw'; d.style.background = colors[i % 5]; d.style.animationDuration = 2 + Math.random() * 2.5 + 's'; d.style.animationDelay = Math.random() * .8 + 's'; document.body.append(d); setTimeout(() => d.remove(), 5500); }
}
function endScreen() {
  render();
  const win = game.over === 'class', found = game.monsters.filter(m => m.found).length;
  overlay.innerHTML = `<div class="tbox end"><div class="trophy">${win ? '🏆' : '😈'}</div><h2>${win ? 'The class wins!' : 'The teacher wins!'}</h2>
    <p>${win ? `You found all ${game.monsters.length} monsters with ${game.shots.length} shots.` : `You found ${found} of ${game.monsters.length} monsters. The teacher caught everybody!`}</p>
    <p class="muted">Turn ${game.turn} · class shots ${game.shots.length} · teacher shots ${game.teacher.length}</p>
    <div style="display:flex;gap:1rem;justify-content:center;flex-wrap:wrap;margin-top:.6em"><button class="btn big primary" id="again">🔁 Play again</button><button class="btn big" id="see">🗺️ See the map</button>${history.length ? '<button class="btn big" id="undoEnd">↶ Undo</button>' : ''}</div></div>`;
  overlay.hidden = false;
  if (win) { sfx.win(); confetti(); } else sfx.slam();
  overlay.querySelector('#again').onclick = setup;
  overlay.querySelector('#see').onclick = () => { overlay.hidden = true; };
  overlay.querySelector('#undoEnd')?.addEventListener('click', undo);
}

/* ---------- Controls ---------- */
function primary() {
  if (screen === 'setup') {
    if (!overlay.hidden) return; // a question is open: answer it with the buttons
    return inProgress() ? play() : start();
  }
  if (!overlay.hidden) {
    if (overlay.querySelector('#shoot')) return shoot();
    if (overlay.querySelector('#cont')) return cont();
    return;
  }
  if (sel) fire();
}
bindGameControls(ID, { confirm: primary, buzzer: primary, next: primary });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === 'escape') { if (sel) { sel = null; render(); } }
  else if (k === 'u' && screen === 'play') undo();
  else if (k === 'l' && screen === 'play') { opts.labels = !opts.labels; save(); render(); }
  else if (k === 'c' && screen === 'play') { opts.coords = !opts.coords; save(); render(); }
  else if (k === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
});
document.getElementById('home').onclick = setup;
document.getElementById('fs').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
const sb = document.getElementById('sound'); const paintSound = () => sb.textContent = opts.sound ? '🔊' : '🔇';
sb.onclick = () => { opts.sound = !opts.sound; save(); paintSound(); }; paintSound();
// After a reload, go straight back to the game in progress.
if (inProgress()) play(); else setup();
