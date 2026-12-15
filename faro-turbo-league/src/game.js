import confetti from "canvas-confetti";
import { elevation, slope, projectTrack, inWake } from "./circuit.js";
import * as THREE from "three";
import {
  TEAMS,
  POWERS,
  POWER_LIST,
  MODES,
  createSyncBus,
  loadDayLeaderboard,
  saveDayLeaderboardEntry,
  saveActiveMatch,
  loadActiveMatch,
  clearActiveMatch,
} from "./sync.js";
import { audio } from "./audio.js";
import { InputManager } from "./gamepad.js";
import { disposeTree } from "./campus.js";
import { RaceEffects } from "./effects.js";
import {
  createBaseScene,
  buildModeWorld,
  createCarMesh,
  TRACK_HALF_WIDTH,
} from "./world3d.js";

const DEBUG = new URLSearchParams(location.search).has("debug");

const CROWN_PILLARS = [
  [-19, -19],
  [19, -19],
  [-19, 19],
  [19, 19],
];

const PIT_SYMBOLS = [
  { key: "A", label: "A", color: "#22e58a" },
  { key: "B", label: "B", color: "#ff3b5c" },
  { key: "X", label: "X", color: "#29b6ff" },
];

const GROUPS_BY_GRADE = {
  1: ["1A", "1B", "1C"],
  2: ["2A", "2B", "2C"],
  3: ["3A", "3B", "3C"],
};

class FaroTurboGame {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.input = new InputManager((evt) => this.handlePadEvent(evt));
    this._camTarget = new THREE.Vector3();
    this.lastPersistSaved = 0;

