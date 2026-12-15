import { TEAMS, POWER_LIST, createSyncBus } from "./sync.js";
import {
  pickQuestion,
  pickWorkshop,
  getPitCallout,
  completeSentence,
} from "./questions.js";
import { audio } from "./audio.js";

const KEYS = [
  ["Q", "W", "E"],
  ["A", "S", "D"],
  ["J", "K", "L"],
  ["I", "O", "P"],
];
const CODE_MAP = new Map(
  KEYS.flatMap((keys, team) =>
    keys.map((key, choice) => [`Key${key}`, { team, choice }]),
  ),
);
const phases = {
  lobby: "DRIVERS VOTING",
  countdown: "GET READY",
  playing: "LIVE",
  pitstop: "PIT STOP · CHANGE TIRES",
  finished: "SWAP DRIVERS",
};

class EngineerConsole {
  constructor() {
    this.grade = 1;
    this.liveState = null;
    this.lastSeen = 0;
    this.pending = new Map();
    this.crews = TEAMS.map(() => ({
      used: new Set(),
      question: null,
      workshopData: null,
      spokenLine: "",
      charged: false,
      feedback: "",
      power: "boost",
      target: null,
      solved: 0,
      challenge: 0,
      workStep: 0,
      workshop: false,
      sequence: [0, 1, 2, 0],
    }));
    this.sync = createSyncBus((msg) => this.onSync(msg));
    this.buildCards();
    this.crews.forEach((_, i) => this.newQuestion(i));

    window.addEventListener("keydown", (e) => {
      if (e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.code === "KeyF") {
        e.preventDefault();
        this.toggleFullscreen();
        return;
      }
      const input = CODE_MAP.get(e.code);
      if (input) {
        e.preventDefault();
        this.answer(input.team, input.choice);
      }
    });
    document.getElementById("btn-console-pause").onclick = () =>
      this.sync.send({
        type: "CONTROL_ACTION",
        action: "pause",
        roundId: this.liveState?.roundId,
        paused: this.liveState?.paused,
      });
    document.getElementById("btn-console-pit").onclick = () =>
      this.sync.send({
        type: "TRIGGER_PIT_STOP",
        roundId: this.liveState?.roundId,
        phase: this.liveState?.phase,
      });
    document.getElementById("btn-console-fullscreen").onclick = () =>
      this.toggleFullscreen();
    document.addEventListener("fullscreenchange", () =>
      this.updateFullscreenLabel(),
    );
    this.updateFullscreenLabel();
    window.addEventListener("pointerdown", () => audio.unlock(), {
      once: true,
    });
    this.sync.send({ type: "REQUEST_SNAPSHOT" });
    setInterval(() => {
      this.sync.send({ type: "CONSOLE_HELLO" });
      if (!this.connected()) this.sync.send({ type: "REQUEST_SNAPSHOT" });
      for (const [id, pending] of this.pending) {
        if (Date.now() - pending.ts > 2400) {
          this.pending.delete(id);
          this.crews[pending.team].feedback =
            "No confirmation. Charge kept — try again.";
          this.renderCard(pending.team);
        }
      }
      this.renderStatus();
    }, 1000);
    if (new URLSearchParams(location.search).has("debug"))
      window.faroEngineers = this;
  }

  toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  updateFullscreenLabel() {
    const btn = document.getElementById("btn-console-fullscreen");
    if (btn)
      btn.textContent = document.fullscreenElement
        ? "✕ Exit full"
        : "⛶ Full screen";
  }

  _crewStorageKey(roundId) {
    return `faro-crew-state:${this.sync.room}:${roundId}`;
  }

  saveCrewState() {
    const roundId = this.liveState?.roundId;
    if (!roundId) return;
    try {
      sessionStorage.setItem(
        this._crewStorageKey(roundId),
        JSON.stringify(
          this.crews.map((c) => ({
            charged: c.charged,
            power: c.power,
            target: c.target,
            solved: c.solved,
            challenge: c.challenge,
            spokenLine: c.spokenLine,
          })),
        ),
      );
    } catch {
      // ignore storage errors
    }
  }

