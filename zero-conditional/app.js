import { pollRoom } from './room-sync.js';
import { slides } from './lesson.js';
import { questions } from './bank.js';

const app = document.querySelector('#app');
const url = new URL(location.href);
const join = url.searchParams.get('join');
const dashboard = url.searchParams.has('teacher');
const stateKey = 'englishcode-zero-lab-v1';
const playerKey = stateKey + ':player:' + join;
const commandKey = stateKey + ':command';
const quizScore = player => room.shown.filter(index => player.answers[index] === questions[index][2]).length;
const option = index => String.fromCharCode(65 + index);
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), n => n.toString(16).padStart(2, '0')).join('');
const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
function write(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)); } catch { /* Active session remains available in memory. */ }
}
const escape = (value = '') => String(value).replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[ch]);
const freshRoom = () => ({ id: 'zero-englishcode-' + uid(), stage: 'lesson', slide: 0, round: -1, shown: [], deadline: 0, players: {} });
let room = read(stateKey, null);
let student = read(playerKey, { id: uid(), name: '', drafts: ['', ''], answer: null, pending: false });
let snapshot, peer, hostConnection;
let connectionStatus = 'Connecting…';
let reconnectTimer, registrationTimer;
let admitted = false;
const relayStudent = !!join && url.searchParams.get('via') === 'https';
let relay, relayRoom, relayStatus = '', directOnly = false;
let onlineStudents = [];
let lastRoster = '';
let lastTeacherAction = Date.now();
function startRelay() {
  if (relay || dashboard) return;
  if (join && !relayStudent || !join && (room.oral || ['lesson','mode'].includes(room.stage) || directOnly)) return;
  if (!join && !room.hostKey) {
    room.hostKey = uid() + uid();
    write(stateKey, room);
  }
  if (join && !student.key) {
    student.key = uid() + uid();
    write(playerKey, student);
  }
  relay = pollRoom(() => {
    if (join) return student.name && { action:'student', room:join, studentKey:student.key, name:student.name, answer:student.answer, rules:student.pending ? student.drafts : null };
    if (room.oral || ['lesson','mode'].includes(room.stage) || Date.now() - lastTeacherAction > 7200000) return;
    return { action:'host', hostKey:room.hostKey, state:{stage:room.stage, round:room.round, deadline:room.deadline, paused:room.cursor != null} };
  }, reply => {
    if (join) {
      admitted = true;
      snapshot = reply;
      connectionStatus = 'Connected';
      if (reply.submitted) student.pending = false;
      write(playerKey, student);
      render();
      return;
    }
    const first = relayRoom !== reply.room || relayStatus !== 'Room ready';
    relayRoom = reply.room;
    relayStatus = 'Room ready';
    onlineStudents = Object.keys(reply.players).filter(id => Date.now() - reply.players[id].seen < 25000);
    let changed = false;
    for (const [id, incoming] of Object.entries(reply.players)) {
      const previous = room.players[id];
      if (!previous || JSON.stringify(previous.answers) !== JSON.stringify(incoming.answers) || (!previous.rules && incoming.rules)) {
        room.players[id] = { name:incoming.name, answers:incoming.answers, rules:incoming.rules || previous?.rules || null, grades:previous?.grades || ['', '', ''] };
        changed = true;
      }
    }
    if (changed) write(stateKey, room);
    const names = onlineStudents.join(',');
    if (changed || first || names !== lastRoster) render();
    lastRoster = names;
  }, message => {
    if (join) {
      admitted = false;
      connectionStatus = message === 'room_offline' ? 'Teacher offline or room expired. Check the current QR code.' : message === 'room_full' ? 'Room is full.' : 'Reconnecting to your class…';
    } else if (message === 'unconfigured' && !relayRoom) {
      directOnly = true;
      relay.stop(); relay = null;
    } else relayStatus = 'Reconnecting to class server…';
    render();
  });
  relay.pump();
}
const pendingJoins = new Set();
const clients = new Map();

function headings(label, title, description = '') {
  return '<p class="eyebrow">' + label + '</p><h1>' + title + '</h1>' + (description ? '<p class="intro">' + description + '</p>' : '');
}

function queueReconnect() {
  clearTimeout(reconnectTimer);
  reconnectTimer = setTimeout(() => {
    if (!navigator.onLine) { queueReconnect(); return; }
    if (!peer || peer.destroyed) { startTransport(); return; }
    if (peer.disconnected) {
      if (peer.id) peer.reconnect();
      else { peer.destroy(); startTransport(); }
    } else if (join && peer.open && !hostConnection) {
      connectStudent();
    }
  }, 2000);
}

