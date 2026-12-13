import { TEAMS, POWER_LIST, createSyncBus } from "./sync.js";
import { pickQuestion } from "./questions.js";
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
  lobby: "PILOTS VOTING",
  countdown: "GET READY",
  playing: "LIVE",
  pitstop: "SERVICE REQUIRED",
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
      charged: false,
      feedback: "",
      power: "boost",
      target: null,
      solved: 0,
      challenge: 0,
      workStep: 0,
    }));
    this.sync = createSyncBus((msg) => this.onSync(msg));
    this.buildCards();
    this.crews.forEach((_, i) => this.newQuestion(i));
    window.addEventListener("keydown", (e) => {
      if (e.repeat || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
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
      document.documentElement.requestFullscreen?.().catch(() => {});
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
        <header class="crew-header"><span class="crew-number">0${i + 1}</span><div><h2>${team.name} CREW</h2><span class="car-status">Waiting for pilot</span></div><span class="crew-credit">0 CHARGES SENT</span></header>
        <div class="mission-label"></div><div class="mission-content"></div>
        <div class="crew-feedback" role="status"></div>
        <div class="equipment"><label>LOADOUT <select aria-label="${team.name} power">${POWER_LIST.map((p) => `<option value="${p.id}">${p.icon} ${p.name}</option>`).join("")}</select></label><label>TARGET <select aria-label="${team.name} target"><option value="">Leading rival</option>${TEAMS.filter(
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
        this.renderCard(i);
      };
      selects[1].onchange = (e) => {
        e.target.blur();
        this.crews[i].target =
          e.target.value === "" ? null : Number(e.target.value);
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
    c.sequence = Array.from({ length: 4 }, () => Math.floor(Math.random() * 3));
    this.renderCard(team);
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
          c.feedback = "DELIVERED → PILOT EQUIPPED";
          audio.boost();
        } else {
          c.feedback = "SOCKET LOCKED";
          audio.wrench();
        }
      } else c.feedback = msg.reason || "Arena is not ready. Try again.";
      this.renderCard(pending.team);
    }
    if (msg.type !== "STATE_SNAPSHOT" || !msg.state) return;
    const old = this.liveState;
    this.liveState = msg.state;
    this.lastSeen = Date.now();
    if (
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
        c.feedback = "GOOD CONNECTION";
        audio.click();
      } else {
        c.workStep = 0;
        c.feedback = "Wrong wire. Start the sequence again.";
        audio.bump();
      }
      if (c.workStep === 4) {
        c.charged = true;
        c.feedback = "CIRCUIT COMPLETE · SEND YOUR POWER";
      }
    } else if (idx === c.question.answer) {
      c.charged = true;
      c.feedback = `CORRECT · ${c.question.explain}`;
      audio.shield();
    } else {
      c.wrong = idx;
      c.feedback = "Try another answer. Talk with your crew.";
      audio.bump();
    }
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
      ? `${s.modeId === "soccer" ? s.soccerScore.blue + "–" + s.soccerScore.orange + " · " : car.rank ? "#" + car.rank + " · " : ""}${car.frozen ? "FROZEN" : car.boosted ? "TURBO" : car.pitActive ? "IN SERVICE" : car.heldPower ? car.heldPower.toUpperCase() + " READY" : Math.round(car.speed || 0) + " KM/H"}`
      : "Waiting for pilot";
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
      ? `SERVICE BAY / TIRE ${car.pitBolts + 1} OF 4`
      : c.workshop
        ? "WORKSHOP / CONNECT THE CIRCUIT"
        : `ENGLISH LAB / GRADE ${this.grade}`;
    const disabled = waiting || !active || (!inPit && !this.canPlay());
    let html = "";
    if (inPit) {
      const expected = car.pitChoices?.[car.pitBolts] ?? 0;
      html = `<div class="socket-row">${[0, 1, 2, 3].map((n) => `<span class="socket ${n < car.pitBolts ? "done" : n === car.pitBolts ? "current" : ""}">${n < car.pitBolts ? "✓" : n + 1}</span>`).join("")}</div><h3>Fit socket <em>${expected + 1}</em></h3><p class="literal">Match the socket. Your driver can help with the wheel bolts.</p>`;
      html += this.options(
        i,
        ["SOCKET 1", "SOCKET 2", "SOCKET 3"],
        disabled,
        expected,
      );
    } else if (c.charged) {
      html = `<div class="charged-display"><span>POWER READY</span><h3>${POWER_LIST.find((p) => p.id === c.power).name}</h3><p>Press ${KEYS[i].join(" / ")} or SEND to equip your pilot.</p></div>`;
    } else if (c.workshop) {
      html =
        `<h3>Connect the wires in order.</h3><div class="wire-sequence">${c.sequence.map((v, n) => `<span class="${n < c.workStep ? "done" : n === c.workStep ? "current" : ""}">${KEYS[i][v]}</span>`).join("")}</div>` +
        this.options(i, ["LEFT WIRE", "MIDDLE WIRE", "RIGHT WIRE"], disabled);
    } else if (c.question) {
      html =
        `<h3>${c.question.prompt}</h3><p class="literal">${c.question.literal || "Choose the correct answer together."}</p>` +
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