  restoreCrewState(roundId) {
    if (!roundId) return;
    try {
      const raw = sessionStorage.getItem(this._crewStorageKey(roundId));
      if (!raw) return;
      const list = JSON.parse(raw);
      if (!Array.isArray(list) || list.length !== 4) return;
      list.forEach((saved, i) => {
        const c = this.crews[i];
        c.charged = Boolean(saved.charged);
        if (POWER_LIST.some((p) => p.id === saved.power)) c.power = saved.power;
        c.target = Number.isInteger(saved.target) ? saved.target : null;
        c.solved = Number(saved.solved) || 0;
        if (saved.spokenLine) c.spokenLine = saved.spokenLine;
        const card = document.getElementById(`crew-${i}`);
        if (card) {
          const selects = card.querySelectorAll("select");
          if (selects[0]) selects[0].value = c.power;
          if (selects[1])
            selects[1].value = c.target === null ? "" : String(c.target);
        }
      });
    } catch {
      // ignore
    }
  }

  connected() {
    return Date.now() - this.lastSeen < 3500;
  }

  canPlay() {
    return (
      this.connected() &&
      this.liveState?.phase === "playing" &&
      !this.liveState.paused
    );
  }

  buildCards() {
    document.getElementById("crew-grid").innerHTML = TEAMS.map(
      (team, i) => `
      <section class="crew-card" id="crew-${i}" style="--team:${team.color}">
        <header class="crew-header"><span class="crew-number">0${i + 1}</span><div><h2>${team.name} CREW</h2><span class="car-status">Waiting for driver</span></div><span class="crew-credit">0 SENT</span></header>
        <div class="mission-label"></div><div class="mission-content"></div>
        <div class="crew-feedback" role="status"></div>
        <div class="equipment"><label>POWER <select aria-label="${team.name} power">${POWER_LIST.map((p) => `<option value="${p.id}">${p.icon} ${p.name}</option>`).join("")}</select></label><label>TARGET <select aria-label="${team.name} target"><option value="">Leading rival</option>${TEAMS.filter(
          (t) => t.id !== i,
        )
          .map((t) => `<option value="${t.id}">${t.name}</option>`)
          .join("")}</select></label></div>
        <div class="crew-actions"><button class="send-power">SEND BOOST</button><button class="swap-question" title="New challenge">↻</button></div>
      </section>`,
    ).join("");
    TEAMS.forEach((_, i) => {
      const card = document.getElementById(`crew-${i}`);
      const selects = card.querySelectorAll("select");
      selects[0].onchange = (e) => {
        e.target.blur();
        this.crews[i].power = e.target.value;
        this.saveCrewState();
        this.renderCard(i);
      };
      selects[1].onchange = (e) => {
        e.target.blur();
        this.crews[i].target =
          e.target.value === "" ? null : Number(e.target.value);
        this.saveCrewState();
      };
      card.querySelector(".send-power").onclick = () => this.fire(i);
      card.querySelector(".swap-question").onclick = () => {
        if (!this.isPending(i)) {
          this.newQuestion(i);
        }
      };
      card.querySelector(".mission-content").onclick = (e) => {
        const b = e.target.closest("[data-answer]");
        if (b) this.answer(i, Number(b.dataset.answer));
      };
    });
  }