function startTransport() {
  if (relayStudent) { startRelay(); return; }
  if (!window.Peer) {
    connectionStatus = 'Live connection unavailable. Reload to retry.';
    render();
    return;
  }
  const transport = join ? new window.Peer() : new window.Peer(room.id);
  peer = transport;
  peer.on('open', () => {
    if (transport !== peer) return;
    connectionStatus = join ? 'Finding your class…' : 'Room ready';
    if (join) connectStudent();
    render();
  });
  peer.on('disconnected', () => {
    if (transport !== peer) return;
    connectionStatus = 'Reconnecting…';
    render();
    queueReconnect();
  });
  peer.on('error', error => {
    if (transport !== peer) return;
    if (error.type === 'unavailable-id' && !join) {
      connectionStatus = 'This room is already open. Use the original presenter tab, or close it to let this tab reconnect.';
    } else if (error.type === 'peer-unavailable' && join) {
      connectionStatus = 'Room not found. Check that you scanned the QR code currently on the teacher’s screen.';
    } else {
      connectionStatus = 'Reconnecting… Check your internet connection.';
    }
    render();
    queueReconnect();
  });
  if (!join) peer.on('connection', connection => {
    pendingJoins.add(connection);
    connection.on('open', () => { if (pendingJoins.has(connection)) render(); });
    connection.on('data', message => receiveStudent(connection, message));
    const remove = () => {
      if (pendingJoins.delete(connection)) render();
      for (const [id, current] of clients) {
        if (current === connection) { clients.delete(id); saveRoom(); }
      }
    };
    connection.on('close', remove);
    connection.on('error', remove);
  });
}

function sendPending() {
  if (relayStudent) { relay?.pump(); return; }
  if (!hostConnection?.open || !student.name) return;
  if (student.answer && snapshot?.stage === 'question' && snapshot.choice == null && student.answer.round === snapshot.round) {
    hostConnection.send({ action: 'answer', ...student.answer });
  }
  if (student.pending && snapshot?.stage === 'write') {
    hostConnection.send({ action: 'write', rules: student.drafts });
  }
}

function announceStudent() {
  if (relayStudent) { connectionStatus = 'Joining the class…'; relay?.pump(); return; }
  clearTimeout(registrationTimer);
  if (!hostConnection?.open || !student.name || admitted) return;
  connectionStatus = 'Waiting for the teacher’s room to confirm…';
  hostConnection.send({ action: 'hello', id: student.id, name: student.name });
  registrationTimer = setTimeout(announceStudent, 2000);
}

function connectStudent() {
  const connection = peer.connect(join, { reliable: true });
  hostConnection = connection;
  const connecting = setTimeout(() => {
    if (!connection.open) down();
  }, 10000);
  const down = () => {
    if (hostConnection !== connection) return;
    hostConnection = null;
    admitted = false;
    clearTimeout(registrationTimer);
    clearTimeout(connecting);
    connection.close();
    if (!connectionStatus.startsWith('Room not found')) connectionStatus = 'Reconnecting… Your draft is saved.';
    render();
    queueReconnect();
  };
  connection.on('open', () => {
    clearTimeout(connecting);
    connectionStatus = 'Room found. Enter your name to join.';
    announceStudent();
    render();
  });
  connection.on('data', message => {
    if (hostConnection !== connection || message?.type !== 'state') return;
    admitted = true;
    clearTimeout(registrationTimer);
    connectionStatus = 'Connected';
    snapshot = message;
    if (message.submitted) student.pending = false;
    write(playerKey, student);
    sendPending();
    render();
  });
  connection.on('close', down);
  connection.on('error', down);
}

function receiveStudent(connection, data) {
  if (!data || typeof data !== 'object') return;
  if (data.action === 'hello' && typeof data.id === 'string' && /^[a-f0-9]{18}$/.test(data.id)) {
    const name = typeof data.name === 'string' ? data.name.trim().slice(0, 60) : '';
    if (!name) return;
    pendingJoins.delete(connection);
    const previous = clients.get(data.id);
    if (previous && previous !== connection) previous.close();
    clients.set(data.id, connection);
    room.players[data.id] ||= { name, answers: {}, rules: null, grades: ['', '', ''] };
    saveRoom();
    return;
  }
  const entry = [...clients].find(([, current]) => current === connection);
  if (!entry) return;
  const player = room.players[entry[0]];
  if (data.action === 'answer' && room.stage === 'question' && data.round === room.round && Date.now() < room.deadline
      && Number.isInteger(data.choice) && data.choice >= 0 && data.choice < questions[room.round][1].length
      && player.answers[room.round] === undefined) {
    player.answers[room.round] = data.choice;
    saveRoom();
  }
  if (data.action === 'write' && exitOpen() && !player.rules && Array.isArray(data.rules) && data.rules.length === 2
      && data.rules.every(rule => typeof rule === 'string' && rule.trim() && rule.length <= 280)) {
    player.rules = data.rules.map(rule => rule.trim());
    saveRoom();
  }
}

function playerState(id) {
  const player = room.players[id];
  const message = { type: 'state', stage: exitOpen() ? 'write' : room.stage, round: room.round, deadline: room.deadline, paused: room.cursor != null,
    correctCount: quizScore(player), total: room.shown.length, submitted: Boolean(player.rules), choice: player.answers[room.round] ?? null };
  if (room.stage === 'question' || room.stage === 'review') {
    const [prompt, options, correct, feedback] = questions[room.round];
    Object.assign(message, { prompt, options });
    if (room.stage === 'review' || message.choice !== null) Object.assign(message, { correct, feedback });
  }
  return message;
}

function saveRoom() {
  if (!relay) startRelay();
  else relay.pump();
  write(stateKey, room);
  for (const [id, connection] of clients) {
    if (connection.open) connection.send(playerState(id));
  }
  render();
}

