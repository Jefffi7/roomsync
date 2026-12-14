let audioCtx = null;
let isMuted = false;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSoundMuted(muted) {
  isMuted = muted;
}

export function getSoundMuted() {
  return isMuted;
}

function playTone(freq, duration, type = 'sine', gainVal = 0.08, delay = 0) {
  if (isMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(gainVal, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  } catch {
    // Ignore audio errors when blocked by browser policy
  }
}

export function playShutter() {
  playTone(680, 0.05, 'triangle', 0.07, 0);
  playTone(420, 0.06, 'sine', 0.05, 0.04);
}

export function playScanSweep() {
  playTone(440, 0.12, 'sine', 0.05, 0);
  playTone(554, 0.12, 'sine', 0.05, 0.11);
  playTone(659, 0.14, 'sine', 0.05, 0.22);
}

export function playVerifiedSuccess() {
  playTone(523.25, 0.16, 'triangle', 0.08, 0);
  playTone(659.25, 0.16, 'triangle', 0.08, 0.09);
  playTone(783.99, 0.26, 'triangle', 0.09, 0.18);
}

export function playTaskSync() {
  playTone(587.33, 0.14, 'sine', 0.08, 0);
  playTone(880, 0.28, 'triangle', 0.08, 0.1);
}

export function playRankUp() {
  playTone(523.25, 0.14, 'triangle', 0.09, 0);
  playTone(659.25, 0.14, 'triangle', 0.09, 0.1);
  playTone(783.99, 0.14, 'triangle', 0.09, 0.2);
  playTone(1046.5, 0.36, 'triangle', 0.1, 0.3);
}

export function playRejected() {
  playTone(260, 0.16, 'sawtooth', 0.05, 0);
  playTone(200, 0.22, 'sawtooth', 0.05, 0.12);
}
