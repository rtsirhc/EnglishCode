import { TEAMS, POWER_LIST, createSyncBus } from './sync.js';
import { GRADE_BANKS, pickQuestion } from './questions.js';
import { audio } from './audio.js';

class EngineerConsole {
  constructor() {
    this.grade = 1;
    this.activeTeam = 0; // 0..3 rotating turn for Power Engineers
    this.selectedTarget = null; // null = auto-target leader/rival
    this.usedQuestions = new Set();
    this.currentQ = null;
    this.answeredCorrectly = false;
    this.liveState = null;

    this.sync = createSyncBus((msg) => this.onSync(msg));
    this.bindUI();

    const snap = this.sync.readLastSnapshot();
    if (snap) {
      this.liveState = snap;
      if (snap.grade) this.grade = snap.grade;
    }
    this.sync.send({ type: 'REQUEST_SNAPSHOT' });

    this.loadNextQuestion();
    this.renderAll();
  }

  bindUI() {
    document.querySelectorAll('[data-grade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.click();
        this.grade = Number(btn.dataset.grade);
        this.usedQuestions.clear();
        this.sync.send({ type: 'SET_GRADE', grade: this.grade });
        this.loadNextQuestion();
        this.renderAll();
      });
    });

    document.getElementById('btn-console-pit').addEventListener('click', () => {
      audio.click();
      this.sync.send({ type: 'TRIGGER_PIT_STOP' });
    });

    document.getElementById('btn-console-next').addEventListener('click', () => {
      audio.click();
      this.advanceTurnAndQuestion();
    });

    document.getElementById('btn-console-skip').addEventListener('click', () => {
      audio.click();
      this.loadNextQuestion();
      this.renderQuestion();
    });

    document.getElementById('btn-free-power').addEventListener('click', () => {
      audio.click();
      this.answeredCorrectly = true;
      this.renderQuestion();
    });

    // Teacher hotkeys on TV 2
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
        this.activeTeam = Number(e.code.slice(5)) - 1;
        audio.click();
        this.renderTeams();
        this.renderPowerLauncher();
      } else if (e.code === 'KeyA' && !this.answeredCorrectly) {
        this.selectOption(0);
      } else if (e.code === 'KeyB' && !this.answeredCorrectly) {
        this.selectOption(1);
      } else if (e.code === 'KeyC' && !this.answeredCorrectly) {
        this.selectOption(2);
      } else if (e.code === 'KeyN' || e.code === 'ArrowRight') {
        this.advanceTurnAndQuestion();
      } else if (e.code === 'KeyP') {
        this.sync.send({ type: 'TRIGGER_PIT_STOP' });
      }
    });
  }

  onSync(msg) {
    if (msg.type === 'STATE_SNAPSHOT' && msg.state) {
      const prevGrade = this.grade;
      this.liveState = msg.state;
      if (msg.state.grade && msg.state.grade !== prevGrade) {
        this.grade = msg.state.grade;
        this.usedQuestions.clear();
        this.loadNextQuestion();
      }
      this.renderStatus();
      this.renderTeams();
      this.renderPitPanel();
    }
  }

  loadNextQuestion() {
    this.currentQ = pickQuestion(this.grade, this.usedQuestions);
    this.answeredCorrectly = false;
    this.lastPickedIdx = null;
    this.renderQuestion();
  }

  advanceTurnAndQuestion() {
    this.activeTeam = (this.activeTeam + 1) % 4;
    this.selectedTarget = null;
    this.loadNextQuestion();
    this.renderTeams();
    this.renderPowerLauncher();
  }

  selectOption(idx) {
    if (!this.currentQ || this.answeredCorrectly) return;
    this.lastPickedIdx = idx;
    if (idx === this.currentQ.answer) {
      this.answeredCorrectly = true;
      audio.shield();

      // If TV 1 is currently in PIT STOP, answering correctly lets Engineers instantly finish tires!
      if (this.liveState?.phase === 'pitstop') {
        this.sync.send({ type: 'ENGINEER_PIT_BOOST', teamId: this.activeTeam });
      }
    } else {
      audio.bump();
    }
    this.renderQuestion();
  }

  firePower(powerId) {
    const team = TEAMS[this.activeTeam];
    this.sync.send({
      type: 'ENGINEER_POWER',
      fromTeam: team.id,
      powerId,
      targetTeam: this.selectedTarget,
    });
    audio.boost();
    this.advanceTurnAndQuestion();
  }

  renderAll() {
    document.querySelectorAll('[data-grade]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.grade) === this.grade);
    });
    this.renderStatus();
    this.renderTeams();
    this.renderPitPanel();
    this.renderQuestion();
  }

  renderStatus() {
    const el = document.getElementById('live-status-pill');
    const s = this.liveState;
    if (!s) {
      el.textContent = 'Waiting for TV 1 Arena...';
      return;
    }
    const mins = Math.floor((s.timeLeft || 0) / 60);
    const secs = String((s.timeLeft || 0) % 60).padStart(2, '0');
    const timeLabel = s.durationSec > 0 ? `${mins}:${secs}` : '∞';
    el.textContent = `${s.groupName || ''} · ${s.modeId?.toUpperCase()} · ${s.phase?.toUpperCase()} · ${timeLabel}`;
  }

  renderTeams() {
    const wrap = document.getElementById('team-strip');
    wrap.innerHTML = '';
    const cars = this.liveState?.cars || [];
    TEAMS.forEach((team, idx) => {
      const car = cars[idx];
      const card = document.createElement('div');
      card.className = `team-card ${idx === this.activeTeam ? 'active-turn' : ''}`;
      card.style.setProperty('--team-color', team.color);

      let status = 'Ready';
      if (car) {
        const flags = [];
        if (car.frozen) flags.push('❄️ FROZEN');
        if (car.reversed) flags.push('🔄 REVERSED');
        if (car.boosted) flags.push('⚡ BOOST');
        if (car.shielded) flags.push('🛡️ SHIELD');
        if (car.pitActive) flags.push(`🔧 PIT ${car.pitBolts}/4`);
        status = flags.length ? flags.join(' · ') : `${car.points} pts`;
      }

      card.innerHTML = `
        <div class="team-head">
          <span class="team-badge" style="background:${team.color}">[${idx + 1}] ${team.name}</span>
          <span class="team-turn-tag">${idx === this.activeTeam ? '★ ACTIVE TURN' : ''}</span>
        </div>
        <div class="team-meta">${status}</div>
      `;
      card.onclick = () => {
        audio.click();
        this.activeTeam = idx;
        this.selectedTarget = null;
        this.renderTeams();
        this.renderPowerLauncher();
      };
      wrap.appendChild(card);
    });
  }

  renderPitPanel() {
    const panel = document.getElementById('pit-panel');
    const grid = document.getElementById('pit-grid');
    const inPit = this.liveState?.phase === 'pitstop';
    panel.classList.toggle('hidden', !inPit);
    if (!inPit) return;

    const cars = this.liveState?.cars || [];
    grid.innerHTML = '';
    TEAMS.forEach((team, idx) => {
      const car = cars[idx] || { pitActive: true, pitBolts: 0 };
      const box = document.createElement('div');
      box.className = 'pit-team-box';
      box.style.borderColor = team.color;
      const tires = [0, 1, 2, 3].map((t) => (t < car.pitBolts ? '🛞' : '⚪')).join('');
      box.innerHTML = `
        <strong style="color:${team.color}">${team.name} ENGINEERS</strong>
        <div class="pit-tires">${tires}</div>
        <div class="pit-btn-row">
          <button class="btn-bolt" style="background:#ffc928;color:#051120" ${!car.pitActive ? 'disabled' : ''}>🔧 +1 Tire</button>
          <button class="btn-insta" style="background:#22e58a;color:#051120" ${!car.pitActive ? 'disabled' : ''}>⚡ Finish!</button>
        </div>
      `;
      box.querySelector('.btn-bolt').onclick = () => {
        audio.wrench();
        this.sync.send({ type: 'ENGINEER_PIT_BOLT', teamId: idx });
      };
      box.querySelector('.btn-insta').onclick = () => {
        audio.pitDone();
        this.sync.send({ type: 'ENGINEER_PIT_BOOST', teamId: idx });
      };
      grid.appendChild(box);
    });
  }

  renderQuestion() {
    const bank = GRADE_BANKS[this.grade] || GRADE_BANKS[1];
    const team = TEAMS[this.activeTeam];
    document.getElementById('q-meta-left').textContent = `${bank.label} · ${bank.topic}`;
    document.getElementById('q-meta-right').innerHTML = `ANSWERING: <span style="color:${team.color}">${team.name} ENGINEERS</span>`;

    const q = this.currentQ;
    document.getElementById('q-prompt').textContent = q.prompt;

    const litEl = document.getElementById('q-literal');
    if (q.literal) {
      litEl.textContent = q.literal;
      litEl.classList.remove('hidden');
    } else {
      litEl.classList.add('hidden');
    }

    const optWrap = document.getElementById('q-options');
    optWrap.innerHTML = '';
    const keys = ['A', 'B', 'C'];
    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className = 'opt-btn';
      if (this.answeredCorrectly && idx === q.answer) btn.classList.add('correct');
      if (this.lastPickedIdx === idx && idx !== q.answer) btn.classList.add('wrong');
      btn.innerHTML = `<span class="opt-key">${keys[idx]}</span><span>${opt}</span>`;
      btn.onclick = () => this.selectOption(idx);
      optWrap.appendChild(btn);
    });

    const fb = document.getElementById('q-feedback');
    if (this.answeredCorrectly) {
      fb.className = 'feedback-bar ok';
      fb.textContent = `✓ Correct! ${q.explain} — Choose a power to launch onto TV 1!`;
    } else if (this.lastPickedIdx !== null && this.lastPickedIdx !== q.answer) {
      fb.className = 'feedback-bar err';
      fb.textContent = `✗ Try again! Hint: ${q.explain}`;
    } else {
      fb.className = 'feedback-bar hidden';
    }

    this.renderPowerLauncher();
  }

  renderPowerLauncher() {
    const launcher = document.getElementById('power-launcher');
    launcher.classList.toggle('hidden', !this.answeredCorrectly);
    if (!this.answeredCorrectly) return;

    const team = TEAMS[this.activeTeam];
    document.getElementById('launcher-title').innerHTML =
      `⚡ POWER UNLOCKED FOR <span style="color:${team.color}">${team.name}</span> — Pick a power to fire LIVE!`;

    // Rival target selector
    const targetRow = document.getElementById('target-row');
    targetRow.innerHTML = '<span>Attack target (for Freeze / Reverse):</span>';

    const autoBtn = document.createElement('button');
    autoBtn.className = `target-btn ${this.selectedTarget === null ? 'active' : ''}`;
    autoBtn.textContent = '🎯 Auto (Leader)';
    autoBtn.onclick = () => {
      this.selectedTarget = null;
      this.renderPowerLauncher();
    };
    targetRow.appendChild(autoBtn);

    TEAMS.forEach((t) => {
      if (t.id === this.activeTeam) return;
      const btn = document.createElement('button');
      btn.className = `target-btn ${this.selectedTarget === t.id ? 'active' : ''}`;
      btn.style.borderColor = t.color;
      btn.style.color = t.color;
      btn.textContent = t.name;
      btn.onclick = () => {
        this.selectedTarget = t.id;
        this.renderPowerLauncher();
      };
      targetRow.appendChild(btn);
    });

    // 5 Power Buttons
    const pGrid = document.getElementById('power-grid');
    pGrid.innerHTML = '';
    POWER_LIST.forEach((p) => {
      const btn = document.createElement('button');
      btn.className = 'power-btn';
      btn.style.borderColor = p.color;
      btn.innerHTML = `
        <span class="p-ico">${p.icon}</span>
        <span class="p-name" style="color:${p.color}">${p.name}</span>
        <span class="p-desc">${p.short}</span>
      `;
      btn.onclick = () => this.firePower(p.id);
      pGrid.appendChild(btn);
    });
  }
}

new EngineerConsole();