  newQuestion(team) {
    const c = this.crews[team];
    const visible = new Set(
      this.crews
        .filter((other) => other !== c && !other.workshop && !other.charged)
        .map((other) => other.question?.index),
    );
    c.question = pickQuestion(this.grade, c.used, visible);
    c.charged = false;
    c.feedback = "";
    c.wrong = -1;
    c.challenge++;
    c.workStep = 0;
    c.workshop = c.challenge % 3 === 0;
    c.workshopData = pickWorkshop(this.grade, c.challenge + team * 2);
    c.sequence = Array.from({ length: 4 }, () => Math.floor(Math.random() * 3));
    c.spokenLine = c.workshop
      ? c.workshopData.chunks.join(" ")
      : completeSentence(c.question);
    this.saveCrewState();
    this.renderCard(team);
  }

  workshopOptionLabels(c) {
    const chunks = c.workshopData?.chunks || [
      "Our team",
      "is ready",
      "to race",
      "fast!",
    ];
    const targetBtn = c.sequence[c.workStep] ?? 0;
    const correctChunk = chunks[c.workStep] || chunks[0];
    const decoys = chunks.filter((_, idx) => idx !== c.workStep);
    const labels = ["", "", ""];
    labels[targetBtn] = correctChunk;
    let dIdx = 0;
    for (let slot = 0; slot < 3; slot++) {
      if (slot !== targetBtn) {
        labels[slot] = decoys[dIdx++] || chunks[slot % chunks.length];
      }
    }
    return labels;
  }

  onSync(msg) {
    if (msg.type === "COMMAND_RESULT") {
      const pending = this.pending.get(msg.requestId);
      if (!pending) return;
      this.pending.delete(msg.requestId);
      const c = this.crews[pending.team];
      if (msg.accepted) {
        if (pending.kind === "power") {
          c.solved++;
          this.newQuestion(pending.team);
          c.feedback = "SENT TO DRIVER · PRESS X / RB!";
          audio.boost();
        } else {
          c.feedback = "TIRE LOCKED · SAY THE NEXT LINE!";
          audio.wrench();
        }
      } else c.feedback = msg.reason || "Arena is not ready. Try again.";
      this.saveCrewState();
      this.renderCard(pending.team);
    }
    if (msg.type !== "STATE_SNAPSHOT" || !msg.state) return;
    const old = this.liveState;
    this.liveState = msg.state;
    this.lastSeen = Date.now();
    if (!old && msg.state.roundId) {
      this.grade = msg.state.grade || 1;
      this.crews.forEach((c, i) => {
        c.used.clear();
        this.newQuestion(i);
      });
      this.restoreCrewState(msg.state.roundId);
    } else if (
      this.grade !== msg.state.grade ||
      (old?.roundId && old.roundId !== msg.state.roundId)
    ) {
      this.grade = msg.state.grade;
      this.pending.clear();
      this.crews.forEach((c, i) => {
        c.used.clear();
        c.challenge = 0;
        c.solved = 0;
        this.newQuestion(i);
      });
    } else if (old?.phase !== "pitstop" && msg.state.phase === "pitstop") {
      this.crews.forEach((c) => {
        c.feedback = "";
      });
    }
    this.renderStatus();
    this.crews.forEach((_, i) => this.renderCard(i));
  }

  isPending(team) {
    return [...this.pending.values()].some((p) => p.team === team);
  }

  send(team, kind, payload) {
    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this.pending.set(requestId, { team, kind, ts: Date.now() });
    this.sync.send({ ...payload, requestId, roundId: this.liveState.roundId });
    this.renderCard(team);
  }

