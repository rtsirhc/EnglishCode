// Synthesized arcade Web Audio engine — 100% offline, zero external audio assets needed.

class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  _tone(
    freq,
    dur,
    type = "triangle",
    gainVal = 0.14,
    freqEnd = null,
    delay = 0,
  ) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(30, freqEnd),
        now + dur,
      );
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _noise(dur, gainVal = 0.12, filterFreq = 1200, delay = 0) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const sampleCount = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  engine(cars, running) {
    if (!this.ctx) return;
    if (!this.engineVoices) {
      this.engineVoices = Array.from({ length: 4 }, (_, i) => {
        const oscillator = this.ctx.createOscillator(),
          gain = this.ctx.createGain(),
          filter = this.ctx.createBiquadFilter();
        oscillator.type = "sawtooth";
        filter.type = "lowpass";
        filter.frequency.value = 260;
        const pan = this.ctx.createStereoPanner
          ? this.ctx.createStereoPanner()
          : null;
        if (pan) pan.pan.value = i % 2 === 0 ? -0.55 : 0.55;
        gain.gain.value = 0;
        oscillator.connect(filter);
        filter.connect(gain);
        if (pan) {
          gain.connect(pan);
          pan.connect(this.ctx.destination);
        } else gain.connect(this.ctx.destination);
        oscillator.start();
        return { oscillator, gain, filter };
      });
    }
    const now = this.ctx.currentTime;
    this.engineVoices.forEach((voice, i) => {
      const car = cars[i],
        speed = Math.abs(car?.speed || 0),
        active = running && !this.muted && !car?.pitActive;
      voice.oscillator.frequency.setTargetAtTime(
        42 +
          i * 3 +
          speed * 1.6 +
          (speed % 13) * 1.32 +
          (car?.grounded ? 0 : 26),
        now,
        0.09,
      );
      voice.filter.frequency.setTargetAtTime(
        150 + speed * 7 + (car?.boostTimer > 0 ? 190 : 0),
        now,
        0.1,
      );
      if (active && car.drifting && now > (voice.skidAt || 0)) {
        this._noise(0.19, 0.025, 1300 + Math.abs(car.steerVisual) * 500);
        voice.skidAt = now + 0.12;
      }
      voice.gain.gain.setTargetAtTime(
        active ? 0.003 + speed * 0.00014 : 0,
        now,
        0.08,
      );
    });
  }

  countdown(go = false) {
    if (go) {
      this._tone(880, 0.35, "sawtooth", 0.16, 1320);
      this._tone(1100, 0.4, "triangle", 0.14, 1760, 0.05);
    } else {
      this._tone(440, 0.16, "triangle", 0.14, 420);
    }
  }

  click() {
    this._tone(680, 0.06, "sine", 0.09, 920);
  }

  boost() {
    this._tone(220, 0.36, "sawtooth", 0.13, 980);
    this._noise(0.25, 0.09, 1800);
  }

  freeze() {
    this._tone(1400, 0.14, "sine", 0.12, 620);
    this._tone(1900, 0.2, "triangle", 0.1, 900, 0.05);
    this._noise(0.18, 0.1, 3600, 0.04);
  }

  reverse() {
    this._tone(620, 0.14, "square", 0.1, 240);
    this._tone(240, 0.18, "square", 0.1, 560, 0.12);
    this._tone(560, 0.16, "square", 0.09, 200, 0.25);
  }

  shield() {
    this._tone(440, 0.12, "sine", 0.12, 660);
    this._tone(660, 0.18, "sine", 0.12, 990, 0.08);
  }

  shockwave() {
    this._tone(180, 0.4, "sawtooth", 0.2, 42);
    this._noise(0.32, 0.16, 480);
  }

  bump() {
    this._tone(140, 0.09, "square", 0.09, 70);
  }

  wrench() {
    // Pneumatic pit-stop impact wrench sound!
    this._noise(0.08, 0.14, 2400, 0);
    this._tone(320, 0.09, "sawtooth", 0.12, 540, 0);
    this._noise(0.08, 0.14, 2800, 0.09);
    this._tone(420, 0.1, "sawtooth", 0.12, 680, 0.09);
  }

  pitAlarm() {
    this._tone(580, 0.16, "sawtooth", 0.14, 780, 0);
    this._tone(780, 0.16, "sawtooth", 0.14, 580, 0.18);
    this._tone(580, 0.16, "sawtooth", 0.14, 780, 0.36);
  }

  pitDone() {
    this._tone(523, 0.1, "triangle", 0.14, 523, 0);
    this._tone(659, 0.1, "triangle", 0.14, 659, 0.09);
    this._tone(784, 0.12, "triangle", 0.15, 784, 0.18);
    this._tone(1046, 0.28, "sawtooth", 0.15, 1180, 0.28);
  }

  goal() {
    // Stadium horn + ascending celebration chord
    this._tone(196, 0.55, "sawtooth", 0.16, 196, 0);
    this._tone(247, 0.55, "sawtooth", 0.12, 247, 0.03);
    this._tone(392, 0.55, "triangle", 0.14, 392, 0.06);
    this._tone(523, 0.14, "triangle", 0.13, 523, 0.25);
    this._tone(659, 0.14, "triangle", 0.13, 659, 0.38);
    this._tone(784, 0.35, "triangle", 0.15, 784, 0.5);
  }

  crown() {
    this._tone(784, 0.09, "sine", 0.13, 1046, 0);
    this._tone(1046, 0.18, "sine", 0.13, 1568, 0.08);
  }

  victory() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    const times = [0, 0.12, 0.24, 0.36, 0.54, 0.66];
    notes.forEach((f, idx) => {
      this._tone(
        f,
        idx === notes.length - 1 ? 0.5 : 0.13,
        "triangle",
        0.15,
        f,
        times[idx],
      );
    });
  }
}

export const audio = new ArcadeAudio();
