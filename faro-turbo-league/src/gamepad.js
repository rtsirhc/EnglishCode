// Unified input manager: Xbox + Nintendo Switch Pro + Joy-Con + Keyboard fallback.
// Supports up to 4 players simultaneously with edge-triggered buttons & dual-rumble vibration.

const KEY_MAPS = [
  // Player 1: WASD + E (power) + Space/Q (brake/action)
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
  constructor() {
    this.keys = new Set();
    this.pressedKeyEdges = new Set();
    this.prevButtons = [new Map(), new Map(), new Map(), new Map()];
    this.padAssignments = [null, null, null, null]; // gamepad.index per player slot
    this.padNames = ["", "", "", ""];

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
  }

  _refreshAssignments() {
    const pads = navigator.getGamepads
      ? Array.from(navigator.getGamepads()).filter(Boolean)
      : [];
    const activeIndices = new Set(pads.map((p) => p.index));

    // Remove disconnected pads
    for (let s = 0; s < 4; s++) {
      if (
        this.padAssignments[s] !== null &&
        !activeIndices.has(this.padAssignments[s])
      ) {
        this.padAssignments[s] = null;
        this.padNames[s] = "";
      }
    }

    // Auto-assign any newly connected pad to the first free slot
    for (const pad of pads) {
      if (!this.padAssignments.includes(pad.index)) {
        const freeSlot = this.padAssignments.indexOf(null);
        if (freeSlot !== -1) {
          this.padAssignments[freeSlot] = pad.index;
          this.padNames[freeSlot] = this._shortPadName(pad.id);
        }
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
      name: this.padNames[slot] || "Keyboard / Bot",
    }));
  }

  rumble(slot, strong = 0.5, weak = 0.35, durationMs = 160) {
    const padIdx = this.padAssignments[slot];
    if (padIdx === null || !navigator.getGamepads) return;
    const pad = navigator.getGamepads()[padIdx];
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

    const keyEdge = (code) => {
      const down = this.pressedKeyEdges.has(code);
      return down;
    };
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
