import { read, write } from '../../gallery/shared/storage.js';
import { bindGameControls } from '../../gallery/shared/runtime.js';
import { monsterSVG, MONSTERS } from '../ingles-shared/monsters.js';
import { renderPanel, COMICS, POSTCARDS } from './scenes.js';
import { MODES, TIMES, freshState, normalize, pickNext, startRound, findItem } from './engine.js';

const ID = 'faro-sketch-artists';
const app = document.getElementById('app');
const overlay = document.getElementById('overlay');
const barMid = document.getElementById('barMid');
let S = normalize(read('progress:' + ID, null));
const save = () => write('progress:' + ID, S);

let screen = 'home', cur = null, shown = 0, modelOn = false, helpOn = true;
let timer = { total: 0, left: 0, running: false, id: null };

// Save the round in progress (picture, roles, stage, timer, points shown) so a reload never loses it.
function persist(stage) {
  if (stage) cur.stage = stage;
  S.cur = cur ? { mode: cur.mode, id: cur.item.id, round: cur.round, describer: cur.describer, started: !!cur.started,
    stage: cur.stage || 'ready', total: timer.total || S.time, left: cur.stage === 'describe' ? Math.max(0, timer.left) : timer.total || S.time, shown } : null;
  save();
}
function resume() {
  const c = S.cur; if (!c) return newRound();
  S.mode = c.mode;
  cur = { mode: c.mode, item: findItem(c.mode, c.id), round: c.round, describer: c.describer, started: c.started, stage: c.stage };
  if (c.stage === 'describe') describeScreen({ left: c.left, total: c.total, paused: true });
  else if (c.stage === 'reveal') { reveal(true); for (let i = 0; i < c.shown; i++) showOne(true, true); persist(); }
  else ready();
}
function askReset() {
  overlay.innerHTML = `<div class="stop"><h2>↺ Start over?</h2><p>Round numbers and “played” pictures go back to zero.<br>The round in progress is deleted.</p>
    <div class="row" style="justify-content:center"><button class="btn big pink" id="yesReset">Yes, start over</button><button class="btn big" id="noReset">No, keep playing</button></div></div>`;
  overlay.hidden = false;
  overlay.querySelector('#yesReset').onclick = () => { S = { ...freshState(), time: S.time, sound: S.sound }; cur = null; save(); home(); };
  overlay.querySelector('#noReset').onclick = closeOverlay;
}

/* ---------- Sound (optional, synthesized) ---------- */
let ac;
function beep(freqs, dur = .14, type = 'triangle', gap = .11, vol = .12) {
  if (!S.sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    freqs.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * gap;
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .02); });
  } catch { /* sound is optional */ }
}
const sfx = { tick: () => beep([880], .07, 'sine', 0, .06), go: () => beep([523, 659, 784, 1046]), end: () => beep([392, 330, 262], .3, 'square', .22, .08), check: () => beep([660, 990], .1), count: () => beep([440], .12) };

/* ---------- Art ---------- */
function art(mode, item, { thumb = false } = {}) {
  if (mode === 'monsters') return monsterSVG(item);
  if (mode === 'comics') {
    if (thumb) return item.panels.map(p => renderPanel(p)).join('');
    return `<div class="art">${item.panels.map((p, i) => `<div class="pan"><div class="lab"><i>${i + 1}</i>${i ? 'Then…' : 'First…'}</div>${renderPanel(p)}</div>`).join('')}</div>`;
  }
  const panels = item.days.map(d => ({ bg: d.bg, items: [...d.items, [d.weather, 350, 50, 66]] }));
  if (thumb) return panels.map(p => renderPanel(p)).join('');
  return `<div class="art three">${item.days.map((d, i) => `<div class="pan"><div class="lab"><i>${d.day}</i></div>${renderPanel(panels[i])}</div>`).join('')}
    <div class="pan stamp"><div class="post"><span class="st">✈️</span><b>${item.who}'s</b> weekend in <b>${item.place}</b><small>Friday · Saturday · Sunday</small></div></div></div>`;
}
const titleOf = (mode, item) => mode === 'monsters' ? 'Describe the monster!' : mode === 'comics' ? 'Tell the story!' : `${item.who}'s weekend in ${item.place}`;
const nameOf = (mode, item) => mode === 'monsters' ? item.name : mode === 'comics' ? item.title : `${item.who} · ${item.place}`;

