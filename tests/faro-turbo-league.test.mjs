import test from "node:test";
import assert from "node:assert/strict";
import {
  GRADE_BANKS,
  WORKSHOP_SENTENCES,
  PIT_CALLOUTS,
  completeSentence,
  pickQuestion,
  pickWorkshop,
  getPitCallout,
} from "../faro-turbo-league/src/questions.js";
import { TEAMS, POWERS, MODES } from "../faro-turbo-league/src/sync.js";

test("Faro Turbo League grade banks have valid single-answer questions and 1st grade literal translations", () => {
  for (const grade of [1, 2, 3]) {
    const bank = GRADE_BANKS[grade];
    assert.ok(
      bank && bank.questions.length >= 12,
      `Grade ${grade} should have at least 12 questions`,
    );
    for (const q of bank.questions) {
      assert.ok(q.prompt && q.explain, "Question needs prompt and explanation");
      assert.equal(
        q.options.length,
        3,
        "Each question must have 3 clean options",
      );
      assert.equal(
        new Set(q.options).size,
        3,
        `Duplicate options in: ${q.prompt}`,
      );
      assert.ok(q.answer >= 0 && q.answer < 3, "Valid answer index");
      if (grade === 1) {
        assert.ok(
          q.literal && q.literal.length > 4,
          `1st grade question needs literal Spanish translation: ${q.prompt}`,
        );
      }
    }
  }
});

test("pickQuestion cycles every question in a grade bank before repeating", () => {
  const used = new Set();
  const total = GRADE_BANKS[2].questions.length;
  const seen = new Set();
  for (let i = 0; i < total; i++) {
    const q = pickQuestion(2, used);
    seen.add(q.index);
  }
  assert.equal(
    seen.size,
    total,
    "Every question should appear once before cycling",
  );
  const next = pickQuestion(2, used);
  assert.ok(next.index >= 0 && next.index < total);
});

test("Faro Turbo League defines 4 teams, 3 modes, and all 5 Engineer powers", () => {
  assert.equal(TEAMS.length, 4);
  assert.equal(MODES.length, 3);
  assert.deepEqual(
    MODES.map((m) => m.id),
    ["race", "soccer", "crown"],
  );
  for (const id of ["boost", "freeze", "reverse", "shield", "shockwave"]) {
    assert.ok(POWERS[id], `Missing power ${id}`);
  }
});

test("dual-screen transport deduplicates commands and keeps snapshots after a command", async () => {
  const original = {
    window: globalThis.window,
    localStorage: globalThis.localStorage,
    BroadcastChannel: globalThis.BroadcastChannel,
  };
  const listeners = new Set(),
    channels = new Set(),
    values = new Map();
  globalThis.window = {
    location: { search: "?room=transport-test" },
    addEventListener: (_, f) => listeners.add(f),
    removeEventListener: (_, f) => listeners.delete(f),
  };
  globalThis.localStorage = {
    getItem: (k) => values.get(k) || null,
    setItem: (key, newValue) => {
      values.set(key, newValue);
      for (const fn of listeners) fn({ key, newValue });
    },
  };
  globalThis.BroadcastChannel = class {
    constructor(name) {
      this.name = name;
      channels.add(this);
    }
    postMessage(data) {
      for (const c of channels)
        if (c !== this && c.name === this.name) c.onmessage?.({ data });
    }
    close() {
      channels.delete(this);
    }
  };
  try {
    const { createSyncBus } = await import("../faro-turbo-league/src/sync.js");
    const received = [];
    const a = createSyncBus(() => {}),
      b = createSyncBus((msg) => received.push(msg));
    a.send({
      type: "STATE_SNAPSHOT",
      state: { phase: "playing", roundId: "r1" },
    });
    a.send({ type: "ENGINEER_PIT_INPUT", teamId: 0, choice: 1 });
    assert.equal(
      received.filter((m) => m.type === "ENGINEER_PIT_INPUT").length,
      1,
      "BC and storage must not double-fit a tire",
    );
    assert.equal(received.filter((m) => m.type === "STATE_SNAPSHOT").length, 1);
    assert.equal(
      b.readLastSnapshot().roundId,
      "r1",
      "commands must not replace the reload snapshot",
    );
    globalThis.window.location.search = "?room=other";
    const isolated = [];
    const c = createSyncBus((msg) => isolated.push(msg));
    a.send({ type: "ENGINEER_POWER", powerId: "boost" });
    assert.equal(isolated.length, 0, "rooms must not control each other");
    a.destroy();
    b.destroy();
    c.destroy();
    assert.equal(listeners.size, 0);
    assert.equal(channels.size, 0);
    globalThis.BroadcastChannel = class {
      constructor() {
        throw Error("unsupported");
      }
    };
    globalThis.window.location.search = "?room=safari";
    const fallback = [];
    const d = createSyncBus(() => {}),
      e = createSyncBus((msg) => fallback.push(msg));
    d.send({ type: "STATE_SNAPSHOT", state: { phase: "pitstop" } });
    d.send({ type: "ENGINEER_PIT_INPUT", teamId: 2, choice: 0 });
    assert.equal(
      fallback.length,
      2,
      "storage-only Safari gets snapshots and commands",
    );
    assert.equal(e.readLastSnapshot().phase, "pitstop");
    d.destroy();
    e.destroy();
  } finally {
    Object.assign(globalThis, original);
  }
});

test("crew questions prefer distinct prompts and complete each grade bank", () => {
  for (const grade of [1, 2, 3]) {
    const used = new Set(),
      visible = new Set();
    for (let i = 0; i < 4; i++) {
      const q = pickQuestion(grade, used, visible);
      assert.ok(!visible.has(q.index));
      visible.add(q.index);
    }
    const all = GRADE_BANKS[grade].questions.map((_, i) => i);
    const last = new Set(all.slice(1));
    assert.equal(pickQuestion(grade, last, new Set([0])).index, 0);
  }
});

test("spoken English workshop circuits and pit callouts cover Grades 1-3 cleanly", () => {
  for (const grade of [1, 2, 3]) {
    assert.ok(WORKSHOP_SENTENCES[grade].length >= 4);
    for (const w of WORKSHOP_SENTENCES[grade]) {
      assert.equal(w.chunks.length, 4);
      assert.ok(w.literal && w.literal.length > 5);
    }
    assert.equal(PIT_CALLOUTS[grade].length, 4);
    assert.ok(getPitCallout(grade, 3).line.length > 8);
    assert.equal(pickWorkshop(grade, 2).chunks.length, 4);
    const full = completeSentence(GRADE_BANKS[grade].questions[0]);
    assert.ok(!full.includes("___") && full.length > 8);
  }
});