  answer(team, idx) {
    if (this.isPending(team) || !this.connected() || this.liveState?.paused)
      return;
    const c = this.crews[team],
      car = this.liveState?.cars[team];
    if (this.liveState?.phase === "pitstop" && car?.pitActive) {
      this.send(team, "pit", {
        type: "ENGINEER_PIT_INPUT",
        teamId: team,
        choice: idx,
        bolt: car.pitBolts,
      });
      return;
    }
    if (!this.canPlay()) return;
    if (c.charged) {
      this.fire(team);
      return;
    }
    if (c.workshop) {
      if (idx === c.sequence[c.workStep]) {
        c.workStep++;
        c.feedback =
          c.workStep < 4
            ? `SAY: "${c.workshopData.chunks.slice(0, c.workStep).join(" ")}"`
            : "SENTENCE COMPLETE · SAY IT ALOUD & SEND!";
        audio.click();
      } else {
        c.workStep = 0;
        c.feedback = "Wrong word order! Start the English sentence again.";
        audio.bump();
      }
      if (c.workStep === 4) {
        c.charged = true;
        c.spokenLine = c.workshopData.chunks.join(" ");
        audio.shield();
      }
    } else if (idx === c.question.answer) {
      c.charged = true;
      c.spokenLine = completeSentence(c.question);
      c.feedback = `CORRECT · ${c.question.explain}`;
      audio.shield();
    } else {
      c.wrong = idx;
      c.feedback = "Try again! Read the sentence aloud with your crew.";
      audio.bump();
    }
    this.saveCrewState();
    this.renderCard(team);
  }

  fire(team) {
    const c = this.crews[team];
    if (!this.canPlay() || !c.charged || this.isPending(team)) return;
    this.send(team, "power", {
      type: "ENGINEER_POWER",
      fromTeam: team,
      powerId: c.power,
      targetTeam: c.target,
    });
  }

  renderStatus() {
    const s = this.liveState,
      online = this.connected();
    document.getElementById("live-status-pill").textContent = online
      ? `${s.groupName} · ${s.paused ? "PAUSED" : phases[s.phase] || s.phase}`
      : "ARENA DISCONNECTED";
    document
      .getElementById("live-status-pill")
      .classList.toggle("offline", !online);
    document.getElementById("connection-guide").hidden = online;
    document.getElementById("console-clock").textContent = s?.durationSec
      ? `${Math.floor(s.timeLeft / 60)}:${String(s.timeLeft % 60).padStart(2, "0")}`
      : "∞";
    document.getElementById("btn-console-pause").textContent = s?.paused
      ? "Resume"
      : "Pause";
    const pit = document.getElementById("btn-console-pit");
    pit.textContent = s?.phase === "pitstop" ? "Release all" : "Pit stop";
    pit.disabled =
      !online || s?.paused || !["pitstop", "playing"].includes(s?.phase);
    document.body.classList.toggle("service-mode", s?.phase === "pitstop");
    document.body.classList.toggle("offline", !online);
  }