const HELP = {
  monsters: { say: ["It's <u>blue</u>. It's <u>tall</u>.", "It's got <u>three eyes</u>.", "It hasn't got <u>a nose</u>."],
              ask: ['Has it got a tail?', 'How many legs has it got?', 'What colour is it?'],
              draw: 'Draw one big monster.' },
  comics:   { say: ['In picture 1, a <u>boy</u> was <u>eating</u>…', 'He was in the <u>park</u>. It was <u>sunny</u>.', 'In picture 2, a <u>dog</u> <u>took</u>…'],
              ask: ['What was he doing?', 'Where was she?', 'What happened then?'],
              draw: 'Draw two boxes: 1 and 2.' },
  postcards:{ say: ['On Friday, <u>Emma</u> is going to…', "It's going to <u>rain</u>.", "She'll <u>…</u>, so…"],
              ask: ['What is she going to do on Saturday?', 'What will the weather be like?', 'Where is he going to go?'],
              draw: 'Draw three boxes: Friday, Saturday, Sunday.' },
};

/* ---------- Timer ---------- */
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function stopTimer() { clearInterval(timer.id); timer.id = null; timer.running = false; }
function startTimer(sec, { total = sec, paused = false } = {}) {
  stopTimer(); timer = { total, left: sec, running: !paused, id: null };
  timer.id = setInterval(() => {
    if (!timer.running) return;
    timer.left--; paintTimer();
    if (screen === 'describe') persist();
    if (timer.left <= 10 && timer.left > 0) sfx.tick();
    if (timer.left <= 0) { stopTimer(); sfx.end(); timeUp(); }
  }, 1000);
  paintTimer();
}
function paintTimer() {
  const ring = document.querySelector('.ring'); if (!ring) return;
  const C = 2 * Math.PI * 44, frac = timer.total ? timer.left / timer.total : 0;
  ring.querySelector('.fg').setAttribute('stroke-dashoffset', String(C * (1 - frac)));
  ring.querySelector('.fg').setAttribute('stroke', timer.left <= 10 ? '#d7263d' : '#5fd07a');
  ring.querySelector('.t').textContent = timer.running || timer.left ? fmt(Math.max(0, timer.left)) : '⏸';
  ring.classList.toggle('warn', timer.left <= 10 && timer.running);
  const pb = document.getElementById('pause'); if (pb) pb.innerHTML = timer.running ? 'Ⅱ Pause <small>P</small>' : '▶ Continue <small>P</small>';
}
function togglePause() { if (timer.id === null) return; if (timer.left <= 0) return timeUp(); timer.running = !timer.running; paintTimer(); }
const ringHTML = () => `<div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="#eee" stroke-width="11"/><circle class="fg" cx="50" cy="50" r="44" fill="none" stroke="#5fd07a" stroke-width="11" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * 44}" stroke-dashoffset="0"/></svg><div class="t"></div></div>`;

function timeUp() {
  if (screen !== 'describe') return;
  overlay.innerHTML = `<div class="stop"><h2>✋ Time's up!</h2><p>Pencils down. Artists, turn around!</p><button class="btn big primary" id="ovReveal">👀 Reveal <small>Space</small></button></div>`;
  overlay.hidden = false;
  overlay.querySelector('#ovReveal').onclick = () => reveal();
}
function closeOverlay() { overlay.hidden = true; overlay.innerHTML = ''; }

/* ---------- Screens ---------- */
function setBar(html = '') { barMid.innerHTML = html; }

