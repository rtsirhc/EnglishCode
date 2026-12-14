// Unified input manager: Xbox + Nintendo Switch Pro + Joy-Con + Keyboard fallback.
// Supports up to 4 players simultaneously with hot-plug disconnect/reconnect slot recovery,
// edge-triggered buttons & dual-rumble vibration.

const KEY_MAPS = [
  // Player 1: WASD + E (power) + Q (drift/actionB) + R (actionX)
  {
    up: "KeyW",
    down: "KeyS",
    left: "KeyA",
    right: "KeyD",
    power: "KeyE",
    actionA: "KeyE",
    actionB: "KeyQ",
    actionX: "KeyR",
  },
  // Player 2: Arrows + ShiftRight (power) + Enter
  {
    up: "ArrowUp",
    down: "ArrowDown",
    left: "ArrowLeft",
    right: "ArrowRight",
    power: "ShiftRight",
    actionA: "Enter",
    actionB: "Slash",
    actionX: "Period",
  },
  // Player 3: IJKL + O
  {
    up: "KeyI",
    down: "KeyK",
    left: "KeyJ",
    right: "KeyL",
    power: "KeyO",
    actionA: "KeyO",
    actionB: "KeyU",
    actionX: "KeyH",
  },
  // Player 4: Numpad 8456 + Numpad0
  {
    up: "Numpad8",
    down: "Numpad5",
    left: "Numpad4",
    right: "Numpad6",
    power: "Numpad0",
    actionA: "Numpad0",
    actionB: "NumpadEnter",
    actionX: "NumpadAdd",
  },
];

