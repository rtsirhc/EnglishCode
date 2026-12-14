// Gift Heist — Web Audio API Synthesizer (zero audio files, iOS 14.3 webkitAudioContext safe)

var ctx = null;
var enabled = true;

function getCtx() {
  if (!enabled) return null;
  try {
    if (!ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  } catch (e) {
    return null;
  }
}

export function setSoundEnabled(on) {
  enabled = Boolean(on);
}

export function isSoundEnabled() {
  return enabled;
}

function playTone(freq, startOffset, duration, type, volume) {
  var c = getCtx();
  if (!c) return;
  try {
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, c.currentTime + startOffset);
    gain.gain.setValueAtTime(0.0001, c.currentTime + startOffset);
    gain.gain.exponentialRampToValueAtTime(volume || 0.14, c.currentTime + startOffset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + startOffset + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(c.currentTime + startOffset);
    osc.stop(c.currentTime + startOffset + duration + 0.03);
  } catch (e) {
    // Ignore audio errors on locked contexts
  }
}

export function playPick() {
  playTone(523.25, 0, 0.09, 'triangle', 0.12);
  playTone(783.99, 0.07, 0.14, 'triangle', 0.13);
}

export function playCorrect() {
  playTone(523.25, 0, 0.12, 'triangle', 0.14);
  playTone(659.25, 0.09, 0.12, 'triangle', 0.14);
  playTone(783.99, 0.18, 0.16, 'triangle', 0.16);
  playTone(1046.5, 0.28, 0.3, 'sine', 0.15);
}

export function playStealAlert() {
  playTone(392.0, 0, 0.12, 'sawtooth', 0.08);
  playTone(369.99, 0.12, 0.12, 'sawtooth', 0.08);
  playTone(349.23, 0.24, 0.22, 'sawtooth', 0.09);
}

export function playGiftOutcome(kind) {
  if (kind === 'jackpot') {
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      playTone(notes[i], i * 0.08, 0.28, 'triangle', 0.16);
    }
    return;
  }
  if (kind === 'coal') {
    playTone(311.13, 0, 0.18, 'sawtooth', 0.1);
    playTone(293.66, 0.18, 0.18, 'sawtooth', 0.1);
    playTone(261.63, 0.36, 0.38, 'sawtooth', 0.11);
    return;
  }
  if (kind === 'steal') {
    playTone(329.63, 0, 0.1, 'square', 0.08);
    playTone(392.0, 0.1, 0.1, 'square', 0.08);
    playTone(466.16, 0.2, 0.12, 'square', 0.09);
    playTone(493.88, 0.32, 0.26, 'triangle', 0.13);
    return;
  }
  if (kind === 'swap') {
    playTone(440, 0, 0.1, 'sine', 0.13);
    playTone(659.25, 0.09, 0.1, 'sine', 0.13);
    playTone(440, 0.18, 0.1, 'sine', 0.13);
    playTone(880, 0.27, 0.26, 'triangle', 0.15);
    return;
  }
  // points / share
  playTone(587.33, 0, 0.11, 'triangle', 0.13);
  playTone(783.99, 0.1, 0.12, 'triangle', 0.14);
  playTone(987.77, 0.2, 0.25, 'sine', 0.14);
}

export function playPodium() {
  var melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
  var times = [0, 0.11, 0.22, 0.34, 0.5, 0.62];
  var durs = [0.12, 0.12, 0.12, 0.2, 0.12, 0.45];
  for (var i = 0; i < melody.length; i++) {
    playTone(melody[i], times[i], durs[i], 'triangle', 0.16);
  }
}