function home() {
  screen = 'home'; stopTimer(); closeOverlay(); setBar();
  const c = S.cur, stageName = { ready: 'not started', describe: 'describing', reveal: 'checking points' };
  const samples = { monsters: monsterSVG(MONSTERS[0]), comics: renderPanel(COMICS[0].panels[1]), postcards: renderPanel({ ...POSTCARDS[0].days[0], items: [...POSTCARDS[0].days[0].items, ['☀️', 350, 50, 66]] }) };
  const blurb = { monsters: 'Describe a funny monster.', comics: 'Tell a 2-picture story.', postcards: 'Explain a weekend trip.' };
  app.innerHTML = `<section class="screen">
    <div class="hero"><h1>Describe it. <span>Draw it!</span></h1><p>One partner describes in English. The other partner draws — without looking!</p></div>
    <div class="modes">${Object.entries(MODES).map(([k, m]) => `
      <button class="mode m-${k}" data-mode="${k}"><div class="thumb">${samples[k]}</div>
        <div class="info"><div class="row"><span class="chip ${{monsters:'green',comics:'yellow',postcards:'blue'}[k]}">${m.level}</span><span class="chip">${m.grammar}</span></div>
        <h2>${m.label}</h2><p>${blurb[k]} ${m.items.length} pictures · played ${S.used[k].length}</p></div></button>`).join('')}
    </div>
    <div class="settings">⏱ Time to describe:
      <span class="seg">${TIMES.map(t => `<button data-time="${t}" aria-pressed="${S.time === t}">${fmt(t)}</button>`).join('')}</span>
    </div>
    <div class="settings">${c ? `<button class="btn primary" id="resume">▶ Continue: ${MODES[c.mode].label} · Round ${c.round} <small>${stageName[c.stage]}</small></button>` : ''}
      <button class="btn" id="startOver">↺ Start over</button></div></section>`;
  app.querySelector('#resume')?.addEventListener('click', resume);
  app.querySelector('#startOver').onclick = askReset;
  app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
    const m = b.dataset.mode;
    if (c && c.mode === m && c.stage !== 'reveal') return resume(); // never burn the picture of a round in progress
    S.mode = m; save(); newRound();
  });
  app.querySelectorAll('[data-time]').forEach(b => b.onclick = () => { S.time = +b.dataset.time; save(); home(); });
}

function newRound(item) {
  const mode = S.mode;
  cur = { mode, ...startRound(S, mode, item || pickNext(S, mode)) };
  ready();
}

function ready() {
  screen = 'ready'; stopTimer(); closeOverlay(); shown = 0; modelOn = false; timer.total = S.time; persist('ready');
  const m = MODES[cur.mode], d = cur.describer, a = d === 'A' ? 'B' : 'A';
  setBar(`<span class="chip">${m.label}</span><span class="chip yellow">Round ${cur.round}</span>`);
  app.innerHTML = `<section class="screen ready"><div>
    <div class="round">Round ${cur.round} · ${m.label}</div>
    <h1><span class="spin">🔄</span> Artists, turn around!</h1>
    <div class="roles">
      <div class="role describer"><div class="who">${d}</div><div class="job">👀 Look & describe</div><div class="tip">English only · no pointing</div></div>
      <div class="role artist"><div class="who">${a}</div><div class="job">✏️ Draw & ask</div><div class="tip">${HELP[cur.mode].draw}</div></div>
    </div>
    <div class="row" style="justify-content:center">
      <button class="btn big primary" id="go">I'm ready! ▶ <small>Space</small></button>
      <button class="btn" id="choose">🖼 Choose picture <small>G</small></button>
      <button class="btn" id="create">🎨 Your own ${cur.mode === 'monsters' ? 'monster' : cur.mode === 'comics' ? 'comic' : 'postcard'}</button>
    </div></div></section>`;
  app.querySelector('#go').onclick = countdown;
  app.querySelector('#choose').onclick = gallery;
  app.querySelector('#create').onclick = create;
}

function countdown() {
  if (screen !== 'ready') return;
  screen = 'countdown'; cur.started = true;
  let n = 3;
  const step = () => {
    if (screen !== 'countdown') return;
    if (n === 0) { closeOverlay(); sfx.go(); describeScreen(); return; }
    overlay.innerHTML = `<div class="count">${n}</div>`; overlay.hidden = false; sfx.count(); n--; setTimeout(step, 800);
  };
  step();
}

function helpCard() {
  const h = HELP[cur.mode];
  return `<div class="card help"${helpOn ? '' : ' hidden'}><h3>Say</h3>${h.say.map(x => `<p>${x}</p>`).join('')}<h3 style="margin-top:.5em">Ask</h3>${h.ask.map(x => `<p class="ask">${x}</p>`).join('')}</div>`;
}

