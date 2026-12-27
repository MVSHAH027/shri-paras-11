// Gentle synthesized Web Audio API sound effects (zero external dependencies)
(function () {
  let audioCtx = null;
  let muted = false;

  try {
    muted = localStorage.getItem('pd_muted') === '1';
  } catch (e) {}

  function ensureCtx() {
    if (muted) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function tone(freq, startOffset, duration, volume = 0.08, type = 'sine', endFreq = null) {
    const ctx = ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.02, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  window.AppAudio = {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      try {
        localStorage.setItem('pd_muted', muted ? '1' : '0');
      } catch (e) {}
      if (!muted) this.click();
      return muted;
    },
    click() {
      tone(520, 0, 0.07, 0.035, 'sine', 620);
    },
    correct() {
      // Soft auspicious bell triad
      tone(523.25, 0, 0.22, 0.07, 'sine');
      tone(659.25, 0.07, 0.26, 0.065, 'sine');
      tone(783.99, 0.14, 0.36, 0.06, 'sine');
    },
    wrong() {
      // Gentle calm muted chime (never harsh)
      tone(280, 0, 0.18, 0.05, 'triangle', 220);
      tone(230, 0.12, 0.22, 0.04, 'triangle', 195);
    },
    popGood() {
      tone(587.33, 0, 0.14, 0.06, 'sine', 880);
      tone(1046.5, 0.05, 0.2, 0.04, 'sine');
    },
    popBad() {
      tone(240, 0, 0.16, 0.055, 'triangle', 165);
    },
    match() {
      // Warm singing bowl resonance
      tone(392.0, 0, 0.55, 0.065, 'sine');
      tone(587.33, 0.08, 0.65, 0.045, 'sine');
      tone(783.99, 0.16, 0.75, 0.03, 'sine');
    },
    flip() {
      tone(440, 0, 0.06, 0.025, 'sine', 520);
    },
    celebrate() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => tone(n, i * 0.09, 0.55, 0.06, 'sine'));
    }
  };
})();