function nextRound() {
  room.round += 1;
  room.stage = 'question';
  room.deadline = room.oral ? 0 : Date.now() + 25000;
  room.shown.push(room.round);
}

const classScore = () => room.shown.filter(i => room.votes?.[i] === questions[i][2]).length;
function recordedScore(player) {
  if (!player.manual) return quizScore(player);
  return room.oral ? classScore() : player.quizCorrect ?? null;
}
function marks(player) {
  const writing = player.grades.every(g => g !== '') ? player.grades.reduce((a, g) => a + Number(g), 0) : null;
  const correct = recordedScore(player);
  const final = writing === null || (room.shown.length && correct === null) ? null :
    room.shown.length ? Math.round((4 * correct / room.shown.length + .6 * writing) * 10) / 10 : writing;
  return { writing, final };
}
const exitOpen = () => ['write', 'results'].includes(room.stage);
function frame() {
  return { stage: room.stage, slide: room.slide, round: room.round, oral: !!room.oral };
}
function act(action, payload) {
  lastTeacherAction = Date.now();
  if (room.history?.[room.cursor]?.stage === 'mode' && ['devices','oral'].includes(action)) {
    if (!!room.oral === (action === 'oral')) {
      room.cursor = null;
      if (room.remaining) room.deadline = Date.now() + room.remaining;
      delete room.remaining;
      saveRoom();
      return;
    }
    if ((room.shown.length || Object.keys(room.players).length) && !confirmRestart()) return;
    act('restart');
  }
  const before = frame();
  room.history ||= [];
  if (action === 'back' || (action === 'next' && room.cursor != null)) {
    const current = room.cursor ?? room.history.length;
    const target = current + (action === 'back' ? -1 : 1);
    if (target < 0) return;
    if (room.cursor == null && room.deadline) {
      room.remaining = Math.max(1, room.deadline - Date.now());
      room.deadline = 0;
    }
    room.cursor = target < room.history.length ? target : null;
    if (room.cursor == null && room.remaining) {
      room.deadline = Date.now() + room.remaining;
      delete room.remaining;
    }
    saveRoom();
    return;
  }
  if (room.cursor != null && !['grade','manual','reset','restart'].includes(action)) return;
  if (room.stage === 'mode' && ['devices','oral'].includes(action)) {
    room.oral = action === 'oral';
    if (room.oral) nextRound();
    else room.stage = 'lobby';
  }
  if (action === 'vote' && room.oral && room.stage === 'question' && Number.isInteger(payload) && payload >= 0 && payload < 4) {
    room.votes ||= {};
    room.votes[room.round] = payload;
  }
  if (action === 'next') {
    if (room.stage === 'lesson') {
      if (room.slide < slides.length - 1) room.slide += 1;
      else room.stage = 'mode';
    } else if (room.stage === 'lobby' || (room.stage === 'review' && room.round < questions.length - 1)) nextRound();
    else if (room.stage === 'review') room.stage = 'podium';
    else if (room.stage === 'podium') room.stage = 'write';
    else if (room.stage === 'write') room.stage = 'results';
    else if (room.stage === 'question') {
      room.stage = 'review';
      room.deadline = 0;
    }
  }

  if (action === 'lobby' && room.stage === 'lesson') room.stage = 'mode';
  if (action === 'finish' && ['lobby', 'question', 'review'].includes(room.stage)) {
    room.stage = 'podium';
    room.deadline = 0;
  }
  if (action === 'grade') {
    const row = room.players[payload.id];
    if (row?.rules) row.grades[payload.index] = payload.value;
  }
  if (action === 'manual') {
    room.players[uid()] = { name: payload.name, rules: payload.rules, answers: {}, quizCorrect: payload.quizCorrect ?? null, grades: ['', '', ''], manual: true };
  }
  const restarting = action === 'restart' || action === 'reset';
  if (restarting) {
    const lessonHistory = room.history.filter(screen => screen.stage === 'lesson');
    if (before.stage === 'lesson') lessonHistory.push(before);
    clearTimeout(reconnectTimer);
    relay?.stop(); relay = null; relayRoom = null; directOnly = false; relayStatus = ''; onlineStudents = []; lastRoster = '';
    peer?.destroy();
    clients.clear();
    pendingJoins.clear();
    room = freshRoom();
    if (action === 'restart') {
      room.stage = 'mode';
      room.slide = before.slide;
      room.history = lessonHistory;
    }
    connectionStatus = 'Connecting…';
    startTransport();
  }
  room.history ||= [];
  if (!restarting && (before.stage !== room.stage || before.slide !== room.slide || before.round !== room.round)) room.history.push(before);
  saveRoom();
}

function sendAction(action, payload) {
  if (dashboard) write(commandKey, { id: room.id, action, payload, stamp: uid() });
  else act(action, payload);
}

const counts = (round = room.round) => {
  const totals = questions[round][1].map(() => 0);
  for (const player of Object.values(room.players)) {
    const choice = player.answers[round];
    if (choice !== undefined) totals[choice] += 1;
  }
  return totals;
};
const connected = () => clients.size + onlineStudents.length;
const answerCount = () => counts().reduce((sum, n) => sum + n, 0);

