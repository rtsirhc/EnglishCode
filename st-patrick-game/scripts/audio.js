window.ShamrockAudio = ((Data) => {
  const { AUDIO_ASSETS } = Data;

  const audioState = {
    ctx: null,
    timerLoopAudio: null,
    tickPreviewTimeoutId: null
  };

  function ensureAudioContext() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      return null;
    }

    if (!audioState.ctx) {
      audioState.ctx = new AudioContext();
    }

    if (audioState.ctx.state === "suspended") {
      audioState.ctx.resume();
    }

    return audioState.ctx;
  }

  function playTone(ctx, frequency, startAt, duration, type = "sine", volume = 0.07) {
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    gainNode.gain.setValueAtTime(0.0001, startAt);
    gainNode.gain.linearRampToValueAtTime(volume, startAt + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.04);
  }

  function playSynthSfx(name) {
    const ctx = ensureAudioContext();
    if (!ctx) {
      return;
    }

    const now = ctx.currentTime;

    if (name === "correct") {
      playTone(ctx, 660, now, 0.12, "square", 0.08);
      playTone(ctx, 880, now + 0.1, 0.12, "square", 0.07);
      playTone(ctx, 1100, now + 0.2, 0.16, "triangle", 0.08);
      return;
    }

    if (name === "wrong") {
      playTone(ctx, 380, now, 0.18, "sawtooth", 0.07);
      playTone(ctx, 280, now + 0.15, 0.22, "sawtooth", 0.08);
      playTone(ctx, 180, now + 0.34, 0.25, "triangle", 0.08);
      return;
    }

    if (name === "siren") {
      for (let step = 0; step < 4; step += 1) {
        playTone(ctx, step % 2 === 0 ? 840 : 540, now + step * 0.16, 0.14, "square", 0.06);
      }
      return;
    }

    if (name === "tick") {
      playTone(ctx, 1200, now, 0.05, "square", 0.03);
      return;
    }

    if (name === "clover") {
      playTone(ctx, 740, now, 0.12, "triangle", 0.06);
      playTone(ctx, 980, now + 0.09, 0.14, "triangle", 0.05);
      playTone(ctx, 1260, now + 0.18, 0.18, "triangle", 0.04);
    }
  }

  function playFileSound(name, options = {}) {
    const src = AUDIO_ASSETS[name];
    if (!src) {
      playSynthSfx(name);
      return null;
    }

    const audio = new Audio(src);
    audio.preload = "auto";
    audio.loop = Boolean(options.loop);
    audio.volume = options.volume ?? 1;

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        if (options.loop) {
          if (audioState.timerLoopAudio === audio) {
            audioState.timerLoopAudio = null;
          }
        } else {
          playSynthSfx(name);
        }
      });
    }

    return audio;
  }

  function stopTimerAudio() {
    if (audioState.tickPreviewTimeoutId) {
      window.clearTimeout(audioState.tickPreviewTimeoutId);
      audioState.tickPreviewTimeoutId = null;
    }

    if (audioState.timerLoopAudio) {
      audioState.timerLoopAudio.pause();
      audioState.timerLoopAudio.currentTime = 0;
      audioState.timerLoopAudio = null;
    }
  }

  function playSfx(name) {
    if (name === "clover" || name === "tick") {
      playSynthSfx(name);
      return;
    }

    playFileSound(name);
  }

  function playRevealSound(type) {
    const ctx = ensureAudioContext();

    if (type === "speed") {
      playSfx("siren");
      return;
    }

    if (!ctx) {
      return;
    }

    const now = ctx.currentTime;
    if (type === "regular") {
      playTone(ctx, 920, now, 0.1, "triangle", 0.05);
      return;
    }

    if (type === "trap") {
      playTone(ctx, 330, now, 0.1, "square", 0.06);
      playTone(ctx, 250, now + 0.1, 0.12, "square", 0.05);
      return;
    }

    if (type === "clover") {
      playSynthSfx("clover");
    }
  }

  function startTimerAudio() {
    stopTimerAudio();
    audioState.timerLoopAudio = playFileSound("tick", { loop: true, volume: 0.6 });
  }

  function handleTimerSecond() {
    if (!audioState.timerLoopAudio) {
      playSynthSfx("tick");
    }
  }

  function previewTickPattern() {
    stopTimerAudio();
    audioState.timerLoopAudio = playFileSound("tick", { loop: true, volume: 0.7 });
    audioState.tickPreviewTimeoutId = window.setTimeout(() => {
      stopTimerAudio();
    }, 2400);
  }

  return {
    playSfx,
    playRevealSound,
    startTimerAudio,
    stopTimerAudio,
    handleTimerSecond,
    previewTickPattern
  };
})(window.ShamrockData);
