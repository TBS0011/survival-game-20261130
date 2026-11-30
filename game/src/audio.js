// Emberwild — tiny synthesized sounds. No audio files: every blip is a
// short oscillator envelope through the Web Audio API, created on the
// first user gesture so browsers never complain.
let context = null;

export function ensureAudio() {
  if (context) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) context = new AudioContext();
  } catch {
    context = null;
  }
}

function blip(freqStart, freqEnd, seconds, type, gainValue) {
  if (!context) return;
  try {
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  } catch {
    // Sound is garnish: a failure here must never break the game.
  }
}

export const sfx = {
  chop() { blip(190, 90, 0.09, 'triangle', 0.16); },
  pickup() { blip(520, 880, 0.12, 'sine', 0.14); },
  craft() { blip(300, 620, 0.18, 'square', 0.08); },
  eat() { blip(420, 300, 0.1, 'sine', 0.12); },
  hurt() { blip(160, 60, 0.22, 'sawtooth', 0.14); },
  howl() { blip(620, 940, 0.7, 'sine', 0.05); },
  dawn() { blip(392, 784, 0.5, 'sine', 0.08); },
};