function projection() {
  const view = room.history?.[room.cursor] || room;
  if (view.stage === 'mode') {
    app.dataset.projected = '';
    app.innerHTML = '<section class="board quiz"><p class="eyebrow">Class challenge</p><h1>How will we play?</h1><ol class="options modes"><li><b>1</b><span><button class="mode-pick" data-action="devices">On your device</button><br><small>Scan, choose, and send two rules.</small></span></li><li><b>2</b><span><button class="mode-pick" data-action="oral">Out loud</button><br><small>Say a letter, explain it, then speak two rules.</small></span></li></ol><button id="restart-game" type="button"><span aria-hidden="true">↻</span> Restart quiz</button></section>';
    return;
  }
  if (view.stage === 'lesson') {
    const [label, title, body] = slides[view.slide];
    const displayKey = 'slide:' + view.slide;
    if (app.dataset.projected === displayKey) return;
    app.dataset.projected = displayKey;
    app.innerHTML = '<section class="board chalk">' + headings(label, title) + body + '<div class="folio">' + (view.slide + 1) + ' / ' + slides.length + '</div></section>';
    return;
  }
  app.dataset.projected = '';
  if (view.stage === 'lobby') {
    const link = new URL(url.pathname, url.origin);
    if (!relayRoom && !directOnly) {
      app.innerHTML = '<section class="board">' + headings('Class challenge', 'Opening the room…', relayStatus || 'Preparing the student link.') + '</section>';
      return;
    }
    link.searchParams.set('join', relayRoom || room.id);
    if (relayRoom) link.searchParams.set('via', 'https');
    const pending = [...pendingJoins].filter(connection => connection.open).length;
    const roster = [...clients.keys(), ...onlineStudents].map(id => escape(room.players[id].name)).join(' · ');
    app.innerHTML = '<section class="board join-board"><div>' + headings('Class challenge', 'Scan to join.', 'Enter your name on your phone. Use the same page for the exit ticket.')
      + '<p class="count">' + connected() + ' connected</p>'
      + (roster ? '<p class="lobby-roster">' + roster + '</p>' : '')
      + (pending ? '<p class="quiet">' + pending + (pending === 1 ? ' device entering a name' : ' devices entering names') + '</p>' : '')
      + '<a class="join-link" href="' + escape(link.href) + '" target="_blank" rel="noopener">Open or copy the join link</a>'
      + '<p class="quiet">' + escape(relayRoom ? relayStatus : connectionStatus === 'Room ready' && directOnly ? 'Room ready · Direct connection' : connectionStatus) + '</p></div><div id="qr" class="qr" aria-label="Room QR code"></div></section>';
    if (window.QRCode) new window.QRCode(document.querySelector('#qr'), { text: link.href, width: 280, height: 280, correctLevel: window.QRCode.CorrectLevel.M });
    return;
  }
  if (view.stage === 'question' || view.stage === 'review') {
    const [prompt, answers, correct, feedback] = questions[view.round];
    const review = view.stage === 'review';
    const totals = counts(view.round);
    const choices = answers.map((answer, i) => '<li class="' + (review && i === correct ? 'correct' : '') + (view.oral && room.votes?.[view.round] === i ? ' picked' : '') + '"><b>' + option(i) + '</b><span>' + answer +
      '</span>' + (review ? (i === correct ? '<strong>✓</strong>' : '') + (view.oral ? '' : '<small>' + totals[i] + '</small>') : '') + '</li>').join('');
    app.innerHTML = '<section class="board quiz">' + headings(review ? 'Review · ' + (view.round + 1) : 'Question ' + (view.round + 1), prompt)
      + '<ol class="options">' + choices + '</ol>' + (review ? '<p class="explain">' + feedback + '</p><p class="quiet">' + (view.oral ? 'Explain why this answer works.' : totals[correct] + ' of ' + totals.reduce((a,b)=>a+b,0) + ' answers correct') + '</p>'
      : '<p class="quiet">' + (view.oral ? 'Say A, B, C or D. Give one reason.' : totals.reduce((a,b)=>a+b,0) + ' answered · <span data-clock></span>') + '</p>') + '</section>';
    return;
  }
  if (view.stage === 'results') {
    teacherView(true);
    return;
  }
  if (view.stage === 'podium') {
    const ranked = Object.values(room.players).filter(p => !p.manual).sort((a,b) => quizScore(b) - quizScore(a));
    let rank = 0;
    const places = [];
    for (let i = 0; i < ranked.length; i++) {
      const score = quizScore(ranked[i]);
      if (!i || score !== quizScore(ranked[i-1])) rank = i + 1;
      if (rank > 3) break;
      places.push('<li data-place="'+rank+'"><b>#'+rank+'</b><strong>'+escape(ranked[i].name)+'</strong><span>'+score+' / '+room.shown.length+'</span></li>');
    }
    const result = view.oral ? '<p class="sentence">Class score · '+classScore()+' / '+room.shown.length+'</p>'
      : places.length ? '<ol class="podium-list">'+places.join('')+'</ol>' : '<p>No individual scores this round.</p>';
    app.innerHTML = '<section class="board quiz podium">'+headings('Quiz complete', view.oral ? 'Class result' : 'Quiz podium')+result+'</section>';
    return;
  }
  if (view.oral) {
    const score = room.shown.filter(i => room.votes?.[i] === questions[i][2]).length;
    app.innerHTML = '<section class="board chalk">' + headings('Spoken exit ticket', 'Say two rules.', 'Choose one device, game or habit. Take a moment to think, then say your name and both rules aloud.') + '<p class="sentence"><span class="condition">If or when + present simple,</span> <span class="result">present simple.</span></p><p>Class quiz score · ' + score + '/' + room.shown.length + '</p></section>';
    return;
  }
  const topScore = Math.max(0, ...Object.values(room.players).map(quizScore));
  const recap = room.shown.length ? '<p class="quiet">Quiz complete · Top score ' + topScore + '/' + room.shown.length + '</p>' : '';
  app.innerHTML = '<section class="board chalk">' + headings('Exit ticket', 'Write two rules.', 'Choose a game, a device or a habit. Write two zero conditional rules in your own words.')
    + '<div class="grammar"><div class="condition">If or when + present simple</div><div class="result">Present simple</div></div>'
    + '<p>Read both rules once. Send them on the same page you used to join.</p>'
    + '<p class="count">' + Object.values(room.players).filter(p => p.rules).length + ' submitted</p>' + recap + '</section>';
}

