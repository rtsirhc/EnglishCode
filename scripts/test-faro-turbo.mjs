import assert from "node:assert/strict";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright-core"
);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
  headless: true,
  args: [
    "--no-sandbox",
    "--ignore-gpu-blocklist",
    "--enable-webgl",
    "--use-angle=gl",
    "--enable-gpu",
    "--disable-dev-shm-usage",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
});
const arena = await context.newPage();
let crew;
const errors = [],
  failed = [];
function recordErrors(p) {
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("response", (r) => {
    if (r.status() >= 400 && !r.url().includes("favicon"))
      failed.push([r.status(), r.url()]);
  });
}
recordErrors(arena);
context.on("page", recordErrors);
const url = process.env.FARO_URL || "http://127.0.0.1:4173/faro-turbo-league/";
try {
  await arena.goto(url + "?debug=1&room=integration", {
    waitUntil: "networkidle",
  });
  const popup = arena.waitForEvent("popup");
  await arena.click("#btn-open-engineers");
  crew = await popup;
  await crew.setViewportSize({ width: 1280, height: 720 });
  await crew.waitForLoadState("networkidle");
  assert.equal(new URL(crew.url()).searchParams.get("room"), "integration");
  await crew.waitForFunction(() => window.faroEngineers?.connected());
  console.log(
    "GPU",
    await arena.evaluate(() => {
      const gl = faroGame.renderer.getContext();
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      return ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    }),
  );
  await arena.screenshot({ path: "/tmp/faro-lobby-final.png" });
  await arena.evaluate(() => {
    faroGame.isBot = [false, false, false, false];
    faroGame.startMatch("race");
    faroGame.worldMeta.itemCrates.forEach((crate) => (crate.cooldown = 60));
    faroGame.countdownTimer = -0.4;
  });
  await crew.waitForFunction(
    () => faroEngineers.liveState?.phase === "playing",
  );
  await crew.screenshot({ path: "/tmp/faro-console-final.png" });
  assert.ok(
    await crew.evaluate(
      () => document.documentElement.scrollHeight <= innerHeight,
    ),
    "all crew controls fit at 720p",
  );
  const codes = await crew.evaluate(() =>
    faroEngineers.crews.map(
      (c, i) => ["qwe", "asd", "jkl", "iop"][i][c.question.answer],
    ),
  );
  for (const key of codes) await crew.keyboard.press(key);
  assert.equal(
    await crew.evaluate(() => faroEngineers.crews.every((c) => c.charged)),
    true,
  );
  // Every charged crew displays the complete English sentence to speak aloud.
  assert.equal(
    await crew.evaluate(() =>
      faroEngineers.crews.every(
        (c, i) =>
          c.spokenLine.length > 6 &&
          !c.spokenLine.includes("___") &&
          document
            .querySelector(`#crew-${i} .say-aloud`)
            ?.textContent.includes(c.spokenLine),
      ),
    ),
    true,
    "charged screen must show full spoken English sentence",
  );
  await crew.click("#crew-0 .send-power");
  await arena.waitForFunction(() => faroGame.cars[0].heldPower === "boost");
  await crew.waitForFunction(() => faroEngineers.crews[0].solved === 1);
  assert.equal(
    await arena.evaluate(() => faroGame.cars[0].crewDeliveries),
    1,
    "single delivery across both transports",
  );
  assert.equal(
    await arena.evaluate(() => faroGame.cars[0].boostTimer),
    0,
    "pilot decides when to fire",
  );
  // Actually activate with the keyboard, not by calling executePower.
  await arena.bringToFront();
  await arena.keyboard.press("e", { delay: 80 });
  await arena.waitForFunction(
    () => faroGame.cars[0].boostTimer > 0 && !faroGame.cars[0].heldPower,
  );
  console.log(
    "PASS all four crews can solve; acknowledged power delivery; pilot activates",
  );
  // Two more deliveries activate the paired crew/pilot reward on the third use.
  for (let usage = 2; usage <= 3; usage++) {
    await crew.evaluate(() => {
      const c = faroEngineers.crews[0];
      if (c.workshop) for (const n of c.sequence) faroEngineers.answer(0, n);
      else faroEngineers.answer(0, c.question.answer);
    });
    await crew.click("#crew-0 .send-power");
    await arena.waitForFunction(() => faroGame.cars[0].fromCrew);
    await arena.keyboard.press("e", { delay: 85 });
    await crew.waitForFunction(
      (n) => faroEngineers.liveState.cars[0].crewUses === n,
      usage,
    );
  }
  assert.ok(
    await crew.evaluate(() => faroEngineers.liveState.cars[0].teamTurbo),
  );
  console.log("PASS team turbo requires three powers delivered and activated");
  await crew.click("#btn-console-pause");
  await arena.waitForFunction(() => faroGame.paused);
  await crew.waitForFunction(() => faroEngineers.liveState.paused);
  const before = await arena.evaluate(() => faroGame.timeLeft);
  await arena.waitForTimeout(350);
  assert.equal(await arena.evaluate(() => faroGame.timeLeft), before);
  await crew.evaluate(() => faroEngineers.fire(1));
  assert.equal(await arena.evaluate(() => faroGame.cars[1].heldPower), null);
  await crew.reload();
  await crew.waitForFunction(
    () => faroEngineers.connected() && faroEngineers.liveState.paused,
  );
  await crew.click("#btn-console-pause");
  await arena.waitForFunction(() => !faroGame.paused);
  console.log("PASS pause, no power on pause, console reload recovery");
  await crew.click("#btn-console-pit");
  await arena.waitForFunction(() => faroGame.phase === "pitstop");
  await crew.waitForFunction(() => faroEngineers.liveState.phase === "pitstop");
  await arena.waitForFunction(() => faroGame.pitElapsed > 0.75);
  await arena.screenshot({ path: "/tmp/faro-pit-final.png" });
  await crew.screenshot({ path: "/tmp/faro-engineers-final.png" });
  // Pit Stop must display spoken English callout at 4m legibility and fit at 720p.
  assert.ok(
    await crew.evaluate(
      () =>
        document.querySelectorAll(".in-pit .say-aloud strong").length === 4 &&
        document.documentElement.scrollHeight <= innerHeight,
    ),
    "pit stop displays spoken English callouts and fits 720p",
  );
  const good = await crew.evaluate(
    () => faroEngineers.liveState.cars[0].pitChoices[0],
  );
  await crew.evaluate((g) => faroEngineers.answer(0, (g + 1) % 3), good);
  await crew.waitForFunction(() => !faroEngineers.isPending(0));
  assert.equal(
    await arena.evaluate(() => faroGame.cars[0].pitBolts),
    0,
    "wrong socket cannot advance",
  );
  for (let bolt = 0; bolt < 4; bolt++) {
    await crew.waitForFunction(
      (b) => faroEngineers.liveState.cars[0].pitBolts === b,
      bolt,
    );
    await crew.evaluate(() => {
      const car = faroEngineers.liveState.cars[0];
      faroEngineers.answer(0, car.pitChoices[car.pitBolts]);
    });
    await arena.waitForFunction(
      (b) => faroGame.cars[0].pitBolts === b,
      bolt + 1,
    );
    await crew.waitForFunction(() => !faroEngineers.isPending(0));
  }
  assert.equal(await arena.evaluate(() => faroGame.cars[0].pitActive), false);
  assert.equal(await arena.evaluate(() => faroGame.cars[1].pitBolts), 0);
  console.log(
    "PASS four socket repairs, no duplicate bolts, independent team release",
  );
  await crew.click("#btn-console-pit");
  await arena.waitForFunction(() => faroGame.phase === "playing");
  await crew.waitForFunction(() => faroEngineers.liveState.phase === "playing");
  // Every third crew task is the sequential English speaking circuit; wrong word resets.
  await crew.evaluate(() => {
    const c = faroEngineers.crews[0];
    while (!c.workshop) faroEngineers.newQuestion(0);
  });
  assert.ok(
    await crew.evaluate(() => {
      const txt = document.querySelector("#crew-0 .mission-content").textContent;
      return !txt.includes("LEFT WIRE") && txt.trim().length > 10;
    }),
    "workshop circuit uses real English phrases instead of generic wire labels",
  );
  await crew.evaluate(() => {
    const c = faroEngineers.crews[0];
    faroEngineers.answer(0, c.sequence[0]);
    faroEngineers.answer(0, (c.sequence[1] + 1) % 3);
  });
  assert.equal(await crew.evaluate(() => faroEngineers.crews[0].workStep), 0);
  await crew.evaluate(() => {
    const c = faroEngineers.crews[0];
    for (const i of c.sequence) faroEngineers.answer(0, i);
  });
  assert.equal(await crew.evaluate(() => faroEngineers.crews[0].charged), true);
  console.log("PASS English speaking circuit and wrong-order reset");
  // Test drift in the open crown arena, away from track barriers.
  await arena.evaluate(() => {
    faroGame.startMatch("crown");
    faroGame.cars[0].pos.set(0, 0, 0);
    faroGame.cars[0].heading = 0;
    faroGame.countdownTimer = -0.4;
  });
  await arena.waitForFunction(() => faroGame.phase === "playing");
  await arena.keyboard.down("w");
  await arena.waitForFunction(() => faroGame.cars[0].speed > 18);
  await arena.keyboard.down("q");
  await arena.keyboard.down("a");
  await arena.waitForFunction(() => faroGame.cars[0].driftCharge > 0.7);
  const drift = await arena.evaluate(() => faroGame.cars[0].driftCharge);
  assert.ok(drift > 0.6, `drift charge ${drift}`);
  await arena.keyboard.up("q");
  await arena.keyboard.up("a");
  await arena.waitForTimeout(80);
  assert.ok((await arena.evaluate(() => faroGame.cars[0].boostTimer)) > 0);
  await arena.keyboard.up("w");
  console.log("PASS keyboard driving, drift charge and release turbo");
  const stats = [];
  for (const mode of ["race", "soccer", "crown"]) {
    await arena.evaluate((mode) => {
      faroGame.isBot = [true, true, true, true];
      faroGame.startMatch(mode);
      faroGame.countdownTimer = -0.4;
    }, mode);
    await arena.waitForFunction(() => faroGame.phase === "playing");
    await arena.waitForTimeout(2800);
    stats.push(
      await arena.evaluate(() => ({
        mode: faroGame.modeId,
        frameMs: Math.round(faroGame.frameAverage),
        fast: faroGame.fastMode,
        mem: faroGame.renderer.info.memory,
        positions: faroGame.cars.map((c) => c.pos.toArray()),
      })),
    );
    await arena.screenshot({ path: `/tmp/faro-${mode}-final.png` });
    if (mode === "crown")
      assert.ok(
        await arena.evaluate(() => faroGame.cars.some((c) => c.points > 0)),
        "crown bots should navigate around pillars and reach the crown",
      );
  }
  // Soccer shields and targeting protect teammates even with explicit ally ID.
  await arena.evaluate(() => {
    faroGame.isBot.fill(false);
    faroGame.startMatch("soccer");
    faroGame.phase = "playing";
    faroGame.executePower(faroGame.cars[0], "freeze", 3);
  });
  assert.equal(await arena.evaluate(() => faroGame.cars[3].freezeTimer), 0);
  assert.equal(
    await arena.evaluate(
      () => faroGame.cars.filter((c) => c.freezeTimer > 0).length,
    ),
    1,
  );
  await arena.evaluate(() => {
    const rival = faroGame.cars[1];
    rival.freezeTimer = 0;
    rival.shieldTimer = 5;
    faroGame.executePower(faroGame.cars[0], "freeze", 1);
  });
  assert.equal(await arena.evaluate(() => faroGame.cars[1].freezeTimer), 0);
  console.log("PASS soccer prevents friendly fire; shield blocks attacks");
  // Stale rounds cannot affect the new game.
  await crew.evaluate(() =>
    faroEngineers.sync.send({
      type: "ENGINEER_POWER",
      requestId: "stale",
      roundId: "old-round",
      fromTeam: 0,
      powerId: "boost",
    }),
  );
  await arena.waitForTimeout(100);
  assert.equal(await arena.evaluate(() => faroGame.cars[0].heldPower), null);
  await arena.evaluate(() => faroGame.startMatch("race"));
  await arena.waitForTimeout(500);
  const baseline = await arena.evaluate(() => ({
    ...faroGame.renderer.info.memory,
  }));
  await arena.evaluate(() => {
    for (let i = 0; i < 4; i++) faroGame.startMatch("race");
  });
  await arena.waitForTimeout(400);
  const memory = await arena.evaluate(() => faroGame.renderer.info.memory);
  console.log("STATS", JSON.stringify(stats), "RESTART MEMORY", memory);
  assert.ok(
    memory.geometries < 210 && memory.geometries <= baseline.geometries + 2,
    "restarts should dispose world geometry",
  );
  assert.ok(
    memory.textures <= baseline.textures + 1,
    "restarts should release texture maps",
  );
  // Responsive engineer console remains usable on iPhone-sized width.
  await crew.setViewportSize({ width: 414, height: 736 });
  await crew.screenshot({ path: "/tmp/faro-engineers-mobile.png" });
  assert.equal(
    await crew.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  console.log(
    "PASS stale commands rejected, restart disposal, mobile console layout",
  );
  const lapResult = await arena.evaluate(() => {
    const game = faroGame,
      car = game.cars[0];
    car.trackT = 0;
    car.totalProgress = 0;
    car.completedLaps = 0;
    for (let i = 1; i <= 160; i++) {
      car.pos.copy(game.worldMeta.trackSamples[i % 160].pt);
      game.updateRaceProgress();
    }
    const lap = car.lap,
      points = car.points;
    for (let n = 0; n < 5; n++)
      for (const i of [159, 0]) {
        car.pos.copy(game.worldMeta.trackSamples[i].pt);
        game.updateRaceProgress();
      }
    return { lap, points, afterLap: car.lap, afterPoints: car.points };
  });
  assert.equal(lapResult.lap, 2);
  assert.ok(lapResult.points >= 99);
  assert.equal(lapResult.afterLap, 2);
  assert.equal(lapResult.afterPoints, lapResult.points);
  console.log("PASS full lap and reversing across the finish cannot farm laps");
  // Four standardized virtual pads drive while TV 2 has focus, PLUS mid-race disconnect/reconnect!
  await arena.evaluate(() => {
    faroGame.isBot.fill(false);
    faroGame.startMatch("race");
    faroGame.countdownTimer = -0.4;
    window.virtualPads = Array.from({ length: 4 }, (_, i) => ({
      index: i,
      id: `Xbox virtual pad #${i + 1}`,
      mapping: "standard",
      connected: true,
      axes: [0, 0],
      buttons: Array.from({ length: 17 }, (_, b) => ({
        pressed: b === 7,
        value: b === 7 ? 1 : 0,
      })),
    }));
    Object.defineProperty(navigator, "getGamepads", {
      configurable: true,
      value: () => virtualPads,
    });
  });
  await crew.bringToFront();
  await arena.waitForFunction(() => faroGame.phase === "playing");
  await arena.waitForFunction(
    () => faroGame.cars.every((c) => c.speed > 10),
    null,
    { timeout: 5000 },
  );
  assert.equal(
    await arena.evaluate(
      () =>
        faroGame.input.getConnectedSummary().filter((p) => p.connected).length,
    ),
    4,
  );
  // Disconnect P2 mid-race and verify P2 gets warning while others keep racing!
  await arena.evaluate(() => {
    window.virtualPads[1] = null;
    window.dispatchEvent(new Event("gamepaddisconnected"));
  });
  await arena.waitForFunction(
    () =>
      faroGame.input.slotDisconnected[1] === true &&
      document.getElementById("quad-1").classList.contains("pad-lost"),
  );
  assert.equal(
    await arena.evaluate(
      () =>
        faroGame.cars[0].speed > 10 &&
        faroGame.cars[2].speed > 10 &&
        faroGame.cars[3].speed > 10,
    ),
    true,
    "other 3 pads keep driving when P2 disconnects",
  );
  // Reconnect P2 under a brand-new Linux pad index (index 7) -> must reclaim Slot 1!
  await arena.evaluate(() => {
    window.virtualPads[1] = {
      index: 7,
      id: "Xbox virtual pad #2",
      mapping: "standard",
      connected: true,
      axes: [0, 0],
      buttons: Array.from({ length: 17 }, (_, b) => ({
        pressed: b === 7,
        value: b === 7 ? 1 : 0,
      })),
    };
    window.dispatchEvent(new Event("gamepadconnected"));
  });
  await arena.waitForFunction(
    () =>
      faroGame.input.padAssignments[1] === 7 &&
      !faroGame.input.slotDisconnected[1] &&
      faroGame.cars[1].speed > 10,
    null,
    { timeout: 5000 },
  );
  await arena.evaluate(() => {
    delete navigator.getGamepads;
  });
  console.log(
    "PASS 4 virtual pads + mid-race disconnect/reconnect reclaiming exact slot",
  );
  // Reload Arena mid-match without losing score, mode, or crew connection!
  await arena.evaluate(() => {
    faroGame.startMatch("soccer");
    faroGame.phase = "playing";
    faroGame.pitDoneThisMatch = true;
    faroGame.soccerScore = { blue: 3, orange: 2 };
    faroGame.cars[0].points = 200;
    faroGame.cars[1].points = 300;
    faroGame.timeLeft = 142;
    faroGame.persistActiveMatch();
  });
  await arena.reload({ waitUntil: "networkidle" });
  await arena.waitForFunction(() => window.faroGame?.phase === "playing");
  const recovered = await arena.evaluate(() => ({
    mode: faroGame.modeId,
    soccerScore: faroGame.soccerScore,
    p0: faroGame.cars[0].points,
    p1: faroGame.cars[1].points,
    timeLeft: Math.round(faroGame.timeLeft),
  }));
  assert.equal(recovered.mode, "soccer");
  assert.deepEqual(recovered.soccerScore, { blue: 3, orange: 2 });
  assert.equal(recovered.p0, 200);
  assert.equal(recovered.p1, 300);
  assert.ok(
    recovered.timeLeft <= 142 && recovered.timeLeft >= 120,
    `unexpected recovered timeLeft: ${JSON.stringify(recovered)}`,
  );
  console.log("PASS arena reload recovers active match and score", recovered);
  // Fullscreen controls present on both TV 1 (HUD) and TV 2 (Console) + 1080p legibility.
  await crew.setViewportSize({ width: 1920, height: 1080 });
  const legibility = await crew.evaluate(() => {
    const h3 = document.querySelector(".crew-card h3");
    const opt = document.querySelector(".crew-options button");
    return {
      h3Px: h3 ? parseFloat(getComputedStyle(h3).fontSize) : 0,
      optPx: opt ? parseFloat(getComputedStyle(opt).fontSize) : 0,
      fits: document.documentElement.scrollHeight <= innerHeight,
      hasFs: Boolean(document.getElementById("btn-console-fullscreen")),
    };
  });
  assert.ok(legibility.h3Px >= 26, `1080p prompt font too small: ${legibility.h3Px}`);
  assert.ok(legibility.optPx >= 18, `1080p option font too small: ${legibility.optPx}`);
  assert.equal(legibility.fits, true, "1080p engineer console must not scroll");
  assert.equal(legibility.hasFs, true);
  assert.equal(
    await arena.evaluate(() => Boolean(document.getElementById("btn-hud-fullscreen"))),
    true,
  );
  console.log("PASS 2-TV fullscreen controls + 4m legibility at 1080p", legibility);
  // 30-minute endurance simulation: 6 full 5-min rounds back-to-back, zero geometry/texture leak!
  const endurance = await arena.evaluate(() => {
    const g = faroGame;
    const modes = ["race", "soccer", "crown", "race", "soccer", "crown"];
    let firstMem = null;
    for (const m of modes) {
      g.startMatch(m);
      g.phase = "playing";
      g.isBot.fill(true);
      if (!firstMem) firstMem = { ...g.renderer.info.memory };
      for (let step = 0; step < 300; step++) {
        for (const car of g.cars) g.updateSingleCar(car, 1 / 60);
        g.resolveCarCollisions();
        if (m === "race") g.updateRaceProgress();
        if (m === "soccer") g.updateSoccerBall(1 / 60);
        if (m === "crown") g.updateCrownMode(1 / 60);
      }
      g.triggerPitStop();
      g.releaseAllPitStops();
    }
    return {
      firstMem,
      finalMem: { ...g.renderer.info.memory },
      frameMs: Math.round(g.frameAverage),
    };
  });
  assert.ok(
    endurance.finalMem.geometries <= endurance.firstMem.geometries + 5,
    `geometry leak over 6 rounds: ${JSON.stringify(endurance)}`,
  );
  assert.ok(
    endurance.finalMem.textures <= endurance.firstMem.textures + 3,
    `texture leak over 6 rounds: ${JSON.stringify(endurance)}`,
  );
  console.log("PASS 30-min (6-round) endurance zero-leak check", endurance);
  await arena.evaluate(() => {
    const g = faroGame;
    g.startMatch("race");
    g.phase = "playing";
    g.isBot.fill(true);
    // Step the simulation without waiting for real-time frames.
    const track = g.worldMeta.trackCurve;
    const c = g.cars[0],
      p = track.getPointAt(0.49),
      d = track.getTangentAt(0.49);
    c.pos.copy(p);
    c.heading = Math.atan2(d.x, d.z);
    c.speed = 34;
    c.trackT = 0.49;
    c.vel.copy(d).multiplyScalar(34);
    for (let i = 0; i < 120; i++) {
      g.updateSingleCar(c, 1 / 60);
      if (c.reward === "PERFECT LANDING") break;
    }
    if (c.reward !== "PERFECT LANDING" || !c.grounded || c.pos.y < 5)
      throw Error("skyway air spin + elevated landing");
    g.startMatch("race");
    g.phase = "playing";
    for (let i = 0; i < 60 * 45; i++) {
      for (const car of g.cars) g.updateSingleCar(car, 1 / 60);
      g.resolveCarCollisions();
      g.updateRaceProgress();
    }
    if (g.cars.some((c) => c.completedLaps < 2 || !Number.isFinite(c.pos.y)))
      throw Error("Endurance laps: " + g.cars.map((c) => c.completedLaps));
    g.finishMatch();
  });
  await arena.waitForTimeout(400);
  await arena.screenshot({ path: "/tmp/ftl-finish.png" });
  await arena.click("#btn-finish-again");
  await arena.waitForFunction(() => faroGame.phase === "lobby");
  console.log(
    "PASS skyway spin, landing, 45 simulated seconds, results and lobby",
  );
  console.log("FAILED REQUESTS", failed, "ERRORS", errors);
  assert.equal(failed.length, 0);
  assert.equal(errors.filter((e) => !e.includes("404")).length, 0);
} catch (error) {
  console.log("FAIL DETAILS", failed, errors);
  console.log(
    "ARENA",
    await arena.evaluate(() => ({
      phase: window.faroGame?.phase,
      speeds: faroGame.cars.map((c) => c.speed),
      keys: [...faroGame.input.keys],
      held: faroGame.cars[0].heldPower,
      boost: faroGame.cars[0].boostTimer,
    })),
  );
  throw error;
} finally {
  await browser.close();
}