export class InputManager {
  constructor(onPadEvent = null) {
    this.onPadEvent = onPadEvent;
    this.keys = new Set();
    this.pressedKeyEdges = new Set();
    this.prevButtons = [new Map(), new Map(), new Map(), new Map()];
    this.padAssignments = [null, null, null, null]; // gamepad.index per player slot
    this.padNames = ["", "", "", ""];
    this.slotSignatures = [null, null, null, null]; // last known pad.id per slot for reconnect
    this.slotDisconnected = [false, false, false, false];

    window.addEventListener("keydown", (e) => {
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(
          e.code,
        )
      ) {
        if (document.activeElement?.tagName !== "INPUT") e.preventDefault();
      }
      this.keys.add(e.code);
      if (!e.repeat) this.pressedKeyEdges.add(e.code);
    });
    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener("blur", () => {
      this.keys.clear();
      this.pressedKeyEdges.clear();
    });
    window.addEventListener("gamepadconnected", () => {
      this._refreshAssignments();
    });
    window.addEventListener("gamepaddisconnected", () => {
      this._refreshAssignments();
    });
  }

  _readActivePads() {
    if (!navigator.getGamepads) return [];
    const raw = navigator.getGamepads();
    const pads = [];
    for (let i = 0; i < raw.length; i++) {
      const p = raw[i];
      if (p && p.connected !== false) pads.push(p);
    }
    return pads;
  }

  _refreshAssignments() {
    const pads = this._readActivePads();
    const activeByIndex = new Map(pads.map((p) => [p.index, p]));

    // 1. Detect disconnected pads (preserve slot signature so reconnecting reclaims same slot)
    for (let s = 0; s < 4; s++) {
      const assignedIdx = this.padAssignments[s];
      if (assignedIdx !== null && !activeByIndex.has(assignedIdx)) {
        const oldName = this.padNames[s] || "Gamepad";
        this.padAssignments[s] = null;
        this.padNames[s] = "";
        this.slotDisconnected[s] = true;
        this.prevButtons[s].clear();
        this.onPadEvent?.({ type: "disconnected", slot: s, name: oldName });
      }
    }

    // 2. Assign newly connected pads — prefer reclaiming a previously disconnected matching slot
    for (const pad of pads) {
      if (this.padAssignments.includes(pad.index)) continue;
      let targetSlot = this.padAssignments.findIndex(
        (idx, s) =>
          idx === null &&
          this.slotDisconnected[s] &&
          this.slotSignatures[s] &&
          this.slotSignatures[s] === pad.id,
      );
      if (targetSlot === -1) {
        targetSlot = this.padAssignments.findIndex(
          (idx, s) => idx === null && this.slotDisconnected[s],
        );
      }
      if (targetSlot === -1) {
        targetSlot = this.padAssignments.indexOf(null);
      }
      if (targetSlot !== -1) {
        const wasDisconnected = this.slotDisconnected[targetSlot];
        this.padAssignments[targetSlot] = pad.index;
        this.padNames[targetSlot] = this._shortPadName(pad.id);
        this.slotSignatures[targetSlot] = pad.id || `pad-${targetSlot}`;
        this.slotDisconnected[targetSlot] = false;
        this.prevButtons[targetSlot].clear();
        this.onPadEvent?.({
          type: wasDisconnected ? "reconnected" : "connected",
          slot: targetSlot,
          name: this.padNames[targetSlot],
        });
      }
    }
    return pads;
  }

  _shortPadName(id = "") {
    const lower = id.toLowerCase();
    if (lower.includes("xbox") || lower.includes("045e")) return "Xbox";
    if (lower.includes("joy-con") && lower.includes("(l)")) return "Joy-Con L";
    if (lower.includes("joy-con") && lower.includes("(r)")) return "Joy-Con R";
    if (
      lower.includes("pro controller") ||
      lower.includes("nintendo") ||
      lower.includes("057e")
    )
      return "Switch";
    if (
      lower.includes("dualsense") ||
      lower.includes("dualshock") ||
      lower.includes("054c")
    )
      return "PlayStation";
    return "Gamepad";
  }

  getConnectedSummary() {
    this._refreshAssignments();
    return this.padAssignments.map((idx, slot) => ({
      slot,
      connected: idx !== null,
      disconnectedWarning: this.slotDisconnected[slot] && idx === null,
      name: this.padNames[slot] || "Keyboard / Bot",
    }));
  }

  rumble(slot, strong = 0.5, weak = 0.35, durationMs = 160) {
    const padIdx = this.padAssignments[slot];
    if (padIdx === null || !navigator.getGamepads) return;
    const pad = this._readActivePads().find((p) => p.index === padIdx);
    const actuator = pad?.vibrationActuator;
    if (actuator && typeof actuator.playEffect === "function") {
      actuator
        .playEffect("dual-rumble", {
          startDelay: 0,
          duration: durationMs,
          weakMagnitude: Math.min(1, Math.max(0, weak)),
          strongMagnitude: Math.min(1, Math.max(0, strong)),
        })
        .catch(() => {});
    }
  }

  pollPlayer(slot) {
    const pads = this._refreshAssignments();
    const padIdx = this.padAssignments[slot];
    const pad = padIdx !== null ? pads.find((p) => p.index === padIdx) : null;
    const km = KEY_MAPS[slot];

    let steer = 0;
    let throttle = 0;
    let btnA = false;
    let btnB = false;
    let btnX = false;
    let btnY = false;
    let usePower = false;
    let drift = this.keys.has(km.actionB);
    let dpadX = 0;
    let dpadY = 0;

    // Keyboard input
    if (this.keys.has(km.left)) {
      steer -= 1;
      dpadX -= 1;
    }
    if (this.keys.has(km.right)) {
      steer += 1;
      dpadX += 1;
    }
    if (this.keys.has(km.up)) {
      throttle += 1;
      dpadY -= 1;
    }
    if (this.keys.has(km.down)) {
      throttle -= 1;
      dpadY += 1;
    }
    if (this.keys.has(km.actionA)) btnA = true;
    if (this.keys.has(km.actionB)) btnB = true;
    if (this.keys.has(km.actionX)) btnX = true;
    if (this.keys.has(km.power)) usePower = true;

    // Gamepad input (handles Standard Xbox/Switch Pro + horizontal Joy-Con nicely)
    if (pad) {
      const deadzone = 0.2;
      const ax0 = Math.abs(pad.axes[0] || 0) > deadzone ? pad.axes[0] : 0;
      const ax1 = Math.abs(pad.axes[1] || 0) > deadzone ? pad.axes[1] : 0;

      if (Math.abs(ax0) > Math.abs(steer)) steer = ax0;

      // D-pad buttons 12=Up, 13=Down, 14=Left, 15=Right
      const dLeft = pad.buttons[14]?.pressed;
      const dRight = pad.buttons[15]?.pressed;
      const dUp = pad.buttons[12]?.pressed;
      const dDown = pad.buttons[13]?.pressed;
      if (dLeft) {
        steer = -1;
        dpadX = -1;
      }
      if (dRight) {
        steer = 1;
        dpadX = 1;
      }
      if (dUp) dpadY = -1;
      if (dDown) dpadY = 1;
      if (ax0 < -0.55) dpadX = -1;
      if (ax0 > 0.55) dpadX = 1;
      if (ax1 < -0.55) dpadY = -1;
      if (ax1 > 0.55) dpadY = 1;

      const rt = pad.buttons[7]?.value || 0;
      const lt = pad.buttons[6]?.value || 0;
      const aPressed = Boolean(pad.buttons[0]?.pressed);
      const bPressed = Boolean(pad.buttons[1]?.pressed);
      const xPressed = Boolean(pad.buttons[2]?.pressed);
      const yPressed = Boolean(pad.buttons[3]?.pressed);
      const lb = Boolean(pad.buttons[4]?.pressed);
      const rb = Boolean(pad.buttons[5]?.pressed);

      // Throttle: RT / A / stick up; Brake/Reverse: LT / B / stick down
      let padThrottle = 0;
      if (rt > 0.12) padThrottle += rt;
      if (lt > 0.12) padThrottle -= lt;
      if (aPressed && padThrottle < 0.8) padThrottle = 1;
      if (Math.abs(padThrottle) < 0.1 && Math.abs(ax1) > 0.22) {
        padThrottle = -ax1;
      }
      if (Math.abs(padThrottle) > Math.abs(throttle)) throttle = padThrottle;

      btnA = btnA || aPressed;
      btnB = btnB || bPressed;
      btnX = btnX || xPressed;
      btnY = btnY || yPressed;
      usePower = usePower || xPressed || rb;
      drift = drift || lb || bPressed;
    }

    const prev = this.prevButtons[slot];
    const edge = (name, val) => {
      const was = prev.get(name) || false;
      prev.set(name, Boolean(val));
      return Boolean(val) && !was;
    };

    const keyEdge = (code) => this.pressedKeyEdges.has(code);
    const pressedA = keyEdge(km.actionA),
      pressedB = keyEdge(km.actionB),
      pressedX = keyEdge(km.actionX),
      pressedPower = keyEdge(km.power);
    for (const code of Object.values(km)) this.pressedKeyEdges.delete(code);

    return {
      steer: Math.max(-1, Math.min(1, steer)),
      throttle: Math.max(-1, Math.min(1, throttle)),
      drift,
      btnA,
      btnB,
      btnX,
      btnY,
      padConnected: pad !== null,
      padDisconnectedWarning: this.slotDisconnected[slot] && pad === null,
      justA: edge("A", btnA) || pressedA,
      justB: edge("B", btnB) || pressedB,
      justX: edge("X", btnX) || pressedX,
      justY: edge("Y", btnY),
      justPower: edge("PWR", usePower) || pressedPower,
      justLeft: edge("DL", dpadX < 0),
      justRight: edge("DR", dpadX > 0),
      anyJustPressed: edge("ANY", btnA || btnB || btnX || btnY),
    };
  }
}