function answerFeedback(state) {
  const missed = state.choice == null;
  const right = state.choice === state.correct;
  const title = missed ? 'No answer submitted' : right ? 'Correct answer' : 'Incorrect answer';
  const answerLine = (label, i) => '<div><dt>' + label + '</dt><dd>' + option(i) + ' · ' + escape(state.options[i]) + '</dd></div>';
  return '<article class="answer-feedback ' + (missed ? 'missed' : right ? 'right' : 'wrong') + '" aria-live="polite">'
    + '<p class="eyebrow">Question ' + (state.round + 1) + '</p><h1>' + title + '</h1>'
    + '<p class="feedback-prompt">' + escape(state.prompt) + '</p><dl>'
    + (!missed && !right ? answerLine('Your answer', state.choice) : '')
    + answerLine(right ? 'Your answer' : 'Correct answer', state.correct)
    + '<div><dt>Why?</dt><dd>' + escape(state.feedback) + '</dd></div></dl></article>';
}

function studentView() {
  // Preserve the open form and focus while reconnecting or receiving duplicate state.
  const nextView = !student.name ? 'join' : admitted ? snapshot.stage : 'waiting';
  const signature = JSON.stringify([nextView, snapshot?.round, snapshot?.choice, snapshot?.submitted, snapshot?.correctCount, snapshot?.paused, student.answer, student.pending]);
  const status = document.querySelector('#connection');
  if (status && signature === app.dataset.view) {
    status.textContent = connectionStatus;
    return;
  }
  app.dataset.view = signature;
  let content;
  if (!student.name) {
    content = headings('Zero Conditional Lab', 'Join the class.') + '<form id="enroll"><label>Your name<input name="name" maxlength="60" required autocomplete="nickname"></label><button class="primary">Join</button></form>';
  } else if (nextView === 'review' || (nextView === 'question' && snapshot.choice != null && Number.isInteger(snapshot.correct))) {
    content = answerFeedback(snapshot);
  } else if (nextView === 'question') {
    const selected = snapshot.choice ?? (student.answer?.round === snapshot.round ? student.answer.choice : undefined);
    content = headings('Question ' + (snapshot.round + 1), snapshot.prompt) + '<div class="student-options">' + snapshot.options.map((answer, i) =>
      '<button data-choice="' + i + '" ' + (selected !== undefined ? 'disabled' : '') + ' class="' + (i === selected ? 'chosen' : '') + '"><b>' + option(i) + '</b> ' + answer + '</button>').join('')
      + '</div><p class="quiet" data-clock></p><p>' + (snapshot.choice != null ? 'Answer received.' : selected !== undefined ? 'Sending answer…' : 'Choose one answer.') + '</p>';
  } else if (nextView === 'podium') {
    content = headings('Quiz complete', 'Your score · ' + snapshot.correctCount + '/' + snapshot.total, 'Look at the podium. Your exit ticket opens next.');
  } else if (nextView === 'write') {
    content = snapshot.submitted ? headings('Exit ticket', 'Rules received.', 'Your teacher can see both rules.') :
      headings('Exit ticket', 'Write two rules.', 'Use if or when. Use the present simple on both sides.')
      + (snapshot.total ? '<p>Your quiz score · ' + snapshot.correctCount + '/' + snapshot.total + '</p>' : '')
      + '<form id="rules"><label>Name<input readonly value="' + escape(student.name) + '"></label>'
      + student.drafts.map((value, i) => '<label>Rule ' + (i + 1) + '<textarea data-draft="' + i + '" required maxlength="280" rows="3">' + escape(value) + '</textarea></label>').join('')
      + '<button class="primary"' + (student.pending ? ' disabled' : '') + '>' + (student.pending ? 'Sending…' : 'Send both rules') + '</button></form>';
  } else if (nextView === 'waiting') {
    content = headings('Joining class', 'Waiting for confirmation', 'Keep this page open until your name appears on the teacher’s screen.');
  } else content = headings('You’re in', 'Hi, ' + escape(student.name) + '.', 'Keep this page open. The first question will appear here.');
  app.innerHTML = '<section class="phone"><p id="connection" role="status">' + escape(connectionStatus) + '</p>' + content + '</section>';
  if (snapshot?.paused && nextView === 'question' && snapshot.choice == null) {
    app.querySelectorAll('[data-choice]').forEach(button => { button.disabled = true; });
    app.insertAdjacentHTML('beforeend','<p class="phone">Question paused while the class looks back.</p>');
  }
  updateClock();
}

