let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = 'square', volume = 0.08) {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = volume;
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

export function playMove() {
  playTone(440, 0.08, 'square', 0.06);
}

export function playCapture() {
  playTone(200, 0.15, 'sawtooth', 0.08);
  setTimeout(() => playTone(150, 0.2, 'square', 0.06), 50);
}

export function playCardDeal() {
  playTone(800, 0.04, 'triangle', 0.05);
}

export function playCardFlip() {
  playTone(600, 0.05, 'triangle', 0.04);
  setTimeout(() => playTone(900, 0.05, 'triangle', 0.04), 30);
}

export function playPowerUp(rank: number) {
  const baseFreq = 300 + rank * 80;
  for (let i = 0; i < 4; i++) {
    setTimeout(() => playTone(baseFreq + i * 100, 0.1, 'square', 0.05), i * 60);
  }
}

export function playCheck() {
  playTone(523, 0.15, 'square', 0.1);
  setTimeout(() => playTone(659, 0.15, 'square', 0.1), 150);
  setTimeout(() => playTone(523, 0.2, 'square', 0.1), 300);
}

export function playCheckmate() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.3, 'square', 0.08), i * 150);
  });
}

export function playSelect() {
  playTone(660, 0.05, 'square', 0.04);
}

export function playError() {
  playTone(150, 0.2, 'sawtooth', 0.06);
}

export function playShield() {
  playTone(1200, 0.1, 'triangle', 0.05);
  setTimeout(() => playTone(1500, 0.15, 'triangle', 0.05), 80);
}

export function playDestroy() {
  for (let i = 0; i < 6; i++) {
    setTimeout(() => playTone(100 + Math.random() * 200, 0.08, 'sawtooth', 0.07), i * 30);
  }
}

export function playCoinInsert() {
  playTone(988, 0.1, 'square', 0.08);
  setTimeout(() => playTone(1319, 0.3, 'square', 0.08), 120);
}

export function initAudio() {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}