  renderCard(i) {
    const c = this.crews[i],
      s = this.liveState,
      car = s?.cars?.[i],
      card = document.getElementById(`crew-${i}`);
    const inPit = s?.phase === "pitstop" && car?.pitActive;
    const waiting = this.isPending(i),
      active = this.connected() && !s?.paused;
    card.classList.toggle("charged", c.charged);
    card.classList.toggle("in-pit", !!inPit);
    card.querySelector(".car-status").textContent = car
      ? `${s.modeId === "soccer" ? s.soccerScore.blue + "–" + s.soccerScore.orange + " · " : car.rank ? "#" + car.rank + " · " : ""}${car.frozen ? "FROZEN" : car.boosted ? "TURBO" : car.pitActive ? "IN PIT STOP" : car.heldPower ? car.heldPower.toUpperCase() + " READY" : Math.round(car.speed || 0) + " KM/H"}`
      : "Waiting for driver";
    const used = car?.crewUses ?? 0;
    card.style.setProperty(
      "--charge",
      (car?.teamTurbo ? 100 : ((used % 3) * 100) / 3) + "%",
    );
    card.classList.toggle("team-turbo", !!car?.teamTurbo);
    card.querySelector(".crew-credit").textContent = car?.teamTurbo
      ? "TEAM TURBO!"
      : `${car?.crewDeliveries ?? 0} SENT  •  TURBO ${used % 3}/3`;
    card.querySelector(".mission-label").textContent = inPit
      ? `PIT STOP · TIRE ${car.pitBolts + 1} OF 4 · SPEAK ENGLISH`
      : c.workshop
        ? `BUILD THE SENTENCE · GRADE ${this.grade}`
        : `ENGLISH CHALLENGE · GRADE ${this.grade}`;
    const disabled = waiting || !active || (!inPit && !this.canPlay());
    let html = "";
    if (inPit) {
      const expected = car.pitChoices?.[car.pitBolts] ?? 0;
      const callout = getPitCallout(this.grade, car.pitBolts);
      html = `<div class="socket-row">${[0, 1, 2, 3].map((n) => `<span class="socket ${n < car.pitBolts ? "done" : n === car.pitBolts ? "current" : ""}">${n < car.pitBolts ? "✓" : n + 1}</span>`).join("")}<span class="pit-badge">BOLT ${expected + 1}</span></div><div class="say-aloud"><small>🗣️ SAY ALOUD TO LOCK TIRE</small><strong>“${callout.line}”</strong></div><p class="literal">${callout.literal}</p>`;
      html += this.options(
        i,
        ["BOLT 1", "BOLT 2", "BOLT 3"],
        disabled,
        expected,
      );
    } else if (c.charged) {
      const pName = POWER_LIST.find((p) => p.id === c.power).name;
      html = `<div class="charged-display"><span>🗣️ SAY ALOUD TO SEND ${pName}</span><div class="say-aloud"><strong>“${c.spokenLine}”</strong></div><p>Say the full sentence together, then press <b>${KEYS[i].join(" / ")}</b> or <b>SEND</b>.</p></div>`;
    } else if (c.workshop) {
      const chunks = c.workshopData.chunks;
      const labels = this.workshopOptionLabels(c);
      html =
        `<div class="wire-sequence">${chunks.map((chunk, n) => `<span class="word-chip ${n < c.workStep ? "done" : n === c.workStep ? "current" : ""}">${n < c.workStep ? chunk : `${n + 1}. ___`}</span>`).join("")}</div><p class="literal">${c.workshopData.literal}</p>` +
        this.options(i, labels, disabled);
    } else if (c.question) {
      html =
        `<h3>${c.question.prompt}</h3><p class="literal">${c.question.literal || "🗣️ Read the sentence aloud and pick the right answer!"}</p>` +
        this.options(i, c.question.options, disabled);
    }
    const content = card.querySelector(".mission-content");
    if (c.lastMarkup !== html) {
      content.innerHTML = html;
      c.lastMarkup = html;
    }
    card.querySelector(".crew-feedback").textContent = waiting
      ? "SENDING…"
      : s?.paused
        ? "PAUSED · WAIT FOR YOUR TEACHER"
        : c.feedback;
    const send = card.querySelector(".send-power");
    send.disabled = !c.charged || !this.canPlay() || waiting;
    send.textContent = `SEND ${POWER_LIST.find((p) => p.id === c.power).name} →`;
    card.querySelector(".swap-question").disabled = waiting || inPit;
    const selects = card.querySelectorAll("select");
    selects.forEach((el) => (el.disabled = waiting || inPit));
    for (const option of selects[1].options) {
      if (option.value !== "")
        option.disabled =
          s?.modeId === "soccer" &&
          TEAMS[Number(option.value)].side === TEAMS[i].side;
    }
    if (
      s?.modeId === "soccer" &&
      c.target !== null &&
      TEAMS[c.target].side === TEAMS[i].side
    ) {
      c.target = null;
      selects[1].value = "";
    }
  }

  options(i, labels, disabled, highlight = -1) {
    return `<div class="crew-options">${labels.map((label, n) => `<button data-answer="${n}" ${disabled ? "disabled" : ""} class="${n === highlight ? "highlight" : ""} ${this.crews[i].wrong === n ? "wrong" : ""}"><kbd>${KEYS[i][n]}</kbd><span>${label}</span></button>`).join("")}</div>`;
  }
}
new EngineerConsole();