const writingCriteria = [
  {
    name: 'Present-simple verbs',
    prompt: 'Check the verb in each condition and each result. Count one point for each correct form across the two rules.',
    levels: [[0, 'No correct verbs'], [1, 'One correct verb'], [2, 'Two correct verbs'], [3, 'Three correct verbs'], [4, 'All four verbs correct']]
  },
  {
    name: 'Condition and result',
    prompt: 'A complete rule links a condition to a result with if or when. A partial rule has a recognizable link but an incomplete clause.',
    levels: [[0, 'Neither rule shows a link'], [0.5, 'One partial link'], [1, 'Two partial links'], [1.5, 'One complete link'], [2, 'One complete and one partial link'], [3, 'Two complete links']]
  },
  {
    name: 'Meaning of each rule',
    prompt: 'Does the same condition regularly lead to this result? Count a partial rule when a recurring pattern is suggested but unclear.',
    levels: [[0, 'Neither describes a recurring result'], [0.5, 'One unclear pattern'], [1, 'Two unclear patterns'], [1.5, 'One clear pattern'], [2, 'One clear and one unclear pattern'], [3, 'Two clear patterns']]
  }
];

function criterionHeader({ name, prompt, levels }) {
  return '<th scope="col"><details class="column-guide"><summary>' + name + ' /' + levels[levels.length-1][0]
    + '</summary><p>' + prompt + '</p><dl>' + levels.map(([value, label]) => '<dt>' + value + '</dt><dd>' + label + '</dd>').join('')
    + '</dl></details></th>';
}
function teacherView(resultsOnly = false) {
  if (!room) {
    app.innerHTML = '<section class="desk">' + headings('Teacher dashboard', 'Open the lesson first.') + '<a href="./index.html">Open projection</a></section>';
    return;
  }
  const lookingBack = room.cursor != null;
  const active = room.stage === 'question' && !room.oral && !lookingBack;
  const lastReview = room.stage === 'review' && room.round + 1 === questions.length;
  const nextLabel = lookingBack ? 'Forward' : { mode: 'Choose a mode', lesson: 'Next slide', lobby: 'Start quiz', question: 'Reveal answer', review: lastReview ? 'Show podium' : 'Next question', podium: 'Open exit ticket', write: 'View gradebook', results: 'Gradebook open' }[room.stage];
  const rows = Object.entries(room.players).map(([id, player]) => {
    const quiz = recordedScore(player);
    const selects = writingCriteria.map(({name, levels}, i) => '<td><label class="score-select"><span aria-hidden="true">' + (player.grades[i] === '' ? 'Score' : escape(player.grades[i])) + ' ▾</span>'
      + '<select aria-label="' + name + ' for ' + escape(player.name) + '" data-player="' + id + '" data-grade="' + i + '"'
      + (!player.rules ? ' disabled' : '') + '><option value="">Choose a score</option>' + levels.map(([value, label]) => '<option value="' + value + '"'
      + (String(value) === String(player.grades[i]) ? ' selected' : '') + '>' + value + ' · ' + label + '</option>').join('') + '</select></label></td>').join('');
    const { writing, final } = marks(player);
    return '<tr><th scope="row">' + escape(player.name) + '</th><td>' + (quiz === null ? '—' : quiz + '/' + room.shown.length) + '</td>'
      + [0,1].map(i => '<td>' + (player.rules ? escape(player.rules[i]) : 'Awaiting rule') + '</td>').join('')
      + selects + '<td>' + (writing ?? '—') + '</td><td><strong>' + (final === null ? '—' : final+'/10') + '</strong></td></tr>';
  }).join('');
  const openGuides = [...app.querySelectorAll('.column-guide')].map(guide => guide.open);
  const manual = document.querySelector('#manual');
  app.innerHTML = '<section class="desk' + (resultsOnly ? ' gradebook' : '') + '">' + (resultsOnly ? '' : headings('Teacher dashboard', 'Zero Conditional Lab'))
    + (resultsOnly ? '' : (
    '<div class="controls"><button data-action="back"' + ((room.cursor ?? room.history?.length ?? 0) > 0 ? '' : ' disabled') + '>Previous</button>'
    + '<button data-action="next" class="primary"' + (!lookingBack && ['mode','results'].includes(room.stage) ? ' disabled' : '') + '>'
    + nextLabel + '</button><button data-action="lobby"' + (room.stage === 'lesson' ? '' : ' disabled') + '>Choose quiz mode</button>'
    + ((room.stage === 'mode' && !lookingBack || room.history?.[room.cursor]?.stage === 'mode') ? '<button data-action="devices">Play with devices</button><button data-action="oral">Play out loud</button>' : '')
    + (room.oral && room.stage === 'question' && !lookingBack ? ['A','B','C','D'].map((l,i)=>'<button data-vote="'+i+'">Record '+l+'</button>').join('') : '')
    + '<button data-action="finish"' + (!lookingBack && ['review', 'question', 'lobby'].includes(room.stage) ? '' : ' disabled') + '>Finish quiz · E</button>'
    + '<button data-action="csv">Download CSV</button><button data-action="reset">New class</button></div>'
    + '<p class="quiet">' + Object.keys(room.players).length + ' joined · ' + room.shown.length + '/20 questions shown'
    + (active ? ' · <span data-clock></span>' : '') + '</p>'
    + '<details><summary>30-minute teaching plan</summary>'
    + '<p><b>0–10 minutes.</b> Read the goal and rubric. Ask students to predict the paint color and name both verb tenses. Have someone move the condition and explain the comma. On the second ticket scan, ask what changed before revealing the stamp.</p>'
    + '<p><b>10–20 minutes.</b> Share the join link in Teams. Use around 8 questions. Invite one student per round to explain an option and advance when the class is ready.</p>'
    + '<p><b>20–30 minutes.</b> Open the exit ticket. Give students time to write independently. Invite two students by name, including someone who has not spoken, and let them share in chat or aloud. Score one sample and have the class revise before submitting.</p>'
    + '<p>On the board, arrows or Space advance, T opens this dashboard, Q opens the mode choice. Press 1 for devices or 2 for spoken play. In spoken play, A–D records the class answer and the right arrow reveals feedback, E ends the quiz and shows the podium. Advance once for the exit ticket and again for the gradebook, and F toggles full screen. If someone cannot join, use Teams chat for answers and record their exit ticket here.</p></details>'))
    + '<div class="table-wrap"><table class="marks-table"><caption>Class gradebook' + (resultsOnly && dashboard ? '<span class="table-actions"><button data-action="back">Previous</button><button data-action="csv">Download CSV</button></span>' : '') + '</caption><thead><tr><th scope="col">Student</th>'
    + '<th scope="col">Quiz<small>Correct / asked · ' + (room.shown.length ? '40%' : 'skipped') + '</small></th><th scope="col">First rule</th><th scope="col">Second rule</th>'
    + writingCriteria.map(criterionHeader).join('') + '<th scope="col">Writing /10<small>' + (room.shown.length ? '60%' : '100%') + '</small></th><th scope="col">Final /10</th></tr></thead><tbody>'
    + (rows || '<tr><td colspan="9">No student submissions yet.</td></tr>') + '</tbody>'
    + (resultsOnly && (room.oral || dashboard) ? '<tfoot><tr><td colspan="9" id="manual-slot"></td></tr></tfoot>' : '')
    + '</table></div>' + (resultsOnly ? '' : '<div id="manual-slot"></div>') + '</section>';
  app.querySelectorAll('.column-guide').forEach((guide, i) => { guide.open = !!openGuides[i]; });
  const slot = document.querySelector('#manual-slot');
  if (!slot) return;
  if (manual && manual.dataset.session === room.id && Boolean(manual.querySelector('[name=correct]')) === Boolean(!room.oral && room.shown.length)) {
    slot.append(manual);
    const correct = manual.querySelector('[name=correct]');
    if (correct) { correct.max = room.shown.length; correct.previousSibling.textContent = 'Quiz answers correct (out of '+room.shown.length+')'; }
  }
  else slot.innerHTML = '<details id="manual" data-session="'+room.id+'"><summary>Add a student’s rules</summary><form id="manual-form">'
    + '<label>Name<input name="name" required maxlength="60"></label>'
    + (!room.oral && room.shown.length ? '<label>Quiz answers correct (out of '+room.shown.length+')<input type="number" name="correct" required min="0" max="'+room.shown.length+'"></label>' : '')
    + '<label>First rule<textarea name="first" required maxlength="280"></textarea></label>'
    + '<label>Second rule<textarea name="second" required maxlength="280"></textarea></label><button class="primary">Add submission</button></form></details>';
}