function describeScreen(resumeAt) {
  screen = 'describe'; cur.started = true;
  const d = cur.describer, a = d === 'A' ? 'B' : 'A';
  app.innerHTML = `<section class="screen"><div class="play">
    <div class="stage"><div class="title"><span>${titleOf(cur.mode, cur.item)}</span><span class="chip yellow">${d} describes</span></div>
      ${cur.mode === 'monsters' ? `<div class="art">${art(cur.mode, cur.item)}</div>` : art(cur.mode, cur.item)}</div>
    <div class="side">
      <div class="card timer">${ringHTML()}<div class="who-line">👀 ${d} describes<br>✏️ ${a} draws & asks<small>🚫 Spanish · 🚫 pointing</small></div></div>
      ${helpCard()}
      <div class="grow"></div>
      <div class="row" style="flex-wrap:nowrap"><button class="btn" id="pause">Ⅱ Pause <small>P</small></button><button class="btn" id="plus">+30s</button></div>
      <button class="btn big pink" id="rev">👀 Reveal <small>R</small></button>
    </div></div></section>`;
  app.querySelector('#pause').onclick = togglePause;
  app.querySelector('#plus').onclick = () => { if (timer.id !== null) { timer.left += 30; timer.total = Math.max(timer.total, timer.left); paintTimer(); } };
  app.querySelector('#rev').onclick = reveal;
  if (resumeAt) {
    startTimer(resumeAt.left, { total: resumeAt.total, paused: true });
    if (resumeAt.left <= 0) timeUp();
  } else startTimer(S.time);
  persist('describe');
}

function reveal(force) {
  if (screen !== 'describe' && force !== true) return;
  screen = 'reveal'; stopTimer(); closeOverlay(); shown = 0; modelOn = false;
  const checks = MODES[cur.mode].checks(cur.item);
  setBar(`<span class="chip">${MODES[cur.mode].label}</span><span class="chip yellow">Round ${cur.round}</span>`);
  app.innerHTML = `<section class="screen"><div class="play">
    <div class="stage"><div class="title"><span>✨ ${nameOf(cur.mode, cur.item)}</span><span class="chip green">Compare!</span></div>
      ${cur.mode === 'monsters' ? `<div class="art">${art(cur.mode, cur.item)}</div>` : art(cur.mode, cur.item)}
      <div id="model"></div></div>
    <div class="side">
      <div class="card"><div class="who-line">🔄 Artists, turn around!<small>1 point ⭐ for each thing in your drawing.</small></div></div>
      <div class="card grow" style="min-height:0;display:flex;flex-direction:column"><ul class="checks">${checks.map((c, i) => `<li data-i="${i}"><b>${i + 1}</b>${c}</li>`).join('')}</ul></div>
      <div class="score" id="score"></div>
      <div class="row" style="flex-wrap:nowrap"><button class="btn" id="one">✔ Next point <small>Space</small></button><button class="btn" id="all">All</button></div>
      <div class="row" style="flex-wrap:nowrap"><button class="btn" id="mod">💬 Model <small>M</small></button><button class="btn big primary" id="nxt">Next ▶</button></div>
    </div></div></section>`;
  app.querySelector('#one').onclick = showOne;
  app.querySelector('#all').onclick = () => { while (shown < checks.length) showOne(true); };
  app.querySelector('#mod').onclick = toggleModel;
  app.querySelector('#nxt').onclick = () => newRound();
  paintScore(checks.length);
  persist('reveal');
}
function showOne(silent, restoring) {
  const items = [...app.querySelectorAll('.checks li')];
  if (shown >= items.length) { if (restoring !== true) newRound(); return; }
  items[shown].classList.add('on'); items[shown].scrollIntoView({ block: 'nearest' }); shown++;
  if (silent !== true) sfx.check();
  paintScore(items.length);
  if (restoring !== true) persist();
}
function paintScore(n) { const el = document.getElementById('score'); if (el) el.textContent = shown >= n ? `⭐ Count your points: / ${n}` : `${shown} / ${n} checked`; }
function modelLines() {
  if (cur.mode === 'monsters') return [`This is ${cur.item.name}.`, ...MODES.monsters.checks(cur.item).slice(0, 5)];
  if (cur.mode === 'comics') return cur.item.model;
  return cur.item.days.map(d => d.say);
}
function toggleModel() {
  if (screen !== 'reveal') return;
  modelOn = !modelOn;
  const box = document.getElementById('model');
  box.innerHTML = modelOn ? `<div class="model">${modelLines().map(l => `<p>${l}</p>`).join('')}</div>` : '';
}