    // Renderer tuned for silky FPS on Intel Haswell integrated GPU
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      stencil: false,
      powerPreference: "high-performance",
    });
    this.fastMode = false;
    this.autoQuality = true;
    this.frameAverage = 16.7;
    this.qualityClock = 0;
    this.lastConsoleSeen = 0;
    this.roundId = `lobby-${Date.now()}`;
    this.commandResults = new Map();
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = false;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    this.scene = createBaseScene();
    this.scene.matrixWorldAutoUpdate = false;
    this.effects = new RaceEffects(this.scene);
    this.worldMeta = null;
    this.quadEls = [];
    this.lastHudUpdate = 0;

    // 4 Split-screen player cameras + 1 shared stadium camera
    this.cameras = TEAMS.map(
      () => new THREE.PerspectiveCamera(62, 16 / 9, 0.5, 420),
    );
    this.stadiumCam = new THREE.PerspectiveCamera(52, 16 / 9, 0.5, 460);
    this.splitScreen = true;

    // Game State
    this.phase = "lobby"; // lobby | countdown | playing | pitstop | finished
    this.grade = 1;
    this.groupName = "1A";
    this.durationSec = 300; // 5 min default (0 = no timer)
    this.timeLeft = 300;
    this.elapsed = 0;
    this.paused = false;
    this.modeId = "race";
    this.pitDoneThisMatch = false;
    this.pitElapsed = 0;

    // Lobby voting state
    this.votes = [0, 1, 2, 0]; // index into MODES per player
    this.voteLocked = [false, false, false, false];
    this.isBot = [false, false, false, false]; // User can toggle bots for solo testing

    // Cars & Mode entities
    this.cars = [];
    this.ball = {
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      radius: 3.2,
    };
    this.soccerScore = { blue: 0, orange: 0 };
    this.goalFreeze = 0;
    this.crownState = {
      holder: -1, // car index or -1 if loose
      pos: new THREE.Vector3(0, 0, 0),
      stealCooldown: 0,
    };

    // Broadcast feed banner
    this.bannerTimer = 0;
    this.countdownTimer = 0;
    this.lastCountdownInt = 4;

    // Sync bus to TV 2 (Engineer Console)
    this.sync = createSyncBus((msg) => this.handleSyncMessage(msg));
    this.lastSyncSent = 0;

    this.bindUI();
    if (!this.tryRestoreActiveMatch()) {
      this.setupPreviewWorld();
      this.renderLobbyUI();
    }
    this.broadcastSnapshot();

    window.addEventListener("resize", () => this.onResize());
    document.addEventListener("fullscreenchange", () => {
      this.updateFullscreenLabels();
      this.onResize();
    });
    window.addEventListener("pagehide", () => this.persistActiveMatch());
    this.onResize();

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  // Lightweight procedural golden-hour sky reflection map for glossy karts, visors & chrome.
  initEnvironmentMap() {
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = new THREE.Scene();
      const skyGeo = new THREE.SphereGeometry(20, 16, 12);
      const colors = [];
      const pos = skyGeo.attributes.position;
      const top = new THREE.Color(0x52a8ff);
      const mid = new THREE.Color(0xffd29d);
      const bot = new THREE.Color(0x3a4856);
      const c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i) / 20;
        if (y >= 0) c.copy(mid).lerp(top, Math.pow(y, 0.7));
        else c.copy(mid).lerp(bot, Math.min(1, -y * 1.4));
        colors.push(c.r, c.g, c.b);
      }
      skyGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      const skyMat = new THREE.MeshBasicMaterial({
        vertexColors: true,
        side: THREE.BackSide,
      });
      envScene.add(new THREE.Mesh(skyGeo, skyMat));
      const sunSpot = new THREE.Mesh(
        new THREE.SphereGeometry(2.6, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xfff3cc }),
      );
      sunSpot.position.set(-14, 8, 9);
      envScene.add(sunSpot);
      const rt = pmrem.fromScene(envScene, 0.04);
      this.envMap = rt.texture;
      this.scene.environment = this.fastMode ? null : this.envMap;
      skyGeo.dispose();
      skyMat.dispose();
      sunSpot.geometry.dispose();
      sunSpot.material.dispose();
      pmrem.dispose();
    } catch {
      // Safe fallback if PMREM is unavailable
    }
  }

  handlePadEvent(evt) {
    if (!evt) return;
    const team = TEAMS[evt.slot];
    if (this.phase === "lobby") {
      this.renderLobbyUI();
      return;
    }
    if (evt.type === "disconnected" && !this.isBot[evt.slot]) {
      this.showFeed(
        `⚠️ P${evt.slot + 1} ${team.name} CONTROLLER LOST · RECONNECT OR USE KEYS`,
        "#ffce66",
      );
      this.broadcastSnapshot();
    } else if (evt.type === "reconnected") {
      this.input.rumble(evt.slot, 0.35, 0.5, 140);
      this.showFeed(
        `🎮 P${evt.slot + 1} ${team.name} ${evt.name.toUpperCase()} RECONNECTED!`,
        "#22e58a",
      );
      this.broadcastSnapshot();
    }
  }

  toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  updateFullscreenLabels() {
    const full = Boolean(document.fullscreenElement);
    const lobbyBtn = document.getElementById("btn-fullscreen");
    const hudBtn = document.getElementById("btn-hud-fullscreen");
    if (lobbyBtn) lobbyBtn.textContent = full ? "✕ Exit full" : "⛶ Full screen";
    if (hudBtn) hudBtn.textContent = full ? "✕ Exit" : "⛶ Full";
  }

  persistActiveMatch() {
    if (!["playing", "pitstop", "finished"].includes(this.phase)) return;
    saveActiveMatch(this.sync.room, {
      phase: this.phase,
      paused: this.paused,
      roundId: this.roundId,
      grade: this.grade,
      groupName: this.groupName,
      modeId: this.modeId,
      durationSec: this.durationSec,
      timeLeft: this.timeLeft,
      elapsed: this.elapsed,
      pitDoneThisMatch: this.pitDoneThisMatch,
      pitElapsed: this.pitElapsed,
      splitScreen: this.splitScreen,
      isBot: [...this.isBot],
      soccerScore: { ...this.soccerScore },
      crownState: {
        holder: this.crownState.holder,
        pos: this.crownState.pos.toArray(),
      },
      ball: {
        pos: this.ball.pos.toArray(),
        vel: this.ball.vel.toArray(),
      },
      cars: this.cars.map((c) => ({
        pos: c.pos.toArray(),
        heading: c.heading,
        lap: c.lap,
        completedLaps: c.completedLaps || 0,
        trackT: c.trackT || 0,
        totalProgress: c.totalProgress || 0,
        points: c.points || 0,
        rank: c.rank || c.id + 1,
        heldPower: c.heldPower,
        fromCrew: !!c.fromCrew,
        heldTarget: c.heldTarget,
        crewDeliveries: c.crewDeliveries || 0,
        crewUses: c.crewUses || 0,
        pitActive: !!c.pitActive,
        pitBolts: c.pitBolts || 0,
        pitChoices: Array.isArray(c.pitChoices) ? [...c.pitChoices] : [],
      })),
    });
  }

  tryRestoreActiveMatch() {
    const saved = loadActiveMatch(this.sync.room);
    if (!saved || !["playing", "pitstop"].includes(saved.phase)) return false;
    this.grade = Number(saved.grade) || 1;
    this.groupName = saved.groupName || GROUPS_BY_GRADE[this.grade][0];
    this.durationSec = Number.isFinite(saved.durationSec) ? saved.durationSec : 300;
    this.modeId = MODES.some((m) => m.id === saved.modeId) ? saved.modeId : "race";
    if (Array.isArray(saved.isBot) && saved.isBot.length === 4) {
      this.isBot = saved.isBot.map(Boolean);
    }

    this.startMatch(this.modeId, { preserveSaved: true });
    this.roundId = saved.roundId || this.roundId;
    this.phase = saved.phase;
    this.paused = Boolean(saved.paused);
    this.timeLeft = Number.isFinite(saved.timeLeft) ? saved.timeLeft : this.durationSec;
    this.elapsed = Number(saved.elapsed) || 0;
    this.pitDoneThisMatch = Boolean(saved.pitDoneThisMatch);
    this.pitElapsed = Number(saved.pitElapsed) || 0;
    this.splitScreen = this.modeId === "race" ? true : saved.splitScreen !== false;
    if (saved.soccerScore) {
      this.soccerScore = {
        blue: Number(saved.soccerScore.blue) || 0,
        orange: Number(saved.soccerScore.orange) || 0,
      };
    }
    if (saved.crownState) {
      this.crownState.holder = Number.isInteger(saved.crownState.holder)
        ? saved.crownState.holder
        : -1;
      if (Array.isArray(saved.crownState.pos)) {
        this.crownState.pos.fromArray(saved.crownState.pos);
      }
    }
    if (saved.ball && Array.isArray(saved.ball.pos)) {
      this.ball.pos.fromArray(saved.ball.pos);
      if (Array.isArray(saved.ball.vel)) this.ball.vel.fromArray(saved.ball.vel);
    }
    if (Array.isArray(saved.cars) && saved.cars.length === 4) {
      saved.cars.forEach((sc, i) => {
        const car = this.cars[i];
        if (!car) return;
        if (Array.isArray(sc.pos)) car.pos.fromArray(sc.pos);
        if (Number.isFinite(sc.heading)) car.heading = sc.heading;
        car.lap = Number(sc.lap) || 1;
        car.completedLaps = Number(sc.completedLaps) || 0;
        car.trackT = Number(sc.trackT) || 0;
        car.totalProgress = Number(sc.totalProgress) || 0;
        car.points = Number(sc.points) || 0;
        car.rank = Number(sc.rank) || i + 1;
        car.heldPower = sc.heldPower || null;
        car.fromCrew = Boolean(sc.fromCrew);
        car.heldTarget = Number.isInteger(sc.heldTarget) ? sc.heldTarget : null;
        car.crewDeliveries = Number(sc.crewDeliveries) || 0;
        car.crewUses = Number(sc.crewUses) || 0;
        car.pitActive = Boolean(sc.pitActive);
        car.pitBolts = Number(sc.pitBolts) || 0;
        car.pitChoices = Array.isArray(sc.pitChoices) && sc.pitChoices.length === 4
          ? sc.pitChoices
          : [0, 1, 2, 0];
        car.pitSequence = car.pitChoices.map((idx) => PIT_SYMBOLS[idx % 3]);
      });
    }
    this.elCountdown.classList.add("hidden");
    this.elHud.classList.toggle("paused", this.paused);
    this.elPitBanner.classList.toggle("hidden", this.phase !== "pitstop");
    this.elSplitGrid.classList.toggle("stadium-mode", !this.splitScreen);
    document.getElementById("btn-hud-pause").textContent = this.paused
      ? "▶ Resume"
      : "⏸ Pause";
    this.updateCarMeshes(1);
    this.updateHud();
    this.showFeed("♻️ MATCH & SCORE RESTORED AFTER RELOAD", "#22e58a");
    return true;
  }

  // ---------- UI Binding ----------

  bindUI() {
    this.elLobby = document.getElementById("lobby-overlay");
    this.elHud = document.getElementById("hud-overlay");
    this.lastPointerMove = 0;
    const wake = () => (this.lastPointerMove = Date.now());
    window.addEventListener("pointermove", wake, { passive: true });
    window.addEventListener("pointerdown", wake, { passive: true });
    this.elSplitGrid = document.getElementById("split-hud");
    this.elFinish = document.getElementById("finish-overlay");
    this.elCountdown = document.getElementById("countdown-banner");
    this.elFeed = document.getElementById("live-feed");
    this.elTimer = document.getElementById("hud-timer");
    this.elModeBadge = document.getElementById("hud-mode-badge");
    this.elScoreBanner = document.getElementById("hud-center-score");
    this.elPitBanner = document.getElementById("pit-global-banner");

    // Grade buttons
    document.querySelectorAll("[data-grade]").forEach((btn) => {
      btn.addEventListener("click", () => {
        audio.click();
        this.grade = Number(btn.dataset.grade);
        this.groupName = GROUPS_BY_GRADE[this.grade][0];
        this.renderLobbyUI();
        this.broadcastSnapshot();
      });
    });

    // Duration buttons
    document.querySelectorAll("[data-duration]").forEach((btn) => {
      btn.addEventListener("click", () => {
        audio.click();
        this.durationSec = Number(btn.dataset.duration);
        this.renderLobbyUI();
        this.broadcastSnapshot();
      });
    });

    // Mode vote cards clickable by mouse too
    document.querySelectorAll("[data-mode-idx]").forEach((card) => {
      card.addEventListener("click", () => {
        audio.click();
        const idx = Number(card.dataset.modeIdx);
        this.modeId = MODES[idx].id;
        this.votes = [idx, idx, idx, idx];
        this.setupPreviewWorld();
        this.renderLobbyUI();
        this.broadcastSnapshot();
      });
    });

    document.getElementById("btn-start-match").addEventListener("click", () => {
      audio.unlock();
      this.startMatchFromVotes();
    });

    document
      .getElementById("btn-open-engineers")
      .addEventListener("click", () => {
        audio.click();
        const url = new URL("./engineers.html", location.href);
        url.searchParams.set("room", this.sync.room);
        if (new URLSearchParams(location.search).has("debug"))
          url.searchParams.set("debug", "1");
        const consoleWindow = window.open(
          url,
          `faro-engineers-${this.sync.room}`,
          "width=1280,height=760",
        );
        if (!consoleWindow)
          document.getElementById("screen-status").textContent =
            "Allow pop-ups, then open Mission Control.";
      });

    document
      .getElementById("btn-hud-pit")
      .addEventListener("click", () => this.controlPit());
    document
      .getElementById("btn-hud-cam")
      .addEventListener("click", () => this.toggleCameraMode());
    document
      .getElementById("btn-hud-pause")
      .addEventListener("click", () => this.togglePause());
    document
      .getElementById("btn-hud-restart")
      .addEventListener("click", () => this.startMatch(this.modeId));
    document
      .getElementById("btn-hud-back")
      .addEventListener("click", () => this.returnToLobby());
    document
      .getElementById("btn-hud-finish")
      .addEventListener("click", () => this.finishMatch());
    document.getElementById("btn-hud-mute").addEventListener("click", (e) => {
      audio.setMuted(!audio.muted);
      e.currentTarget.textContent = audio.muted ? "🔇" : "🔊";
    });
    document.getElementById("btn-hud-perf").addEventListener("click", (e) => {
      this.autoQuality = false;
      this.fastMode = !this.fastMode;
      this.scene.environment = null;
      this.renderer.shadowMap.enabled = false;
      this.renderer.setPixelRatio(
        this.fastMode ? 0.75 : Math.min(window.devicePixelRatio || 1, 1.0),
      );
      e.currentTarget.textContent = this.fastMode ? "⚡ Fast" : "✨ HD";
    });

    document
      .getElementById("btn-finish-again")
      .addEventListener("click", () => {
        audio.click();
        this.returnToLobby();
      });
    document
      .getElementById("btn-finish-rematch")
      .addEventListener("click", () => {
        audio.click();
        this.startMatch(this.modeId);
      });

    document.getElementById("btn-fullscreen").onclick = () =>
      this.toggleFullscreen();
    document.getElementById("btn-hud-fullscreen").onclick = () =>
      this.toggleFullscreen();
    this.updateFullscreenLabels();
    document.getElementById("btn-demo").onclick = () => {
      this.beforeDemo = [...this.isBot];
      this.isBot = [true, true, true, true];
      this.renderLobbyUI();
      this.startMatchFromVotes();
    };
    this.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.paused = true;
      document.getElementById("graphics-error").hidden = false;
      this.broadcastSnapshot();
    });
    document.getElementById("btn-recover").onclick = () => location.reload();
    // Global teacher hotkeys
    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      if (e.code === "Space" && this.phase === "lobby") {
        e.preventDefault();
        this.startMatchFromVotes();
      } else if (
        e.code === "KeyP" &&
        (this.phase === "playing" || this.phase === "pitstop")
      ) {
        this.controlPit();
      } else if (e.code === "KeyC" && this.phase !== "lobby") {
        this.toggleCameraMode();
      } else if (e.code === "KeyF") {
        this.toggleFullscreen();
      } else if (
        e.code === "Escape" &&
        ["playing", "pitstop"].includes(this.phase)
      ) {
        this.togglePause();
      } else if (
        ["Digit1", "Digit2", "Digit3", "Digit4"].includes(e.code) &&
        this.phase === "pitstop"
      ) {
        const teamIdx = Number(e.code.slice(5)) - 1;
        this.advancePitBolt(teamIdx, true);
      }
    });
  }

  handleSyncMessage(msg) {
    if (!msg || !msg.type) return;
    if (msg.type === "REQUEST_SNAPSHOT" || msg.type === "CONSOLE_HELLO") {
      this.lastConsoleSeen = Date.now();
      this.broadcastSnapshot();
      return;
    }
    if (msg.requestId) {
      if (this.commandResults.has(msg.requestId)) {
        this.sync.send(this.commandResults.get(msg.requestId));
        return;
      }
      let accepted = false,
        reason = "Wait until the round is running.";
      if (msg.roundId !== this.roundId) reason = "New round. Please try again.";
      else if (this.paused) reason = "Round paused. Charge kept.";
      else if (msg.type === "ENGINEER_POWER" && this.phase === "playing") {
        const car = Number.isInteger(msg.fromTeam)
          ? this.cars[msg.fromTeam]
          : null;
        if (car && POWERS[msg.powerId]) {
          if (car.heldPower)
            reason = "Driver already has a power. Press X / RB first!";
          else {
            car.heldPower = msg.powerId;
            car.fromCrew = true;
            car.heldTarget = Number.isInteger(msg.targetTeam)
              ? msg.targetTeam
              : null;
            car.crewDeliveries = (car.crewDeliveries || 0) + 1;
            this.effects.emit(
              car.pos.x,
              car.pos.y + 2,
              car.pos.z,
              car.team.hex,
              24,
              8,
            );
            this.input.rumble(car.id, 0.2, 0.5, 150);
            this.showFeed(
              `${car.team.name} CREW → ${POWERS[msg.powerId].name} READY · PRESS X`,
              car.team.color,
            );
            accepted = true;
          }
        }
      } else if (
        msg.type === "ENGINEER_PIT_INPUT" &&
        this.phase === "pitstop"
      ) {
        const car = Number.isInteger(msg.teamId) ? this.cars[msg.teamId] : null;
        if (car?.pitActive && msg.bolt === car.pitBolts) {
          if (msg.choice === car.pitChoices[car.pitBolts]) {
            this.advancePitBolt(car.id, true);
            accepted = true;
          } else reason = "Wrong bolt! Press the highlighted number.";
        } else reason = "Tire already locked! Match the next bolt.";
      }
      const result = {
        type: "COMMAND_RESULT",
        requestId: msg.requestId,
        accepted,
        reason,
      };
      this.commandResults.set(msg.requestId, result);
      if (this.commandResults.size > 256)
        this.commandResults.delete(this.commandResults.keys().next().value);
      this.sync.send(result);
      this.broadcastSnapshot();
      return;
    }
    if (msg.type === "TRIGGER_PIT_STOP") {
      if (msg.roundId === this.roundId && msg.phase === this.phase)
        this.controlPit();
    } else if (msg.type === "CONTROL_ACTION") {
      if (
        msg.action === "pause" &&
        msg.roundId === this.roundId &&
        msg.paused === this.paused
      )
        this.togglePause();
    }
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.stadiumCam.aspect = w / h;
    this.stadiumCam.updateProjectionMatrix();
    this.cameras.forEach((cam) => {
      cam.aspect = w / 2 / (h / 2);
      cam.updateProjectionMatrix();
    });
  }

  // ---------- World & Cars Initialization ----------

  clearWorld() {
    if (this.worldMeta?.worldGroup) {
      disposeTree(this.worldMeta.worldGroup);
    }
    this.cars.forEach((c) => disposeTree(c.mesh));
    this.cars = [];
    this.worldMeta = null;
    this.effects.clear();
  }

  setupPreviewWorld() {
    this.clearWorld();
    this.worldMeta = buildModeWorld(this.scene, this.modeId);
    this.spawnCarsForMode(this.modeId);
    // Hero lineup in the foreground. Camera offset leaves room for the league mark.
    const z = this.modeId === "race" ? 56 : 5;
    for (const [i, car] of this.cars.entries()) {
      car.mesh.position.set(
        -10 - [0, 1.5, 3.7, 6.5][i],
        0.04,
        z + [0.7, -4.8, 3.35, -2.4][i],
      );
      car.mesh.rotation.y = Math.PI / 2 + 0.17 * i;
      car.mesh.userData.wheels
        .slice(0, 2)
        .forEach((w) => (w.rotation.y = -0.24));
    }
  }

  spawnCarsForMode(modeId) {
    this.cars.forEach((c) => disposeTree(c.mesh));
    this.cars = [];

    for (let i = 0; i < 4; i++) {
      const mesh = createCarMesh(i);
      this.scene.add(mesh);

      const car = {
        id: i,
        team: TEAMS[i],
        mesh,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        heading: 0,
        speed: 0,
        heldTarget: null,
        drifting: false,
        driftCharge: 0,
        steerVisual: 0,
        pitChoices: [],
        crewDeliveries: 0,
        crewUses: 0,
        fromCrew: false,
        teamTurbo: 0,
        yVel: 0,
        grounded: true,
        floorY: 0,
        incline: 0,
        wake: 0,
        airtime: 0,
        trick: 0,
        landing: 0,
        kick: 0,
        reward: "",
        rewardTime: 0,
        steering: 0,
        // Race stats
        lap: 1,
        checkpoint: 0,
        totalProgress: 0,
        rank: i + 1,
        // Crown & general points
        points: 0,
        // Active power inventory & status timers
        heldPower: null,
        boostTimer: 0,
        freezeTimer: 0,
        reverseTimer: 0,
        shieldTimer: 0,
        shockTimer: 0,
        // Pit stop state
        pitActive: false,
        pitBolts: 0, // 0..4
        pitSequence: [],
        pitSparkTimer: 0,
        // Bot helper
        botTargetT: 0.05,
        botPowerDelay: 2 + Math.random() * 4,
      };

      this.placeCarAtStart(car, modeId);
      this.cars.push(car);
    }
  }

  placeCarAtStart(car, modeId) {
    const i = car.id;
    car.vel.set(0, 0, 0);
    car.speed = 0;
    car.yVel = 0;
    car.grounded = true;
    car.boostTimer = 0;
    car.freezeTimer = 0;
    car.reverseTimer = 0;
    car.shieldTimer = 0;
    car.shockTimer = 0;
    car.pitActive = false;

    if (modeId === "race" && this.worldMeta?.trackCurve) {
      const tStart = (0.985 - Math.floor(i / 2) * 0.025 + 1) % 1;
      const pt = this.worldMeta.trackCurve.getPointAt(tStart);
      const tan = this.worldMeta.trackCurve.getTangentAt(tStart).normalize();
      const right = new THREE.Vector3(-tan.z, 0, tan.x);
      const lane = i % 2 === 0 ? -3.8 : 3.8;
      car.pos.copy(pt).addScaledVector(right, lane);
      car.pos.y = 0;
      car.heading = Math.atan2(tan.x, tan.z);
      car.botTargetT = (tStart + 0.03) % 1;
      car.trackT = tStart;
      car.totalProgress = tStart - 1;
      car.completedLaps = 0;
    } else if (modeId === "soccer") {
      // Blue side (cars 1=Blue, 2=Green) on left (-X); Orange side (cars 0=Red, 3=Gold) on right (+X)
      const isBlue = car.team.side === "blue";
      const slots = isBlue
        ? [
            [-24, -10],
            [-24, 10],
          ]
        : [
            [24, -10],
            [24, 10],
          ];
      const subIdx = i === 1 || i === 0 ? 0 : 1;
      car.pos.set(slots[subIdx][0], 0, slots[subIdx][1]);
      car.heading = isBlue ? Math.PI / 2 : -Math.PI / 2;
    } else {
      // Crown Chase: 4 corners facing center
      const angles = [
        Math.PI * 0.25,
        Math.PI * 0.75,
        Math.PI * 1.25,
        Math.PI * 1.75,
      ];
      const a = angles[i] + Math.PI / 8;
      car.pos.set(Math.cos(a) * 32, 0, Math.sin(a) * 32);
      car.heading = Math.atan2(-car.pos.x, -car.pos.z);
    }

    car.mesh.position.copy(car.pos);
    car.mesh.rotation.y = car.heading;
  }

  // ---------- Lobby & Voting ----------

  renderLobbyUI() {
    document.querySelectorAll("[data-grade]").forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.grade) === this.grade);
    });

    const groupRow = document.getElementById("lobby-groups");
    groupRow.innerHTML = "";
    GROUPS_BY_GRADE[this.grade].forEach((grp) => {
      const btn = document.createElement("button");
      btn.className = `pill-btn ${grp === this.groupName ? "active" : ""}`;
      btn.textContent = grp;
      btn.onclick = () => {
        audio.click();
        this.groupName = grp;
        this.renderLobbyUI();
        this.broadcastSnapshot();
      };
      groupRow.appendChild(btn);
    });

    document.querySelectorAll("[data-duration]").forEach((b) => {
      b.classList.toggle(
        "active",
        Number(b.dataset.duration) === this.durationSec,
      );
    });

    // Update vote chips on mode cards
    MODES.forEach((m, idx) => {
      const card = document.querySelector(`[data-mode-idx="${idx}"]`);
      if (!card) return;
      const chipWrap = card.querySelector(".vote-chips");
      chipWrap.innerHTML = "";
      this.votes.forEach((v, pIdx) => {
        if (v === idx) {
          const chip = document.createElement("span");
          chip.className = `vote-chip ${this.voteLocked[pIdx] ? "locked" : ""}`;
          chip.style.background = TEAMS[pIdx].color;
          chip.textContent = `P${pIdx + 1}${this.voteLocked[pIdx] ? " ✓" : ""}`;
          chipWrap.appendChild(chip);
        }
      });
      card.classList.toggle("selected", this.modeId === m.id);
    });

    // Update 4 driver slots
    const pads = this.input.getConnectedSummary();
    const slotWrap = document.getElementById("driver-slots");
    slotWrap.innerHTML = "";
    TEAMS.forEach((team, i) => {
      const pad = pads[i];
      const card = document.createElement("div");
      card.className = "driver-slot";
      card.style.setProperty("--team", team.color);
      const statusText = this.isBot[i]
        ? "AI BOT"
        : pad.connected
          ? `${pad.name}`
          : `KEYS P${i + 1}`;
      card.innerHTML = `
        <div class="slot-head">
          <span class="slot-dot" style="background:${team.color}"></span>
          <strong>P${i + 1} · ${team.name}</strong>
        </div>
        <div class="slot-status">${statusText}</div>
        <button class="slot-toggle">${this.isBot[i] ? "Use pad" : "Use bot"}</button>
      `;
      card.querySelector(".slot-toggle").onclick = () => {
        audio.click();
        this.isBot[i] = !this.isBot[i];
        this.renderLobbyUI();
      };
      slotWrap.appendChild(card);
    });

    // Render Day Leaderboard snippet in Lobby
    const lb = loadDayLeaderboard();
    const lbEl = document.getElementById("lobby-leaderboard");
    if (lb.length === 0) {
      lbEl.innerHTML =
        '<div class="empty-lb">No groups finished yet today. Be the first on the board!</div>';
    } else {
      lbEl.innerHTML = lb
        .slice(0, 5)
        .map(
          (row, idx) => `
          <div class="lb-row">
            <span>#${idx + 1} <strong>${row.group}</strong> · ${row.mode.toUpperCase()}</span>
            <span>Winner: <strong>${row.winner}</strong> (${row.score} pts)</span>
          </div>`,
        )
        .join("");
    }
  }

  pollLobbyVoting() {
    let changed = false;
    for (let i = 0; i < 4; i++) {
      if (this.isBot[i]) continue;
      const inp = this.input.pollPlayer(i);
      if (inp.justLeft) {
        this.votes[i] = (this.votes[i] + MODES.length - 1) % MODES.length;
        this.voteLocked[i] = false;
        audio.click();
        changed = true;
      }
      if (inp.justRight) {
        this.votes[i] = (this.votes[i] + 1) % MODES.length;
        this.voteLocked[i] = false;
        audio.click();
        changed = true;
      }
      if (inp.justA) {
        this.voteLocked[i] = !this.voteLocked[i];
        audio.click();
        this.input.rumble(i, 0.25, 0.2, 70);
        changed = true;
      }
    }
    if (changed) {
      // Preview the leading voted mode
      const winnerIdx = this.computeVotedModeIndex();
      if (MODES[winnerIdx].id !== this.modeId) {
        this.modeId = MODES[winnerIdx].id;
        this.setupPreviewWorld();
      }
      this.renderLobbyUI();
    }
  }

  computeVotedModeIndex() {
    const counts = [0, 0, 0];
    this.votes.forEach((v, i) => {
      counts[v] += this.voteLocked[i] ? 2 : 1;
    });
    let best = 0;
    for (let i = 1; i < counts.length; i++) {
      if (counts[i] > counts[best]) best = i;
    }
    return best;
  }

  // ---------- Match Lifecycle ----------

  startMatchFromVotes() {
    const idx = this.computeVotedModeIndex();
    this.startMatch(MODES[idx].id);
  }

  startMatch(modeId, options = {}) {
    if (!options.preserveSaved) clearActiveMatch(this.sync.room);
    audio.unlock();
    this.stadiumCam.clearViewOffset();
    this.modeId = modeId;
    this.paused = false;
    this.roundId = `round-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    this.commandResults.clear();
    this.elapsed = 0;
    this.timeLeft = this.durationSec;
    this.pitDoneThisMatch = false;
    this.soccerScore = { blue: 0, orange: 0 };
    this.goalFreeze = 0;
    this.crownState = {
      holder: -1,
      pos: new THREE.Vector3(0, 0, 0),
      stealCooldown: 0,
    };

    // Default split screen in Race; allow toggle in Soccer/Crown (start split-screen as Benjamin asked!)
    this.splitScreen = true;
    document.getElementById("btn-hud-cam").textContent = "🎥 4-Split";
    this.clearWorld();
    this.worldMeta = buildModeWorld(this.scene, modeId);
    this.spawnCarsForMode(modeId);

    this.resetSoccerBall();

    this.elFeed.classList.add("hidden");
    this.elCountdown.classList.remove("final-tick");
    this.lastDramaSecond = null;
    this.phase = "countdown";
    this.countdownTimer = 3.4;
    this.lastCountdownInt = 4;

    this.elLobby.classList.add("hidden");
    this.elFinish.classList.add("hidden");
    this.elHud.classList.remove("hidden", "paused");
    this.elPitBanner.classList.add("hidden");

    const modeObj = MODES.find((m) => m.id === modeId);
    this.elModeBadge.textContent = `${modeObj.icon} ${modeObj.title} · ${this.groupName}`;
    this.buildSplitHud();
    this.updateCarMeshes(1);
    this.updateHud(true);
    document.getElementById("btn-hud-pause").textContent = "⏸ Pause";
    this.broadcastSnapshot();
  }

  returnToLobby() {
    clearActiveMatch(this.sync.room);
    if (this.beforeDemo) {
      this.isBot = this.beforeDemo;
      this.beforeDemo = null;
    }
    this.phase = "lobby";
    this.paused = false;
    this.voteLocked = [false, false, false, false];
    this.elLobby.classList.remove("hidden");
    this.elHud.classList.add("hidden");
    this.elFinish.classList.add("hidden");
    this.elCountdown.classList.add("hidden");
    this.elPitBanner.classList.add("hidden");
    this.setupPreviewWorld();
    this.renderLobbyUI();
    this.broadcastSnapshot();
  }

  togglePause() {
    if (this.phase !== "playing" && this.phase !== "pitstop") return;
    this.paused = !this.paused;
    this.elHud.classList.toggle("paused", this.paused);
    document.getElementById("btn-hud-pause").textContent = this.paused
      ? "▶ Resume"
      : "⏸ Pause";
    this.showFeed(this.paused ? "⏸ MATCH PAUSED" : "▶ RESUMED!", "#ffc928");
    this.persistActiveMatch();
    this.broadcastSnapshot();
  }

  toggleCameraMode() {
    if (this.phase === "pitstop") return;
    if (this.phase === "finished") return;
    if (this.modeId === "race") {
      this.showFeed("🏁 Split-Screen stays active for Racing!", "#29b6ff");
      return;
    }
    this.splitScreen = !this.splitScreen;
    this.elSplitGrid.classList.toggle("stadium-mode", !this.splitScreen);
    document.getElementById("btn-hud-cam").textContent = this.splitScreen
      ? "🎥 4-Split"
      : "🏟️ Stadium";
    audio.click();
  }

  // ---------- Powers System (From Engineers TV 2 or Track Crates) ----------

  executePower(
    caster,
    powerId,
    explicitTargetId = null,
    fromEngineers = false,
  ) {
    const power = POWERS[powerId];
    if (!power) return;
    this.effects.emit(
      caster.pos.x,
      caster.pos.y + 1,
      caster.pos.z,
      power.color,
      30,
      10,
    );
    const prefix = fromEngineers
      ? `${caster.team.name} ENGINEERS`
      : `P${caster.id + 1} ${caster.team.name}`;

    if (power.target === "self") {
      if (powerId === "boost") {
        caster.boostTimer = Math.max(caster.boostTimer, power.duration);
        caster.speed = Math.max(caster.speed, 46);
        audio.boost();
        this.input.rumble(caster.id, 0.45, 0.7, 260);
        this.showFeed(`${prefix} → ⚡ MEGA BOOST!`, power.color);
      } else if (powerId === "shield") {
        caster.shieldTimer = Math.max(caster.shieldTimer, power.duration);
        audio.shield();
        this.input.rumble(caster.id, 0.25, 0.4, 150);
        this.showFeed(`${prefix} → 🛡️ SHIELD ACTIVE!`, power.color);
      }
      return;
    }

    if (power.target === "area") {
      // Shockwave blasts nearby rivals & soccer ball!
      caster.shockTimer = 0.75;
      audio.shockwave();
      this.input.rumble(caster.id, 0.75, 0.4, 240);
      this.cars.forEach((other) => {
        if (
          other.id === caster.id ||
          (this.modeId === "soccer" && other.team.side === caster.team.side)
        )
          return;
        const diff = other.pos.clone().sub(caster.pos);
        const dist = diff.length();
        if (dist < 22) {
          if (other.shieldTimer > 0) {
            other.shieldTimer = 0;
            this.showFeed(
              `🛡️ ${other.team.name} BLOCKED SHOCKWAVE!`,
              "#22e58a",
            );
            return;
          }
          diff.normalize();
          other.vel.addScaledVector(diff, 38);
          this.input.rumble(other.id, 0.85, 0.6, 260);
          if (this.modeId === "crown" && this.crownState.holder === other.id) {
            this.dropCrownFrom(other);
          }
        }
      });
      if (this.modeId === "soccer") {
        const bDiff = this.ball.pos.clone().sub(caster.pos);
        if (bDiff.length() < 24) {
          bDiff.y = 0;
          bDiff.normalize();
          this.ball.vel.addScaledVector(bDiff, 44);
        }
      }
      this.showFeed(`${prefix} → 💥 SHOCKWAVE!`, power.color);
      return;
    }

    // Targeted attack (Freeze 3s or Reverse 5s)
    let target =
      explicitTargetId !== null && explicitTargetId !== undefined
        ? this.cars[explicitTargetId]
        : null;
    if (
      !target ||
      target.id === caster.id ||
      (this.modeId === "soccer" && target.team.side === caster.team.side)
    ) {
      target = this.pickBestRivalTarget(caster);
    }
    if (!target) return;
    this.effects.emit(
      target.pos.x,
      target.pos.y + 1.5,
      target.pos.z,
      power.color,
      38,
      11,
    );

    if (target.shieldTimer > 0) {
      target.shieldTimer = 0;
      audio.shield();
      this.showFeed(
        `🛡️ ${target.team.name} SHIELD BLOCKED ${power.icon} ${power.name}!`,
        "#22e58a",
      );
      return;
    }

    if (powerId === "freeze") {
      target.freezeTimer = power.duration;
      target.speed = 0;
      target.vel.set(0, 0, 0);
      audio.freeze();
      this.input.rumble(target.id, 0.9, 0.9, 320);
      if (this.modeId === "crown" && this.crownState.holder === target.id) {
        this.dropCrownFrom(target);
      }
      this.showFeed(
        `${prefix} → ❄️ FROZE ${target.team.name} (3s)!`,
        power.color,
      );
    } else if (powerId === "reverse") {
      target.reverseTimer = power.duration;
      audio.reverse();
      this.input.rumble(target.id, 0.5, 0.8, 280);
      this.showFeed(
        `${prefix} → 🔄 REVERSED ${target.team.name} (5s)!`,
        power.color,
      );
    }
  }

  pickBestRivalTarget(caster) {
    const rivals = this.cars.filter((c) => {
      if (c.id === caster.id) return false;
      if (this.modeId === "soccer" && c.team.side === caster.team.side)
        return false;
      return true;
    });
    if (rivals.length === 0) return null;
    if (
      this.modeId === "crown" &&
      this.crownState.holder !== -1 &&
      this.crownState.holder !== caster.id
    ) {
      return this.cars[this.crownState.holder];
    }
    if (this.modeId === "race") {
      rivals.sort((a, b) => b.totalProgress - a.totalProgress);
      return rivals[0];
    }
    // Nearest rival in soccer
    rivals.sort(
      (a, b) => a.pos.distanceTo(caster.pos) - b.pos.distanceTo(caster.pos),
    );
    return rivals[0];
  }

  // ---------- MID-MATCH PIT STOP MAINTENANCE MINI-GAME ----------

  controlPit() {
    if (this.paused) return;
    if (this.phase === "pitstop") this.releaseAllPitStops();
    else this.triggerPitStop();
  }

  triggerPitStop() {
    if (this.phase !== "playing" || this.paused) return;
    if (!this.splitScreen) this.toggleCameraMode();
    this.phase = "pitstop";
    this.pitDoneThisMatch = true;
    this.pitElapsed = 0;
    audio.pitAlarm();

    this.cars.forEach((car) => {
      car.pitActive = true;
      car.pitCamSide = undefined;
      car.grounded = true;
      car.pos.y = car.floorY;
      car.airtime = car.trick = car.yVel = car.wake = 0;
      car.boostTimer = 0;
      car.driftCharge = 0;
      car.drifting = false;
      car.pitBolts = 0;
      car.speed = 0;
      car.vel.set(0, 0, 0);
      car.freezeTimer = 0;
      car.reverseTimer = 0;
      car.pitChoices = Array.from({ length: 4 }, () =>
        Math.floor(Math.random() * 3),
      );
      car.pitSequence = [
        PIT_SYMBOLS[Math.floor(Math.random() * 3)],
        PIT_SYMBOLS[Math.floor(Math.random() * 3)],
        PIT_SYMBOLS[Math.floor(Math.random() * 3)],
        PIT_SYMBOLS[Math.floor(Math.random() * 3)],
      ];
      this.input.rumble(car.id, 0.6, 0.6, 220);
    });

    this.elPitBanner.classList.remove("hidden");
    this.updateHud();
    this.broadcastSnapshot();
  }

  advancePitBolt(teamId, fromEngineer = false) {
    const car = this.cars[teamId];
    if (!car || !car.pitActive) return;
    car.pitBolts = Math.min(4, car.pitBolts + 1);
    car.pitSparkTimer = 0.35;
    this.effects.emit(car.pos.x, car.pos.y + 1, car.pos.z, 0xffdd77, 16, 7);
    audio.wrench();
    this.input.rumble(car.id, 0.45, 0.85, 110);

    if (car.pitBolts >= 4) {
      this.completePitStopForTeam(teamId, fromEngineer);
    }
    this.broadcastSnapshot();
  }

  completePitStopForTeam(teamId, engineerTurbo = false) {
    const car = this.cars[teamId];
    if (!car || !car.pitActive) return;
    car.pitBolts = 4;
    car.pitActive = false;
    car.boostTimer = engineerTurbo ? 4.2 : 2.8;
    car.speed = 42;
    audio.pitDone();
    this.input.rumble(car.id, 0.7, 0.5, 250);
    this.showFeed(
      `🔧 ${car.team.name} TIRES LOCKED! ${engineerTurbo ? "ENGINEER MEGA LAUNCH ⚡" : "BACK ON TRACK ⚡"}`,
      car.team.color,
    );

    if (this.cars.every((c) => !c.pitActive)) {
      this.phase = "playing";
      this.elPitBanner.classList.add("hidden");
    }
    this.broadcastSnapshot();
  }

  releaseAllPitStops() {
    this.cars.forEach((car) => {
      if (car.pitActive) {
        car.pitBolts = 4;
        car.pitActive = false;
        car.boostTimer = 2.0;
      }
    });
    this.phase = "playing";
    this.elPitBanner.classList.add("hidden");
    audio.countdown(true);
    this.showFeed("🏁 ALL CARS RELEASED FROM PIT LANE!", "#22e58a");
    this.broadcastSnapshot();
  }

  updatePitStop(dt) {
    this.pitElapsed += dt;
    this.cars.forEach((car) => {
      if (!car.pitActive) {
        // Already finished pit stop — can drive immediately while rivals finish!
        this.updateSingleCar(car, dt);
        return;
      }

      if (this.isBot[car.id]) {
        // Bots bolt 1 tire every ~1.8s
        if (Math.random() < dt * 0.55) this.advancePitBolt(car.id, false);
        return;
      }

      const inp = this.input.pollPlayer(car.id);
      const expected = car.pitSequence[car.pitBolts]?.key;
      const pressed =
        (expected === "A" && inp.justA) ||
        (expected === "B" && inp.justB) ||
        (expected === "X" && inp.justX);

      if (pressed) {
        this.advancePitBolt(car.id, false);
      }
    });

    // Teacher controls the service window; no forced timeout. P releases all cars.
  }

  // ---------- Main Physics & Mode Simulation ----------

  update(dt) {
    if (!this.paused) {
      const balloons = this.scene.userData.balloons;
      balloons.position.y = Math.sin(performance.now() * 0.00048) * 2.4;
      balloons.rotation.y = performance.now() * 0.000014;
    }
    // Animate world props (Farito lighthouse beacon, crates, crown)
    if (this.worldMeta) {
      this.worldMeta.animated.forEach((fn) => fn(dt));
      this.worldMeta.itemCrates.forEach((c) => {
        if (c.cooldown > 0) {
          c.cooldown -= dt;
          c.mesh.visible = false;
        } else {
          c.mesh.visible = true;
          c.mesh.rotation.y += dt * 2.1;
          c.mesh.position.y =
            (c.baseY ?? 0) +
            1.45 +
            Math.sin(performance.now() * 0.004 + c.x) * 0.3;
        }
      });
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.elFeed.classList.add("hidden");
    }

    if (this.phase === "lobby") {
      this.pollLobbyVoting();
      const t = performance.now() * 0.00034;
      const z = this.modeId === "race" ? 56 : 5;
      const angle = 0.7 + 0.11 * Math.sin(t);
      const cam = this.stadiumCam;
      const width = window.innerWidth,
        height = window.innerHeight;
      const distance = 10.2 + Math.cos(t) * 0.48;
      cam.position.set(
        -10 + distance * Math.cos(angle),
        2.55 + 0.35 * Math.sin(t),
        z + 0.7 + distance * Math.sin(angle),
      );
      cam.lookAt(-10, 1.4, z + 0.7);
      cam.setViewOffset(
        width,
        height,
        -width * 0.155,
        height * 0.138,
        width,
        height,
      );
      this.cars.forEach(
        (car, i) =>
          (car.mesh.userData.driver.rotation.y = 0.21 * Math.sin(t * 2.3 + i)),
      );
      return;
    }

    if (this.phase === "finished") {
      const cam = this.stadiumCam,
        hero = this.cars[this.winnerId];
      const a =
        hero.heading + 0.68 + Math.sin(performance.now() * 0.00065) * 0.28;
      cam.position.set(
        hero.pos.x + Math.sin(a) * 9,
        hero.pos.y + 3.2,
        hero.pos.z + Math.cos(a) * 9,
      );
      cam.lookAt(hero.pos.x, hero.pos.y + 1.94, hero.pos.z);
      cam.setViewOffset(
        innerWidth,
        innerHeight,
        -innerWidth * 0.216,
        0,
        innerWidth,
        innerHeight,
      );
      hero.mesh.userData.driver.rotation.y =
        Math.sin(performance.now() * 0.003) * 0.48;
      hero.mesh.userData.crownGroup.rotation.y += dt * 2;
      return;
    }
    if (this.paused) return;

    if (this.phase === "countdown") {
      this.countdownTimer -= dt;
      const num = Math.ceil(this.countdownTimer);
      if (num !== this.lastCountdownInt && num >= 0) {
        this.lastCountdownInt = num;
        this.elCountdown.classList.remove("hidden");
        if (num > 0) {
          this.elCountdown.textContent = String(num);
          this.elCountdown.style.color = "#ffc928";
          audio.countdown(false);
          this.setArchLights(4 - num, 0xff3b5c);
        } else {
          this.elCountdown.textContent = "GO!";
          this.elCountdown.style.color = "#22e58a";
          audio.countdown(true);
          this.setArchLights(3, 0x22e58a);
        }
      }
      if (this.countdownTimer <= -0.35) {
        this.phase = "playing";
        this.elCountdown.classList.add("hidden");
      }
      this.updateCarMeshes(dt);
      return;
    }

    // Playing or Pit Stop
    if (this.phase === "pitstop") {
      this.updatePitStop(dt);
      this.resolveCarCollisions();
      if (this.modeId === "race") this.updateRaceProgress();
      if (this.modeId === "soccer" && this.goalFreeze <= 0)
        this.updateSoccerBall(dt);
      if (this.modeId === "crown") this.updateCrownMode(dt);
    } else if (this.phase === "playing") {
      this.elapsed += dt;
      if (this.durationSec > 0) {
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        // Auto-trigger Mid-Match Pit Stop at halfway!
        if (
          !this.pitDoneThisMatch &&
          this.timeLeft <= this.durationSec * 0.5 &&
          this.durationSec >= 90
        ) {
          this.triggerPitStop();
          return;
        }
        if (this.timeLeft <= 0) {
          this.finishMatch();
          return;
        }
        this.updateClockDrama();
      }

      if (this.goalFreeze > 0) {
        this.goalFreeze -= dt;
        if (this.goalFreeze <= 0) {
          this.resetSoccerKickoff();
        }
      } else {
        this.cars.forEach((car) => this.updateSingleCar(car, dt));
        this.resolveCarCollisions();
        if (this.modeId === "race") this.updateRaceProgress();
        if (this.modeId === "soccer") this.updateSoccerBall(dt);
        if (this.modeId === "crown") this.updateCrownMode(dt);
      }
    }

    this.updateCarMeshes(dt);
    this.updateHud();
  }

  setArchLights(litCount, colorHex) {
    if (!this.worldMeta?.startLights?.length) return;
    this.worldMeta.startLights.forEach((bulb, idx) => {
      bulb.material.color.setHex(idx < litCount ? colorHex : 0x334155);
    });
  }

  reward(car, text, time = 1.15) {
    car.reward = text;
    car.rewardTime = time;
  }

  updateSingleCar(car, dt) {
    car.teamTurbo = Math.max(0, car.teamTurbo - dt);
    car.rewardTime = Math.max(0, car.rewardTime - dt);
    car.kick = Math.max(0, car.kick - dt * 3);
    car.landing = Math.max(0, car.landing - dt * 4);
    // Tick timers
    if (car.boostTimer > 0) car.boostTimer = Math.max(0, car.boostTimer - dt);
    if (car.freezeTimer > 0)
      car.freezeTimer = Math.max(0, car.freezeTimer - dt);
    if (car.reverseTimer > 0)
      car.reverseTimer = Math.max(0, car.reverseTimer - dt);
    if (car.shieldTimer > 0)
      car.shieldTimer = Math.max(0, car.shieldTimer - dt);
    if (car.shockTimer > 0) car.shockTimer = Math.max(0, car.shockTimer - dt);

    let steer = 0;
    let throttle = 0;
    let wantsPower = false;
    let wantsDrift = false;

    if (this.isBot[car.id]) {
      const ai = this.computeBotInput(car, dt);
      steer = ai.steer;
      throttle = ai.throttle;
      wantsPower = ai.wantsPower;
    } else {
      const inp = this.input.pollPlayer(car.id);
      steer = inp.steer;
      throttle = inp.throttle;
      wantsPower = inp.justPower;
      wantsDrift = inp.drift;
    }

    if (wantsPower && car.heldPower && car.freezeTimer <= 0) {
      const pId = car.heldPower;
      car.heldPower = null;
      this.executePower(car, pId, car.heldTarget, car.fromCrew);
      if (car.fromCrew) car.crewUses++;
      if (car.fromCrew && car.crewUses % 3 === 0) {
        car.teamTurbo = 2.4;
        car.boostTimer = Math.min(6, car.boostTimer + 2.4);
        car.speed = Math.max(43, car.speed);
        this.reward(car, "TEAM TURBO!", 2.4);
        audio.pitDone();
        this.effects.emit(
          car.pos.x,
          car.pos.y + 1,
          car.pos.z,
          0x66efff,
          45,
          11,
        );
        this.input.rumble(car.id, 0.45, 0.8, 320);
      }
      car.fromCrew = false;
      car.heldTarget = null;
    }

    // Freeze stops the car completely!
    if (car.freezeTimer > 0) {
      car.speed = 0;
      car.vel.set(0, 0, 0);
      car.wake = 0;
      car.driftCharge = 0;
      car.drifting = false;
      if (car.grounded) return;
      throttle = steer = 0;
      wantsDrift = false;
    }

    // Reverse Curse flips both steering AND throttle!
    if (car.reverseTimer > 0) {
      steer = -steer;
      throttle = -throttle;
    }

    if (this.modeId === "race") {
      const drafting = inWake(car, this.cars) && car.boostTimer <= 0;
      car.wake = Math.max(0, car.wake + dt * (drafting ? 1 : -2.6));
      if (car.wake >= 0.9) {
        car.wake = 0;
        car.boostTimer = 1.55;
        audio.boost();
        this.reward(car, "SPEED BOOST!");
        this.input.rumble(car.id, 0.2, 0.4, 115);
      }
    }
    car.steering +=
      (steer - car.steering) * (1 - Math.exp(-dt * (steer ? 12 : 19)));
    steer = car.steering;
    const wasDrifting = car.drifting;
    car.drifting =
      wantsDrift &&
      Math.abs(car.speed) > 16 &&
      Math.abs(steer) > 0.18 &&
      car.grounded;
    if (car.drifting) car.driftCharge = Math.min(2.4, car.driftCharge + dt);
    else if (wasDrifting) {
      if (car.driftCharge > 0.7) {
        car.boostTimer = Math.max(
          car.boostTimer,
          car.driftCharge > 1.3 ? 2.2 : 1,
        );
        this.reward(car, car.driftCharge > 1.3 ? "SUPER DRIFT" : "DRIFT TURBO");
        audio.boost();
      }
      car.driftCharge = 0;
    }
    car.steerVisual = steer;
    const boostMult = car.boostTimer > 0 ? 1.52 : 1.0;
    const maxSpeed = 36 * boostMult;
    if (car.grounded) car.speed -= Math.sin(car.incline) * 12 * dt;
    const accel = 44 * boostMult;

    if (Math.abs(throttle) > 0.05) {
      car.speed += throttle * accel * dt;
    } else {
      car.speed *= Math.pow(0.24, dt);
    }
    car.speed = Math.max(-18, Math.min(maxSpeed, car.speed));

    // Steering feels snappy at any speed
    const turnDir = car.speed >= -1 ? 1 : -1;
    const turnSpeed =
      2.65 * (0.45 + 0.55 * Math.min(1, Math.abs(car.speed) / 14));
    car.heading -= steer * turnSpeed * turnDir * dt * (car.drifting ? 1.22 : 1);

    const fwdX = Math.sin(car.heading);
    const fwdZ = Math.cos(car.heading);

    // Blend velocity for subtle arcade drift + shockwave knockback decay
    car.vel.x = THREE.MathUtils.lerp(
      car.vel.x,
      fwdX * car.speed,
      Math.min(1, dt * (car.drifting ? 2.7 : 8)),
    );
    car.vel.z = THREE.MathUtils.lerp(
      car.vel.z,
      fwdZ * car.speed,
      Math.min(1, dt * (car.drifting ? 2.7 : 8)),
    );

    car.pos.x += car.vel.x * dt;
    car.pos.z += car.vel.z * dt;

    this.constrainCarToArena(car);
    if (this.modeId === "race") {
      const r = this.worldMeta.rampZones[0];
      const distance = Math.hypot(car.pos.x - r.x, car.pos.z - r.z);
      if (car.grounded) {
        car.pos.y = car.floorY;
        if (distance < r.radius && car.speed > 14 && !car.rampLocked) {
          car.rampLocked = true;
          car.yVel = 13;
          car.grounded = false;
          car.airtime = 0;
          car.boostTimer = Math.max(car.boostTimer, 1.2);
          audio.boost();
        }
      } else {
        car.airtime += dt;
        if (
          !car.trick &&
          car.airtime < 0.45 &&
          (wantsDrift || (this.isBot[car.id] && car.airtime > 0.13))
        ) {
          car.trick = car.airtime;
          audio.shield();
        }
        car.yVel -= 34 * dt;
        car.pos.y += car.yVel * dt;
        if (car.pos.y <= car.floorY) {
          car.pos.y = car.floorY;
          car.yVel = 0;
          car.grounded = true;
          car.landing = 1;
          this.input.rumble(car.id, 0.55, 0.7, 145);
          this.effects.emit(
            car.pos.x,
            car.pos.y + 0.2,
            car.pos.z,
            0xffc057,
            18,
            8,
          );
          if (car.trick) {
            car.boostTimer = 2.1;
            this.reward(car, "PERFECT LANDING");
            audio.boost();
          }
          car.trick = 0;
          car.airtime = 0;
        }
      }
      if (distance > 10) car.rampLocked = false;
    }

    // Check Boost Pads
    this.worldMeta.boostPads.forEach((pad) => {
      const dx = car.pos.x - pad.x;
      const dz = car.pos.z - pad.z;
      if (dx * dx + dz * dz < pad.radius * pad.radius && car.boostTimer < 1.3) {
        car.boostTimer = 1.8;
        car.speed = Math.max(car.speed, 44);
        audio.boost();
        this.input.rumble(car.id, 0.3, 0.55, 120);
      }
    });

    // Check Power Crates
    this.worldMeta.itemCrates.forEach((crate) => {
      if (crate.cooldown > 0 || car.heldPower) return;
      const dx = car.pos.x - crate.x;
      const dz = car.pos.z - crate.z;
      if (dx * dx + dz * dz < 8.5) {
        crate.cooldown = 7.5;
        if (!car.heldPower) {
          const picked =
            POWER_LIST[Math.floor(Math.random() * POWER_LIST.length)];
          car.heldPower = picked.id;
          audio.shield();
          this.input.rumble(car.id, 0.25, 0.3, 90);
        }
      }
    });
  }

  constrainCarToArena(car) {
    if (this.modeId === "race" && this.worldMeta?.trackSamples?.length) {
      // Soft track boundaries so kids never get lost off-map!
      const { sample, offset, t } = projectTrack(
        this.worldMeta.trackSamples,
        car.pos,
      );
      car.floorY = elevation(t);
      const facing =
        sample.tangent.x * Math.sin(car.heading) +
        sample.tangent.z * Math.cos(car.heading);
      car.incline = slope(t, this.worldMeta.trackLength) * facing;
      const excess = Math.abs(offset) - (TRACK_HALF_WIDTH + 0.36);
      if (excess > 0) {
        const side = Math.sign(offset);
        const nx = side * sample.right.x,
          nz = side * sample.right.z;
        car.pos.x -= excess * nx;
        car.pos.z -= excess * nz;
        const impact = Math.max(0, nx * car.vel.x + nz * car.vel.z);
        car.vel.x -= nx * impact * 1.22;
        car.vel.z -= nz * impact * 1.22;
        if (impact > 6 && !car.kick) {
          car.kick = 1;
          car.speed *= 0.85;
          this.effects.emit(
            car.pos.x + nx,
            car.pos.y + 0.54,
            car.pos.z + nz,
            0xffaf41,
            12,
            5,
          );
          audio.bump();
          this.input.rumble(car.id, 0.6, 0.45, 105);
        }
        // Guide the nose along the wall so a beginner can recover at full throttle.
        const angle =
          Math.atan2(sample.tangent.x, sample.tangent.z) +
          (facing < -0.2 ? Math.PI : 0);
        const diff = angle - car.heading;
        car.heading += Math.atan2(Math.sin(diff), Math.cos(diff)) * 0.27;
      }
    } else if (this.modeId === "soccer") {
      const halfW = 41.2;
      const halfH = 27.2;
      if (Math.abs(car.pos.x) > halfW) {
        car.pos.x = Math.sign(car.pos.x) * halfW;
        car.vel.x *= -0.5;
      }
      if (Math.abs(car.pos.z) > halfH) {
        car.pos.z = Math.sign(car.pos.z) * halfH;
        car.vel.z *= -0.5;
      }
    } else if (this.modeId === "crown") {
      const maxR = 45.5;
      const r = Math.hypot(car.pos.x, car.pos.z);
      if (r > maxR) {
        car.pos.x = (car.pos.x / r) * maxR;
        car.pos.z = (car.pos.z / r) * maxR;
        car.vel.multiplyScalar(-0.45);
      }
      // Bounce off the 4 neon pillars
      [
        [-19, -19],
        [19, -19],
        [-19, 19],
        [19, 19],
      ].forEach(([px, pz]) => {
        const dx = car.pos.x - px;
        const dz = car.pos.z - pz;
        const d = Math.hypot(dx, dz);
        if (d < 4.5 && d > 0.01) {
          car.pos.x = px + (dx / d) * 4.5;
          car.pos.z = pz + (dz / d) * 4.5;
        }
      });
    }
  }

  resolveCarCollisions() {
    for (let i = 0; i < this.cars.length; i++) {
      for (let j = i + 1; j < this.cars.length; j++) {
        const a = this.cars[i];
        const b = this.cars[j];
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const dist = Math.hypot(dx, dz);
        const minDist = 3.2;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = (minDist - dist) * 0.55;
          if (!a.pitActive) {
            a.pos.x -= nx * overlap * (b.pitActive ? 2 : 1);
            a.pos.z -= nz * overlap * (b.pitActive ? 2 : 1);
          }
          if (!b.pitActive) {
            b.pos.x += nx * overlap * (a.pitActive ? 2 : 1);
            b.pos.z += nz * overlap * (a.pitActive ? 2 : 1);
          }

          // Arcade bump impulse
          a.vel.x -= nx * 12;
          a.vel.z -= nz * 12;
          b.vel.x += nx * 12;
          b.vel.z += nz * 12;
          if (!a.kick && !b.kick) {
            a.kick = b.kick = 0.72;
            audio.bump();
            this.effects.emit(
              (a.pos.x + b.pos.x) / 2,
              a.pos.y + 0.72,
              (a.pos.z + b.pos.z) / 2,
              0xffd77b,
              10,
              6,
            );
            this.input.rumble(a.id, 0.4, 0.3, 90);
            this.input.rumble(b.id, 0.4, 0.3, 90);
          }

          // In Crown Chase, ramming the holder steals the crown!
          if (this.modeId === "crown" && this.crownState.stealCooldown <= 0) {
            if (
              this.crownState.holder === a.id &&
              !b.pitActive &&
              b.freezeTimer <= 0
            ) {
              this.setCrownHolder(b);
            } else if (
              this.crownState.holder === b.id &&
              !a.pitActive &&
              a.freezeTimer <= 0
            ) {
              this.setCrownHolder(a);
            }
          }
        }
      }
    }
  }

  // ---------- Race Mode Progress ----------

  updateRaceProgress() {
    const samples = this.worldMeta.trackSamples;
    const total = samples.length;
    this.cars.forEach((car) => {
      let bestIdx = 0;
      let bestD2 = Infinity;
      for (let i = 0; i < total; i++) {
        const dx = car.pos.x - samples[i].pt.x;
        const dz = car.pos.z - samples[i].pt.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestIdx = i;
        }
      }
      const t = bestIdx / total;
      let delta = t - (car.trackT ?? t);
      if (delta < -0.5) delta += 1;
      if (delta > 0.5) delta -= 1;
      car.trackT = t;
      if (Math.abs(delta) < 0.12)
        car.totalProgress =
          Math.round((car.totalProgress + delta) * total) / total;
      const completed = Math.max(0, Math.floor(car.totalProgress));
      car.lap = completed + 1;
      if (completed > (car.completedLaps || 0)) {
        car.completedLaps = completed;
        audio.crown();
        this.showFeed(
          `LAP ${completed} COMPLETE · ${car.team.name}`,
          car.team.color,
        );
      }
      car.points = Math.max(0, Math.floor(car.totalProgress * 100));
    });

    const sorted = [...this.cars].sort(
      (a, b) => b.totalProgress - a.totalProgress,
    );
    sorted.forEach((c, idx) => {
      c.rank = idx + 1;
    });
  }

  // ---------- Courtyard Soccer ----------

  resetSoccerBall() {
    this.ball.pos.set(0, 3.2, 0);
    this.ball.vel.set(0, 0, 0);
    if (this.worldMeta?.ballMesh) {
      this.worldMeta.ballMesh.position.copy(this.ball.pos);
      this.worldMeta.ballShadow.position.set(0, 0.11, 0);
    }
  }

  resetSoccerKickoff() {
    this.resetSoccerBall();
    this.cars.forEach((c) => this.placeCarAtStart(c, "soccer"));
  }

  updateSoccerBall(dt) {
    const b = this.ball;
    // Car hits ball
    this.cars.forEach((car) => {
      const dx = b.pos.x - car.pos.x;
      const dz = b.pos.z - car.pos.z;
      const dist = Math.hypot(dx, dz);
      const hitDist = b.radius + 2.1;
      if (dist < hitDist && dist > 0.01) {
        const nx = dx / dist;
        const nz = dz / dist;
        b.pos.x = car.pos.x + nx * hitDist;
        b.pos.z = car.pos.z + nz * hitDist;
        const kickPower = Math.max(
          24,
          Math.abs(car.speed) * 1.45 + (car.boostTimer > 0 ? 18 : 0),
        );
        b.vel.x = nx * kickPower + car.vel.x * 0.45;
        b.vel.z = nz * kickPower + car.vel.z * 0.45;
        audio.bump();
        this.input.rumble(car.id, 0.55, 0.4, 130);
      }
    });

    b.pos.x += b.vel.x * dt;
    b.pos.z += b.vel.z * dt;
    b.vel.multiplyScalar(Math.pow(0.55, dt));

    const halfW = 43;
    const halfH = 29;
    const goalHalf = 9.5;

    // Bounce top & bottom
    if (Math.abs(b.pos.z) > halfH - b.radius) {
      b.pos.z = Math.sign(b.pos.z) * (halfH - b.radius);
      b.vel.z *= -0.82;
    }

    // Check goals vs end walls
    if (Math.abs(b.pos.x) > halfW - b.radius) {
      if (Math.abs(b.pos.z) < goalHalf) {
        // GOAL!!
        if (b.pos.x > 0) {
          // Ball entered Orange (right) goal → BLUE TEAM SCORES!
          this.soccerScore.blue += 1;
          this.cars.forEach((c) => {
            if (c.team.side === "blue") c.points += 100;
          });
          this.showFeed("⚽ GOAL FOR BLUE & GREEN TEAM!!", "#29b6ff");
        } else {
          // Ball entered Blue (left) goal → ORANGE TEAM SCORES!
          this.soccerScore.orange += 1;
          this.cars.forEach((c) => {
            if (c.team.side === "orange") c.points += 100;
          });
          this.showFeed("⚽ GOAL FOR RED & GOLD TEAM!!", "#ff7b29");
        }
        this.effects.emit(
          b.pos.x,
          5,
          b.pos.z,
          b.pos.x > 0 ? 0x3bbfff : 0xffab50,
          160,
          36,
        );
        audio.goal();
        this.cars.forEach((c) => this.input.rumble(c.id, 0.9, 0.7, 360));
        this.goalFreeze = 2.0;
        this.broadcastSnapshot();
      } else {
        b.pos.x = Math.sign(b.pos.x) * (halfW - b.radius);
        b.vel.x *= -0.82;
      }
    }

    if (this.worldMeta?.ballMesh) {
      this.worldMeta.ballMesh.position.set(b.pos.x, 3.2, b.pos.z);
      this.worldMeta.ballShadow.position.set(b.pos.x, 0.11, b.pos.z);
      this.worldMeta.ballMesh.rotation.z -= b.vel.x * dt * 0.28;
      this.worldMeta.ballMesh.rotation.x += b.vel.z * dt * 0.28;
    }
  }

  // ---------- King of the Crown Mode ----------

  setCrownHolder(car) {
    this.crownState.holder = car.id;
    this.effects.emit(car.pos.x, car.pos.y + 3, car.pos.z, 0xffd65f, 35, 10);
    this.crownState.stealCooldown = 1.25;
    audio.crown();
    this.input.rumble(car.id, 0.5, 0.6, 180);
    this.showFeed(`👑 ${car.team.name} STOLE THE CROWN!`, car.team.color);
  }

  dropCrownFrom(car) {
    if (this.crownState.holder !== car.id) return;
    this.crownState.holder = -1;
    this.crownState.stealCooldown = 0.8;
    const angle = Math.random() * Math.PI * 2;
    this.crownState.pos.set(
      THREE.MathUtils.clamp(car.pos.x + Math.cos(angle) * 10, -34, 34),
      0,
      THREE.MathUtils.clamp(car.pos.z + Math.sin(angle) * 10, -34, 34),
    );
    this.showFeed(`👑 ${car.team.name} DROPPED THE CROWN!`, "#ffc928");
  }

  updateCrownMode(dt) {
    if (this.crownState.stealCooldown > 0) {
      this.crownState.stealCooldown = Math.max(
        0,
        this.crownState.stealCooldown - dt,
      );
    }

    const pickup = this.worldMeta?.crownPickup;
    if (this.crownState.holder === -1) {
      if (pickup) {
        pickup.visible = true;
        pickup.position.set(this.crownState.pos.x, 0, this.crownState.pos.z);
        pickup.rotation.y += dt * 2.2;
      }
      // Check pickup
      for (const car of this.cars) {
        if (car.pitActive || car.freezeTimer > 0) continue;
        const d = Math.hypot(
          car.pos.x - this.crownState.pos.x,
          car.pos.z - this.crownState.pos.z,
        );
        if (d < 4.5 && this.crownState.stealCooldown <= 0) {
          this.setCrownHolder(car);
          break;
        }
      }
    } else {
      if (pickup) pickup.visible = false;
      const holder = this.cars[this.crownState.holder];
      if (holder && !holder.pitActive) {
        holder.points += dt * 10;
      }
    }

    const sorted = [...this.cars].sort((a, b) => b.points - a.points);
    sorted.forEach((c, idx) => {
      c.rank = idx + 1;
    });
  }

  // ---------- Simple Smart AI Bots (for solo testing or partial teams) ----------

  computeBotInput(car, dt) {
    let targetX = 0;
    let targetZ = 0;
    let wantsPower = false;

    if (car.heldPower) {
      car.botPowerDelay -= dt;
      if (car.botPowerDelay <= 0) {
        wantsPower = true;
        car.botPowerDelay = 2.5 + Math.random() * 3;
      }
    }

    if (this.modeId === "race" && this.worldMeta?.trackCurve) {
      const t = projectTrack(this.worldMeta.trackSamples, car.pos).t;
      const ahead = (t + 0.026 + Math.abs(car.speed) * 0.00024) % 1;
      const nextPt = this.worldMeta.trackCurve.getPointAt(ahead);
      const tangent = this.worldMeta.trackCurve.getTangentAt(ahead);
      const lane = 2.7 * Math.sin(t * 4 * Math.PI + car.id * 1.57);
      targetX = nextPt.x - tangent.z * lane;
      targetZ = nextPt.z + tangent.x * lane;
    } else if (this.modeId === "soccer") {
      // Aim slightly behind the ball relative to enemy goal
      const enemyGoalX = car.team.side === "blue" ? 43 : -43;
      const toBallX = this.ball.pos.x - enemyGoalX;
      const toBallZ = this.ball.pos.z;
      const len = Math.hypot(toBallX, toBallZ) || 1;
      targetX = this.ball.pos.x + (toBallX / len) * 3.5;
      targetZ = this.ball.pos.z + (toBallZ / len) * 3.5;
    } else {
      if (this.crownState.holder === -1) {
        targetX = this.crownState.pos.x;
        targetZ = this.crownState.pos.z;
      } else if (this.crownState.holder === car.id) {
        // Evade along outer ring
        const a = Math.atan2(car.pos.z, car.pos.x) + 0.9;
        targetX = Math.cos(a) * 32;
        targetZ = Math.sin(a) * 32;
      } else {
        const h = this.cars[this.crownState.holder];
        targetX = h.pos.x;
        targetZ = h.pos.z;
      }
    }

    if (this.modeId === "crown") {
      const dx = targetX - car.pos.x,
        dz = targetZ - car.pos.z,
        distance = Math.hypot(dx, dz) || 1;
      const nx = dx / distance,
        nz = dz / distance;
      for (const [px, pz] of [
        [-19, -19],
        [19, -19],
        [-19, 19],
        [19, 19],
      ]) {
        const ox = px - car.pos.x,
          oz = pz - car.pos.z,
          along = ox * nx + oz * nz;
        const cross = Math.abs(ox * nz - oz * nx);
        if (along > 0 && along < Math.min(distance, 17) && cross < 6.5) {
          const side = car.id % 2 === 0 ? 1 : -1;
          targetX = px - nz * side * 9 + nx * 2;
          targetZ = pz + nx * side * 9 + nz * 2;
          break;
        }
      }
    }

    const desiredAngle = Math.atan2(targetX - car.pos.x, targetZ - car.pos.z);
    let diff = desiredAngle - car.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const steer = THREE.MathUtils.clamp(-diff * 1.9, -1, 1);
    const throttle = Math.abs(diff) > 1.7 ? 0.35 : 0.92;
    return { steer, throttle, wantsPower };
  }

  // ---------- Visual Updates & Cameras ----------

  updateCarMeshes(dt) {
    const t = performance.now() * 0.005;
    this.cars.forEach((car) => {
      car.mesh.position.set(car.pos.x, car.pos.y, car.pos.z);
      car.mesh.rotation.y = car.heading;

      const u = car.mesh.userData;

      // Pit Stop hydraulic lift + detached spinning wheels animation!
      u.shadow.position.y = 0.105 + car.floorY - car.pos.y;
      u.shadow.rotation.x = -Math.PI / 2 - car.incline;
      u.shadow.material.opacity = 1 / (1 + 0.28 * (car.pos.y - car.floorY));
      u.bodyGroup.rotation.y = car.trick
        ? THREE.MathUtils.smootherstep(car.airtime - car.trick, 0, 0.42) *
          Math.PI *
          2
        : 0;
      u.bodyGroup.rotation.y += car.drifting ? -car.steerVisual * 0.14 : 0;
      if (u.driver) {
        const lean = car.steerVisual * Math.min(1, Math.abs(car.speed) / 22);
        u.driver.rotation.z +=
          (lean * (car.drifting ? 0.32 : 0.16) - u.driver.rotation.z) *
          (1 - Math.exp(-10 * dt));
        u.driver.rotation.x =
          0.06 * Math.sin(t * 3) * Math.abs(lean) +
          car.landing * 0.27 +
          car.kick * 0.12;
        u.driver.rotation.y = -lean * 0.35;
      }
      const targetLift = car.pitActive ? 1.15 : -0.12 * car.landing;
      u.bodyGroup.position.y = THREE.MathUtils.lerp(
        u.bodyGroup.position.y,
        targetLift,
        Math.min(1, dt * 10),
      );
      u.pitJack.visible = car.pitActive || u.bodyGroup.position.y > 0.12;

      const roll = car.pitActive
        ? 0
        : -car.steerVisual * Math.min(1, Math.abs(car.speed) / 30) * 0.075;
      u.bodyGroup.rotation.z = THREE.MathUtils.lerp(
        u.bodyGroup.rotation.z,
        roll,
        Math.min(1, dt * 8),
      );
      u.bodyGroup.rotation.x = THREE.MathUtils.lerp(
        u.bodyGroup.rotation.x,
        car.grounded ? -car.incline + 0.06 * car.landing : -car.yVel * 0.014,
        Math.min(1, dt * 6),
      );
      u.wheels.forEach((wg, wIdx) => {
        const home = wg.userData.home;
        const detached = car.pitActive && wIdx >= car.pitBolts;
        const targetX = home.x + (detached ? wg.userData.side * 1.35 : 0);
        wg.position.x = THREE.MathUtils.lerp(
          wg.position.x,
          targetX,
          Math.min(1, dt * 12),
        );
        if (wIdx < 2) wg.rotation.y = -car.steerVisual * 0.3;
        wg.rotation.x += (detached ? 14 : car.speed * 0.45) * dt;
      });

      // Sparks burst when a tire bolt locks in!
      if (car.pitSparkTimer > 0) {
        car.pitSparkTimer -= dt;
        u.sparks.visible = true;
        u.sparks.children.forEach((sp, idx) => {
          const a = idx * 0.55 + t * 4;
          const r = (0.35 - car.pitSparkTimer) * 7.5;
          sp.position.set(
            Math.cos(a) * r,
            0.8 + Math.sin(a * 2) * 0.6,
            Math.sin(a) * r,
          );
        });
      } else {
        u.sparks.visible = false;
      }

      // Power VFX
      u.boostGroup.visible = car.boostTimer > 0;
      if (u.boostGroup.visible) {
        u.boostGroup.scale.set(1, 1, 0.85 + Math.sin(t * 9) * 0.3);
      }

      u.iceBlock.visible = car.freezeTimer > 0;
      u.reverseRing.visible = car.reverseTimer > 0;
      if (u.reverseRing.visible) u.reverseRing.rotation.z += dt * 6;

      u.shieldDome.visible = car.shieldTimer > 0;
      if (u.shieldDome.visible) u.shieldDome.rotation.y += dt * 1.8;

      u.shockRing.visible = car.shockTimer > 0;
      if (u.shockRing.visible) {
        const p = 1 - car.shockTimer / 0.75;
        const grow = 1 - (1 - p) * (1 - p);
        u.shockRing.scale.set(2.2 + grow * 17, 2.2 + grow * 17, 1);
        u.shockRing.material.opacity = 0.85 * (1 - p) * (1 - p);
      }

      u.crownGroup.visible =
        this.modeId === "crown" && this.crownState.holder === car.id;
      if (u.crownGroup.visible) u.crownGroup.rotation.y += dt * 3;

      // Update per-player 3D camera
      const cam = this.cameras[car.id];
      const fovTarget = car.pitActive
        ? 52
        : car.boostTimer > 0
          ? 73
          : 58 + Math.abs(car.speed) * 0.13;
      cam.fov = THREE.MathUtils.lerp(cam.fov, fovTarget, Math.min(1, dt * 4));
      if (car.pitActive) {
        // Slow swing around the rear quarter of the car on its jacks. A full
        // orbit used to put the lens inside stands, pillars and the viaduct.
        const sway = Math.sin(performance.now() * 0.0007 + car.id * 1.7) * 1.05;
        // Keep the first clear side; switching sides mid-service would jolt.
        if (car.pitCamSide === undefined)
          car.pitCamSide =
            [0, 1.3, -1.3, 2.6, -2.6, Math.PI].find(
              (side) =>
                !this.cameraBlocked(
                  car,
                  car.pos.x + Math.sin(car.heading + Math.PI + side) * 7.6,
                  car.pos.z + Math.cos(car.heading + Math.PI + side) * 7.6,
                ),
            ) ?? 0;
        const swing = car.heading + Math.PI + car.pitCamSide + sway * 0.6;
        cam.position.set(
          car.pos.x + Math.sin(swing) * 7.6,
          car.pos.y + 4.6,
          car.pos.z + Math.cos(swing) * 7.6,
        );
        this.constrainCamera(car, cam.position);
        cam.lookAt(car.pos.x, car.pos.y + 1.2, car.pos.z);
      } else {
        // Dampen steering without letting forward speed shrink the kart.
        const approach =
          this.phase === "countdown"
            ? THREE.MathUtils.smootherstep(this.countdownTimer, 0.7, 3.4)
            : 0;
        const dist =
          (this.modeId === "race"
            ? 8.4 + Math.min(1, Math.abs(car.speed) / 38) * 0.85
            : 11.4) +
          approach * 5;
        const height =
          approach * 7 +
          (this.modeId === "race" ? 3.82 : 6.6) -
          car.landing * 0.47 +
          car.kick * Math.sin(t * 21) * 0.22;
        const pitch = car.grounded ? car.incline : 0;
        car.viewPitch =
          (car.viewPitch ?? 0) +
          (pitch - (car.viewPitch ?? 0)) * (1 - Math.exp(-dt * 9));
        const turn = car.heading - (car.cameraHeading ?? car.heading);
        car.cameraHeading =
          (car.cameraHeading ?? car.heading) +
          Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-10 * dt));
        cam.position.set(
          car.pos.x - Math.sin(car.cameraHeading) * dist,
          car.pos.y + height - car.viewPitch * dist,
          car.pos.z - Math.cos(car.cameraHeading) * dist,
        );
        this.constrainCamera(car, cam.position);
        cam.lookAt(
          car.pos.x + Math.sin(car.heading) * 6,
          car.pos.y + 1.25 + car.viewPitch * 6,
          car.pos.z + Math.cos(car.heading) * 6,
        );
        cam.rotateZ(-roll * 0.65 + car.kick * 0.028 * Math.sin(t * 19));
      }
    });

    // Shared stadium camera (for Soccer / Crown when toggled)
    if (!this.splitScreen) {
      if (this.modeId === "soccer") {
        this._camTarget.set(this.ball.pos.x * 0.25, 58, 56);
        this.stadiumCam.position.lerp(this._camTarget, Math.min(1, dt * 4));
        this.stadiumCam.lookAt(
          this.ball.pos.x * 0.35,
          2,
          this.ball.pos.z * 0.25,
        );
      } else {
        this._camTarget.set(0, 68, 66);
        this.stadiumCam.position.lerp(this._camTarget, Math.min(1, dt * 4));
        this.stadiumCam.lookAt(0, 2, 0);
      }
    }
  }

  cameraBlocked(car, x, z) {
    if (this.modeId !== "crown") return false;
    return CROWN_PILLARS.some(([px, pz]) => {
      if (Math.hypot(x - px, z - pz) < 5.4) return true;
      const vx = x - car.pos.x,
        vz = z - car.pos.z;
      const along =
        ((px - car.pos.x) * vx + (pz - car.pos.z) * vz) / (vx * vx + vz * vz);
      return (
        along > 0 &&
        along < 1 &&
        Math.hypot(car.pos.x + vx * along - px, car.pos.z + vz * along - pz) <
          3.6
      );
    });
  }

  // Keep a chase or pit camera out of solid scenery. Obstacles are analytic so
  // four cameras cost a few multiplications instead of mesh raycasts.
  constrainCamera(car, pos) {
    const fx = car.pos.x,
      fz = car.pos.z;
    if (this.modeId === "race" && this.worldMeta?.trackSamples?.length) {
      const { sample, offset, t } = projectTrack(
        this.worldMeta.trackSamples,
        pos,
      );
      const limit = TRACK_HALF_WIDTH + 1.4;
      if (Math.abs(offset) > limit) {
        const pull = Math.abs(offset) - limit;
        pos.x -= Math.sign(offset) * sample.right.x * pull;
        pos.z -= Math.sign(offset) * sample.right.z * pull;
        pos.y += Math.min(3, pull * 0.45);
      }
      pos.y = Math.max(pos.y, elevation(t) + 2.4, car.pos.y + 2.2);
      return;
    }
    if (this.modeId === "crown") {
      const r = Math.hypot(pos.x, pos.z);
      if (r > 49) {
        pos.x *= 49 / r;
        pos.z *= 49 / r;
        pos.y += Math.min(4, (r - 49) * 0.5);
      }
      // Pull the lens in front of a pillar that stands between it and the car.
      for (const [px, pz] of CROWN_PILLARS) {
        const vx = pos.x - fx,
          vz = pos.z - fz;
        const len2 = vx * vx + vz * vz || 1;
        const along = ((px - fx) * vx + (pz - fz) * vz) / len2;
        if (along <= 0 || along >= 1.25) continue;
        const cx = fx + vx * along - px,
          cz = fz + vz * along - pz;
        const gap = Math.hypot(cx, cz);
        if (gap > 3.4) continue;
        const enter = along - Math.sqrt(3.4 * 3.4 - gap * gap) / Math.sqrt(len2);
        const keep = Math.max(0.32, Math.min(1, enter - 0.04));
        pos.x = fx + vx * keep;
        pos.z = fz + vz * keep;
        pos.y = Math.max(pos.y, 8.2);
      }
      // A pillar right beside the lens fills half the view: slide closer.
      for (let k = 0; k < 6; k++) {
        const near = CROWN_PILLARS.some(
          ([px, pz]) => Math.hypot(pos.x - px, pos.z - pz) < 5.2,
        );
        if (!near) break;
        pos.x = fx + (pos.x - fx) * 0.84;
        pos.z = fz + (pos.z - fz) * 0.84;
        pos.y = Math.max(pos.y, 7.6);
      }
      return;
    }
    if (this.modeId === "soccer") {
      pos.x = THREE.MathUtils.clamp(pos.x, -47, 47);
      pos.z = THREE.MathUtils.clamp(pos.z, -33, 33);
    }
  }

  // ---------- HUD & Rendering ----------

  buildSplitHud() {
    this.elSplitGrid.innerHTML = "";
    this.elSplitGrid.classList.toggle("stadium-mode", !this.splitScreen);
    this.quadEls = [];
    const slotKeyHints = ["WASD + E", "Arrows + RShift", "IJKL + O", "Numpad 8456 + 0"];
    TEAMS.forEach((team, i) => {
      const pane = document.createElement("div");
      pane.className = "quad-hud";
      pane.id = `quad-${i}`;
      pane.style.setProperty("--team-color", team.color);
      pane.innerHTML = `
        <div class="quad-top">
          <span class="quad-tag" style="background:${team.color}">P${i + 1} ${team.name}</span>
          <span class="quad-stat" id="quad-stat-${i}">1st</span>
          <span class="quad-power" id="quad-power-${i}"></span>
        </div>
        <div class="objective hidden" id="objective-${i}"><span></span><b>↑</b></div>
        <div class="quad-status" id="quad-status-${i}"></div>
        <div class="quad-pad-lost hidden" id="quad-pad-lost-${i}">
          <strong>🎮 CONTROLLER LOST</strong>
          <span>Reconnect &amp; press any button · or use <b>${slotKeyHints[i]}</b></span>
          <button type="button" class="pad-bot-btn">Switch P${i + 1} to Bot</button>
        </div>
        <div class="quad-telemetry"><strong id="speed-${i}">0</strong><span>KM/H</span><div class="drift-meter"><i id="drift-${i}"></i></div><small id="crew-delivery-${i}">CREW ONLINE</small></div>
        <div class="quad-pit hidden" id="quad-pit-${i}"></div>
      `;
      const padLostEl = pane.querySelector(`#quad-pad-lost-${i}`);
      padLostEl.querySelector(".pad-bot-btn").addEventListener("click", () => {
        this.isBot[i] = true;
        this.input.slotDisconnected[i] = false;
        this.showFeed(`🤖 P${i + 1} ${team.name} SWITCHED TO AI BOT`, team.color);
        this.updateHud(true);
      });
      this.elSplitGrid.appendChild(pane);
      const objective = pane.querySelector(`#objective-${i}`);
      this.quadEls.push({
        pane,
        statEl: pane.querySelector(`#quad-stat-${i}`),
        pwrEl: pane.querySelector(`#quad-power-${i}`),
        statusEl: pane.querySelector(`#quad-status-${i}`),
        padLostEl,
        pitEl: pane.querySelector(`#quad-pit-${i}`),
        speedEl: pane.querySelector(`#speed-${i}`),
        driftEl: pane.querySelector(`#drift-${i}`),
        crewEl: pane.querySelector(`#crew-delivery-${i}`),
        objective,
        objIcon: objective.firstElementChild,
        objArrow: objective.lastElementChild,
        cache: {},
      });
    });
    this.lastHudUpdate = 0;
  }

  updateHud(force = false) {
    const now = performance.now();
    if (!force && this.phase !== "pitstop" && now - this.lastHudUpdate < 80) {
      return;
    }
    this.lastHudUpdate = now;

    const pitButton = document.getElementById("btn-hud-pit");
    const pitLabel = this.phase === "pitstop" ? "Release all" : "🔧 Pit Stop";
    if (pitButton.textContent !== pitLabel) pitButton.textContent = pitLabel;
    if (this.durationSec > 0) {
      const seconds = Math.ceil(this.timeLeft);
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      const timerStr = `${m}:${String(s).padStart(2, "0")}`;
      if (this.elTimer._v !== timerStr) {
        this.elTimer._v = timerStr;
        this.elTimer.textContent = timerStr;
      }
      const urgent = this.timeLeft <= 20;
      if (this.elTimer._u !== urgent) {
        this.elTimer._u = urgent;
        this.elTimer.classList.toggle("urgent", urgent);
      }
    } else {
      const m = Math.floor(this.elapsed / 60);
      const s = Math.floor(this.elapsed % 60);
      const timerStr = `∞ ${m}:${String(s).padStart(2, "0")}`;
      if (this.elTimer._v !== timerStr) {
        this.elTimer._v = timerStr;
        this.elTimer.textContent = timerStr;
      }
      if (this.elTimer._u) {
        this.elTimer._u = false;
        this.elTimer.classList.remove("urgent");
      }
    }

    if (this.modeId === "soccer" && this.phase !== "pitstop") {
      if (this.elScoreBanner._h !== false) {
        this.elScoreBanner._h = false;
        this.elScoreBanner.classList.remove("hidden");
      }
      const scoreKey = this.soccerScore.blue + "-" + this.soccerScore.orange;
      if (this.elScoreBanner.dataset.score !== scoreKey) {
        this.elScoreBanner.dataset.score = scoreKey;
        this.elScoreBanner.innerHTML = `
        <span style="color:#29b6ff">BLUE &amp; GREEN ${this.soccerScore.blue}</span>
        <span class="dash">–</span>
        <span style="color:#ff7b29">${this.soccerScore.orange} RED &amp; GOLD</span>
      `;
      }
    } else if (this.elScoreBanner._h !== true) {
      this.elScoreBanner._h = true;
      this.elScoreBanner.classList.add("hidden");
    }

    const ord = ["", "1st", "2nd", "3rd", "4th"];
    this.cars.forEach((car, i) => {
      const q = this.quadEls[i];
      if (!q) return;
      const {
        pane,
        statEl,
        pwrEl,
        statusEl,
        padLostEl,
        pitEl,
        speedEl,
        driftEl,
        crewEl,
        objective,
        objIcon,
        objArrow,
        cache,
      } = q;

      const target =
        this.modeId === "soccer"
          ? this.ball.pos
          : this.modeId === "crown" && this.crownState.holder !== i
            ? (this.cars[this.crownState.holder]?.pos ?? this.crownState.pos)
            : null;
      const hideObj = !target;
      if (cache.hideObj !== hideObj) {
        cache.hideObj = hideObj;
        objective.classList.toggle("hidden", hideObj);
      }
      if (target) {
        const icon = this.modeId === "soccer" ? "⚽" : "👑";
        if (cache.objIcon !== icon) {
          cache.objIcon = icon;
          objIcon.textContent = icon;
        }
        const bearing = Math.atan2(target.x - car.pos.x, target.z - car.pos.z);
        const deg = Math.round(((car.heading - bearing) * 180) / Math.PI);
        if (cache.objDeg !== deg) {
          cache.objDeg = deg;
          objArrow.style.transform = `rotate(${deg}deg)`;
        }
      }

      let statStr = "";
      if (this.modeId === "race") {
        statStr = `${ord[car.rank] || ""} · LAP ${car.lap}`;
        if (cache.rank && cache.rank !== car.rank) {
          statEl.classList.remove("rank-up", "rank-down");
          statEl.classList.add(car.rank < cache.rank ? "rank-up" : "rank-down");
        }
        cache.rank = car.rank;
      } else if (this.modeId === "soccer") {
        statStr = car.team.side === "blue" ? "BLUE + GREEN TEAM" : "RED + GOLD TEAM";
      } else {
        const hasCrown = this.crownState.holder === i;
        statStr = `${hasCrown ? "👑 " : ""}${Math.floor(car.points)} pts`;
      }
      if (cache.stat !== statStr) {
        cache.stat = statStr;
        statEl.textContent = statStr;
      }

      const pwrKey = car.heldPower || "";
      if (cache.pwr !== pwrKey) {
        cache.pwr = pwrKey;
        if (car.heldPower) {
          const p = POWERS[car.heldPower];
          pwrEl.textContent = `${p.icon} ${p.name} [X/RB]`;
          pwrEl.style.background = p.color;
          pwrEl.style.color = "#091021";
        } else {
          pwrEl.textContent = "";
          pwrEl.style.background = "transparent";
        }
      }

      const spdStr = String(Math.round(Math.abs(car.speed) * 3));
      if (cache.spd !== spdStr) {
        cache.spd = spdStr;
        speedEl.textContent = spdStr;
      }

      const driftPct = Math.round(
        Math.min(
          100,
          (car.drifting
            ? car.driftCharge / 1.3
            : car.wake > 0
              ? car.wake / 0.9
              : car.teamTurbo > 0
                ? car.teamTurbo / 2.4
                : (car.crewUses % 3) / 3) * 100,
        ),
      );
      if (cache.drift !== driftPct) {
        cache.drift = driftPct;
        driftEl.style.width = `${driftPct}%`;
      }

      const padWarn =
        !this.isBot[i] &&
        this.input.slotDisconnected[i] &&
        this.input.padAssignments[i] === null;
      const crewStr = padWarn
        ? "⚠️ CONTROLLER LOST"
        : car.drifting
          ? "DRIFT → RELEASE FOR TURBO"
          : car.wake > 0
            ? `SPEED BOOST ${Math.floor((car.wake / 0.9) * 100)}%`
            : `TEAM TURBO   ${car.crewUses % 3} / 3`;
      if (cache.crew !== crewStr) {
        cache.crew = crewStr;
        crewEl.textContent = crewStr;
      }
      if (cache.padWarn !== padWarn) {
        cache.padWarn = padWarn;
        pane.classList.toggle("pad-lost", padWarn);
        padLostEl.classList.toggle("hidden", !padWarn);
      }
      const turboOn = car.boostTimer > 0;
      if (cache.turbo !== turboOn) {
        cache.turbo = turboOn;
        pane.classList.toggle("turbo-view", turboOn);
      }

      let stText = "";
      let stCls = "quad-status";
      if (
        car.freezeTimer <= 0 &&
        (!car.grounded || car.rewardTime > 0 || car.wake > 0.15)
      ) {
        stText = !car.grounded
          ? car.trick
            ? "AIR SPIN!"
            : "LB / B • SPIN"
          : car.rewardTime > 0
            ? car.reward
            : "FOLLOWING BOOST";
        stCls = "quad-status boosted";
      } else if (car.freezeTimer > 0) {
        stText = `❄️ FROZEN ${car.freezeTimer.toFixed(1)}s`;
        stCls = "quad-status frozen";
      } else if (car.reverseTimer > 0) {
        stText = `🔄 REVERSED ${car.reverseTimer.toFixed(1)}s`;
        stCls = "quad-status reversed";
      } else if (car.boostTimer > 0) {
        stText = `⚡ TURBO BOOST!`;
        stCls = "quad-status boosted";
      } else if (car.shieldTimer > 0) {
        stText = `🛡️ SHIELD ON`;
        stCls = "quad-status shielded";
      }
      if (cache.stText !== stText) {
        cache.stText = stText;
        statusEl.textContent = stText;
      }
      if (cache.stCls !== stCls) {
        cache.stCls = stCls;
        statusEl.className = stCls;
      }

      // Pit stop mini-game prompt per quadrant!
      if (car.pitActive) {
        if (cache.pitHidden !== false) {
          cache.pitHidden = false;
          pitEl.classList.remove("hidden");
        }
        if (pitEl.dataset.bolts !== String(car.pitBolts)) {
          const nextSym = car.pitSequence[car.pitBolts];
          const wheelsHtml = [0, 1, 2, 3]
            .map(
              (w) =>
                `<span class="tire-dot ${w < car.pitBolts ? "done" : ""}">🛞</span>`,
            )
            .join("");
          pitEl.innerHTML = `
            <div class="pit-title">🔧 CHANGE TIRES (${car.pitBolts}/4)</div>
            <div class="pit-wheels">${wheelsHtml}</div>
            ${
              nextSym
                ? `<div class="pit-prompt">PRESS <span class="pit-btn-chip" style="background:${nextSym.color}">${nextSym.label}</span></div>`
                : ""
            }
          `;
          pitEl.dataset.bolts = car.pitBolts;
        }
      } else if (cache.pitHidden !== true) {
        cache.pitHidden = true;
        pitEl.classList.add("hidden");
        delete pitEl.dataset.bolts;
      }
    });
  }

  // Final-seconds tension: a call at 30 s, then a big 5-4-3-2-1 over the seam.
  updateClockDrama() {
    const sec = Math.ceil(this.timeLeft);
    if (sec === this.lastDramaSecond) return;
    this.lastDramaSecond = sec;
    if (sec === 30 && this.durationSec > 45) {
      this.showFeed("⏱ 30 SECONDS LEFT!", "#ffc928");
      audio.countdown();
    }
    if (sec <= 5 && sec > 0) {
      this.elFeed.classList.add("hidden");
      this.bannerTimer = 0;
      this.elCountdown.textContent = String(sec);
      this.elCountdown.style.color = sec <= 3 ? "#ff3b5c" : "#ffc928";
      this.elCountdown.classList.remove("hidden", "final-tick");
      void this.elCountdown.offsetWidth;
      this.elCountdown.classList.add("final-tick");
      audio.countdown();
    }
  }

  showFeed(text, color = "#29b6ff") {
    this.elFeed.textContent = text;
    this.elFeed.style.borderColor = color;
    this.elFeed.classList.remove("hidden");
    this.bannerTimer = 3.2;
  }

  finishMatch() {
    if (this.phase === "finished" || this.phase === "lobby") return;
    this.phase = "finished";
    this.paused = false;
    this.splitScreen = false;
    this.elHud.classList.add("hidden");
    this.winnerId = 0;
    audio.victory();
    this.elPitBanner.classList.add("hidden");
    this.elCountdown.classList.add("hidden");

    let winnerName = "RED";
    let topScore = 0;
    let rowsHtml = "";

    if (this.modeId === "soccer") {
      const blueWin = this.soccerScore.blue > this.soccerScore.orange;
      const tie = this.soccerScore.blue === this.soccerScore.orange;
      this.winnerId = blueWin ? 1 : 0;
      winnerName = tie ? "TIE" : blueWin ? "BLUE & GREEN" : "RED & GOLD";
      topScore = Math.max(this.soccerScore.blue, this.soccerScore.orange) * 100;
      const blueGoals =
        this.soccerScore.blue === 1
          ? "1 GOAL"
          : `${this.soccerScore.blue} GOALS`;
      const orangeGoals =
        this.soccerScore.orange === 1
          ? "1 GOAL"
          : `${this.soccerScore.orange} GOALS`;
      rowsHtml = `
        <div class="podium-row" style="border-color:#29b6ff"><strong>BLUE &amp; GREEN</strong><span>${blueGoals}</span></div>
        <div class="podium-row" style="border-color:#ff7b29"><strong>RED &amp; GOLD</strong><span>${orangeGoals}</span></div>
      `;
    } else {
      const score = (c) =>
        this.modeId === "race" ? c.totalProgress : c.points;
      const sorted = [...this.cars].sort((a, b) => score(b) - score(a));
      this.winnerId = sorted[0].id;
      winnerName =
        score(sorted[0]) === score(sorted[1]) ? "TIE" : sorted[0].team.name;
      topScore = Math.floor(sorted[0].points);
      const medals = ["🥇", "🥈", "🥉", "4th"];
      rowsHtml = sorted
        .map(
          (c, idx) => `
          <div class="podium-row" style="border-color:${c.team.color}">
            <span>${medals[idx]} <strong style="color:${c.team.color}">${c.team.name}</strong></span>
            <span>${this.modeId === "race" ? `LAP ${c.lap} · ` : ""}${Math.floor(c.points)} pts</span>
          </div>`,
        )
        .join("");
    }

    saveDayLeaderboardEntry({
      group: this.groupName,
      grade: this.grade,
      mode: this.modeId,
      winner: winnerName,
      score: topScore,
    });

    document.getElementById("finish-winner").textContent =
      winnerName === "TIE"
        ? "DRAW GAME!"
        : winnerName.includes("&")
          ? `${winnerName} WIN!`
          : `${winnerName} WINS!`;
    this.cars.forEach((c, i) => {
      c.mesh.visible = i === this.winnerId;
      c.grounded = true;
      c.pos.y = c.floorY;
      c.pitActive = false;
      c.airtime = c.trick = 0;
      c.boostTimer =
        c.shieldTimer =
        c.freezeTimer =
        c.reverseTimer =
        c.shockTimer =
          0;
    });
    // Keep the podium free of obstacles even if the winner finished next to a wall.
    const hero = this.cars[this.winnerId];
    hero.pos.set(-10, 0, this.modeId === "race" ? 56 : 0);
    hero.incline =
      hero.floorY =
      hero.landing =
      hero.kick =
      hero.steerVisual =
        0;
    hero.heading = Math.PI / 2;
    hero.drifting = false;
    if (this.worldMeta.crownPickup) this.worldMeta.crownPickup.visible = false;
    if (this.worldMeta.ballMesh) {
      this.worldMeta.ballMesh.visible = false;
      this.worldMeta.ballShadow.visible = false;
    }
    this.updateCarMeshes(1);
    hero.mesh.userData.crownGroup.visible = winnerName !== "TIE";
    if (winnerName !== "TIE")
      confetti({
        particleCount: 135,
        origin: { x: 0.72, y: 0.48 },
        spread: 115,
        colors: [hero.team.color, "#ffd43a", "#ffffff", "#3ceeff"],
        disableForReducedMotion: true,
      });
    document.getElementById("finish-standings").innerHTML = rowsHtml;
    this.elFinish.classList.remove("hidden");
    clearActiveMatch(this.sync.room);
    this.broadcastSnapshot();
  }

  broadcastSnapshot() {
    this.sync.send({
      type: "STATE_SNAPSHOT",
      state: {
        phase: this.phase,
        paused: this.paused,
        roundId: this.roundId,
        grade: this.grade,
        groupName: this.groupName,
        modeId: this.modeId,
        timeLeft: Math.ceil(this.timeLeft),
        durationSec: this.durationSec,
        soccerScore: this.soccerScore,
        cars: this.cars.map((c) => ({
          id: c.id,
          name: c.team.name,
          color: c.team.color,
          points: Math.floor(c.points),
          lap: c.lap,
          rank: c.rank,
          frozen: c.freezeTimer > 0,
          reversed: c.reverseTimer > 0,
          boosted: c.boostTimer > 0,
          shielded: c.shieldTimer > 0,
          pitActive: c.pitActive,
          pitBolts: c.pitBolts,
          pitChoices: c.pitChoices,
          heldPower: c.heldPower,
          crewUses: c.crewUses,
          crewDeliveries: c.crewDeliveries,
          teamTurbo: c.teamTurbo > 0,
          speed: Math.round(Math.abs(c.speed) * 3),
        })),
      },
    });
  }

  renderScene() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Update scene world matrices ONCE per frame instead of 4× across split-screen viewports.
    this.scene.updateMatrixWorld();

    if (this.phase === "lobby" || !this.splitScreen) {
      this.stadiumCam.updateMatrixWorld();
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, w, h);
      this.renderer.render(this.scene, this.stadiumCam);
      return;
    }

    // 4-Player Split-Screen WebGL Render (Single Context, 4 Scissors!)
    this.renderer.setScissorTest(true);
    const hw = Math.floor(w / 2);
    const hh = Math.floor(h / 2);
    const rects = [
      [0, hh, hw, h - hh],
      [hw, hh, w - hw, h - hh],
      [0, 0, hw, hh],
      [hw, 0, w - hw, hh],
    ];

    for (let i = 0; i < 4; i++) {
      const [x, y, rw, rh] = rects[i];
      const cam = this.cameras[i];
      const aspect = rw / Math.max(1, rh);
      if (
        Math.abs(cam.aspect - aspect) > 0.001 ||
        Math.abs((cam.userData.lastFov || 0) - cam.fov) > 0.01
      ) {
        cam.aspect = aspect;
        cam.userData.lastFov = cam.fov;
        cam.updateProjectionMatrix();
      }
      cam.updateMatrixWorld();
      this.renderer.setViewport(x, y, rw, rh);
      this.renderer.setScissor(x, y, rw, rh);
      const focus = this.cars[i];
      const vx = cam.position.x - focus.pos.x,
        vz = cam.position.z - focus.pos.z;
      const vLen2 = vx * vx + vz * vz || 1;
      for (const rival of this.cars) {
        if (rival === focus) continue;
        const dx = rival.pos.x - focus.pos.x,
          dz = rival.pos.z - focus.pos.z;
        const along = (dx * vx + dz * vz) / vLen2;
        rival.mesh.visible = !(
          (along > 0.12 &&
            along < 1.27 &&
            Math.hypot(dx - along * vx, dz - along * vz) < 2.4) ||
          Math.hypot(
            rival.pos.x - cam.position.x,
            rival.pos.z - cam.position.z,
          ) < 4.2
        );
      }
      this.renderer.render(this.scene, cam);
      for (const rival of this.cars) rival.mesh.visible = true;
    }
    this.renderer.setScissorTest(false);
  }

  drawMinimap() {
    const canvas = document.getElementById("minimap"),
      ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 220, 150);
    ctx.save();
    ctx.translate(110, 75);
    const scale =
      this.modeId === "soccer" ? 2.05 : this.modeId === "crown" ? 1.39 : 0.9;
    ctx.scale(scale, scale);
    ctx.strokeStyle = "#f7efda99";
    ctx.lineWidth = 4 / scale;
    ctx.beginPath();
    if (this.modeId === "race")
      this.worldMeta.trackSamples.forEach((s, i) => {
        if (i === 0) ctx.moveTo(s.pt.x, s.pt.z);
        else ctx.lineTo(s.pt.x, s.pt.z);
      });
    else if (this.modeId === "soccer") ctx.rect(-43, -29, 86, 58);
    else ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.closePath();
    ctx.stroke();
    if (this.modeId === "soccer") {
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(this.ball.pos.x, this.ball.pos.z, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.modeId === "crown") {
      const target =
        this.cars[this.crownState.holder]?.pos ?? this.crownState.pos;
      ctx.strokeStyle = "#ffda50";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(target.x, target.z, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const car of this.cars) {
      ctx.fillStyle = car.team.color;
      ctx.strokeStyle = "#172f3a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(car.pos.x, car.pos.z, 5 / scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  loop(now) {
    const rawDt = Math.max(1, now - this.lastTime);
    this.frameAverage = this.frameAverage * 0.98 + rawDt * 0.02;
    this.qualityClock += rawDt;
    if (
      this.autoQuality &&
      !this.fastMode &&
      this.qualityClock > 10000 &&
      this.phase === "playing" &&
      this.frameAverage > 29
    ) {
      this.fastMode = true;
      this.scene.environment = null;
      this.renderer.shadowMap.enabled = false;
      this.renderer.setPixelRatio(0.75);
      document.getElementById("btn-hud-perf").textContent = "⚡ Auto Fast";
    }
    if (now - this.lastSyncSent > 300) {
      this.lastSyncSent = now;
      this.broadcastSnapshot();
      this.drawMinimap();
      if (
        ["playing", "pitstop"].includes(this.phase) &&
        now - this.lastPersistSaved > 1000
      ) {
        this.lastPersistSaved = now;
        this.persistActiveMatch();
      }
      const linked = Date.now() - this.lastConsoleSeen < 3500;
      document.getElementById("screen-status").textContent = linked
        ? "TV 02 · MISSION CONTROL CONNECTED"
        : "TV 02 · OPEN MISSION CONTROL";
      document.getElementById("hud-link").textContent = linked
        ? "CREW LINK ●"
        : "CREW LINK ○";
      if (DEBUG)
        document.getElementById("hud-fps").textContent =
          `${Math.round(1000 / this.frameAverage)} FPS`;
      // Students see a clean broadcast; teacher buttons return on mouse use.
      this.elHud.classList.toggle(
        "teacher-tools",
        this.paused || Date.now() - this.lastPointerMove < 3500,
      );
      this.elHud.dataset.phase = this.phase;
    }
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.update(dt);
    audio.engine(this.cars, !this.paused && this.phase === "playing");
    this.effects.update(
      this.paused ? 0 : dt,
      this.cars,
      !this.paused && ["playing", "pitstop"].includes(this.phase),
    );
    this.renderScene();
    requestAnimationFrame((t) => this.loop(t));
  }
}

try {
  const game = new FaroTurboGame();
  if (new URLSearchParams(location.search).has("debug")) window.faroGame = game;
} catch (error) {
  console.error(error);
  document.getElementById("graphics-error").hidden = false;
}