function render() {
  if (join) studentView();
  else if (dashboard) teacherView(room?.stage === 'results' && room.cursor == null);
  else projection();
  updateClock();
}

function updateClock() {
  const current = join ? snapshot : room;
  if (current?.stage !== 'question' || !current.deadline || (!join && room.cursor != null)) return;
  const left = Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000));
  document.querySelectorAll('[data-clock]').forEach(el => {
    el.textContent = left + 's';
  });
  if (join && current.stage === 'question' && left === 0) {
    document.querySelectorAll('[data-choice]').forEach(button => { button.disabled = true; });
  }
  if (!join && !dashboard && current.stage === 'question' && Date.now() >= current.deadline) act('next');
}

function downloadCsv() {
  const rows = [['Name', 'Quiz correct', 'Questions shown', 'Rule 1', 'Rule 2', 'Present-simple verbs /4', 'Condition and result /3', 'Meaning of each rule /3', 'Writing /10', 'Final /10']];
  for (const player of Object.values(room.players)) {
    const { writing, final } = marks(player);
    rows.push([player.name, recordedScore(player) ?? '', room.shown.length, ...(player.rules || ['', '']), ...player.grades, writing ?? '', final ?? '']);
  }
  const csv = rows.map(row => row.map(cell => {
    const text = String(cell);
    const value = /^[\s]*[=+@-]/.test(text) ? "'" + text : text;
    return '"' + value.replaceAll('"', '""') + '"';
  }).join(',')).join('\r\n');
  const anchor = document.createElement('a');
  const file = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  anchor.href = file;
  anchor.download = 'zero-conditional-exit-tickets.csv';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(file), 1000);
}