function gallery() {
  screen = 'gallery'; stopTimer(); closeOverlay();
  const mode = cur?.mode || S.mode, m = MODES[mode];
  setBar(`<span class="chip">${m.label}</span>`);
  app.innerHTML = `<section class="screen"><div class="head"><h1>Choose a picture</h1><div class="row">
    ${Object.entries(MODES).map(([k, v]) => `<button class="btn${k === mode ? ' yellow' : ''}" data-gm="${k}">${v.label}</button>`).join('')}
    <button class="btn" id="reset">↺ Reset “played”</button></div></div>
    <div class="gallery">${m.items.map(it => `<button class="pick${mode === 'postcards' ? ' three' : ''}${S.used[mode].includes(it.id) ? ' used' : ''}" data-id="${it.id}"><div class="th">${art(mode, it, { thumb: true })}</div><span>${nameOf(mode, it)}</span></button>`).join('')}</div></section>`;
  app.querySelectorAll('[data-gm]').forEach(b => b.onclick = () => { S.mode = b.dataset.gm; cur = null; save(); gallery(); });
  app.querySelector('#reset').onclick = () => { S.used[mode] = []; save(); gallery(); };
  app.querySelectorAll('[data-id]').forEach(b => b.onclick = () => {
    S.mode = mode;
    const item = m.items.find(i => i.id === b.dataset.id);
    if (cur && cur.mode === mode && !cur.started) {
      S.round[mode] -= 1; // swap the picture of a round that has not started yet
      S.used[mode] = S.used[mode].filter(id => id !== cur.item.id);
    }
    newRound(item);
  });
}

function create() {
  screen = 'create'; stopTimer(); closeOverlay();
  const what = { monsters: 'monster', comics: 'comic', postcards: 'postcard' }[cur.mode];
  const steps = {
    monsters: ['Draw your own monster. Keep it secret! 🤫', 'Give it a name.', 'Describe it to your partner. They draw it.', 'Switch. Then compare!'],
    comics: ['Draw your own 2-picture story. Keep it secret! 🤫', 'Picture 1: someone was doing something.', 'Picture 2: something happened!', 'Tell your partner. They draw it. Compare!'],
    postcards: ['Draw YOUR Christmas holiday plans: 3 boxes. 🤫', 'Friday, Saturday, Sunday: what are you going to do?', 'What will the weather be like?', 'Tell your partner. They draw it. Compare!'],
  }[cur.mode];
  app.innerHTML = `<section class="screen create"><div><h1>🎨 Your own ${what}!</h1><ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol>
    <div class="row" style="margin-top:1em"><button class="btn big primary" id="t">⏱ 3:00 to draw</button><button class="btn" id="back">◀ Back</button></div></div>
    <div><div class="card timer" style="justify-content:center;margin-bottom:1rem">${ringHTML()}</div><div class="frame">${{ monsters: '👾', comics: '💬', postcards: '✈️' }[cur.mode]}</div></div></section>`;
  app.querySelector('#t').onclick = () => startTimer(180);
  app.querySelector('#back').onclick = () => { stopTimer(); ready(); };
  paintTimer();
}

/* ---------- Controls ---------- */
function primary() {
  if (!overlay.hidden && screen === 'describe') return reveal();
  ({ home: () => (S.cur ? resume() : newRound()), ready: countdown, describe: reveal, reveal: () => showOne(), create: () => startTimer(180) })[screen]?.();
}
bindGameControls(ID, { next: primary, confirm: primary, buzzer: primary, hint: () => { helpOn = !helpOn; const h = document.querySelector('.help'); if (h) h.hidden = !helpOn; } });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === 'escape') home();
  else if (k === 'r' && screen === 'describe') reveal();
  else if (k === 'p') togglePause();
  else if (k === 'm') toggleModel();
  else if (k === 'g' && cur) gallery();
  else if (k === 'f') toggleFs();
});
function toggleFs() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}); }
document.getElementById('home').onclick = home;
document.getElementById('fs').onclick = toggleFs;
const soundBtn = document.getElementById('sound');
const paintSound = () => { soundBtn.textContent = S.sound ? '🔊' : '🔇'; };
soundBtn.onclick = () => { S.sound = !S.sound; save(); paintSound(); };
paintSound();
// After a reload, go straight back to the round that was being played.
if (S.cur) resume(); else home();