function openTeacher() {
  const link = new URL(url.pathname, url.origin);
  link.searchParams.set('teacher', '1');
  window.open(link.href, '_blank', 'noopener,popup,width=1180,height=810');
}

document.addEventListener('keydown', event => {
  if (event.target.closest('input, select, textarea, [contenteditable=true]')) return;
  if (join || dashboard || event.repeat || event.ctrlKey || event.metaKey || event.altKey || (['A', 'BUTTON'].includes(event.target.tagName) && ['Enter',' '].includes(event.key))) return;
  if (['1','2'].includes(event.key)) act(event.key === '1' ? 'devices' : 'oral');
  if (room.oral && room.stage === 'question' && /^[a-d]$/i.test(event.key)) act('vote', event.key.toUpperCase().charCodeAt(0)-65);
  if (['ArrowRight', 'PageDown', ' '].includes(event.key)) { event.preventDefault(); act('next'); }
  if (['ArrowLeft', 'PageUp'].includes(event.key)) { event.preventDefault(); act('back'); }
  if (event.key.toLowerCase() === 't') openTeacher();
  if (event.key.toLowerCase() === 'q' && room.stage === 'lesson') act('lobby');
  if (event.key.toLowerCase() === 'e') act('finish');
  if (event.key.toLowerCase() === 'f') {
    const promise = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    promise?.catch(() => {});
  }
});

function confirmRestart() {
  return window.confirm('Restart the quiz and clear this round’s answers and grades? Device players will need the new join code.');
}

app.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.id === 'restart-game') {
    if (confirmRestart()) act('restart');
    return;
  }
  if (button.hasAttribute('data-choice') && snapshot?.stage === 'question' && Date.now() < snapshot.deadline) {
    student.answer = { round: snapshot.round, choice: Number(button.dataset.choice) };
    write(playerKey, student);
    sendPending();
    render();
  }
  if (dashboard && button.hasAttribute('data-vote')) sendAction('vote', Number(button.dataset.vote));
  const action = button.dataset.action;
  if (!action || join) return;
  if (action === 'csv') downloadCsv();
  else if (action !== 'reset' || window.confirm('Start a fresh class? Download any grades you want to keep first.')) sendAction(action);
});

app.addEventListener('submit', event => {
  event.preventDefault();
  const values = new FormData(event.target);
  if (event.target.id === 'enroll') {
    student.name = String(values.get('name')).trim();
    if (!student.name) return;
    write(playerKey, student);
    announceStudent();
    render();
  }
  if (event.target.id === 'rules' && student.drafts.every(text => text.trim())) {
    student.pending = true;
    write(playerKey, student);
    sendPending();
    render();
  }
  if (event.target.id === 'manual-form' && !join) {
    const [name, first, second] = ['name', 'first', 'second'].map(field => String(values.get(field)).trim());
    if (name && first && second) {
      sendAction('manual', { name, rules: [first, second], quizCorrect: values.has('correct') ? Number(values.get('correct')) : null });
      event.target.reset();
    }
  }
});

app.addEventListener('input', event => {
  if (!event.target.hasAttribute('data-draft')) return;
  student.drafts[Number(event.target.dataset.draft)] = event.target.value;
  write(playerKey, student);
});
app.addEventListener('change', event => {
  if (!join && event.target.hasAttribute('data-grade')) {
    sendAction('grade', { id: event.target.dataset.player, index: Number(event.target.dataset.grade), value: event.target.value });
  }
});
window.addEventListener('storage', event => {
  if (dashboard && event.key === stateKey) {
    room = read(stateKey, null);
    render();
  }
  if (!join && !dashboard && event.key === commandKey) {
    const command = read(commandKey, null);
    if (command?.id === room.id) act(command.action, command.payload);
  }
});
window.addEventListener('online', () => { relay?.pump(); if (!relayStudent) queueReconnect(); });
setInterval(updateClock, 250);
if (join) startTransport();
else if (!dashboard) {
  room ||= freshRoom();
  if (!room.history) {
    // Restore navigation for classes saved with the previous version.
    room.history = Array.from({length:room.slide}, (_,slide) => ({stage:'lesson',slide,round:-1}));
    if (room.stage !== 'lesson') {
      room.history.push({stage:'lesson',slide:room.slide,round:-1}, {stage:'mode'});
      if (room.stage !== 'lobby') room.history.push({stage:'lobby'});
      for (const round of room.shown) {
        if (round < room.round || room.stage !== 'question') room.history.push({stage:'question',round});
        if (round < room.round || room.stage === 'write') room.history.push({stage:'review',round});
      }
    }
  }
  saveRoom();
  startTransport();
}
render();
