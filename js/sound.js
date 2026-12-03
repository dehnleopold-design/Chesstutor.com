// Synthetisierte Schach-Sounds (WebAudio) – keine Audiodateien nötig.
import { store } from './util.js';

let ctx = null;
let enabled = store.get('sound', true);

export const soundEnabled = () => enabled;
export function setSound(on) {
  enabled = on;
  store.set('sound', on);
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone({ freq = 300, dur = 0.08, type = 'triangle', gain = 0.25, slide = 0, delay = 0, noise = false }) {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  g.connect(a.destination);
  let src;
  if (noise) {
    const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    src = a.createBufferSource();
    src.buffer = buf;
    const f = a.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq;
    src.connect(f);
    f.connect(g);
  } else {
    src = a.createOscillator();
    src.type = type;
    src.frequency.setValueAtTime(freq, t0);
    if (slide) src.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    src.connect(g);
  }
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

export function play(kind) {
  if (!enabled) return;
  try {
    switch (kind) {
      case 'move':
        tone({ freq: 260, dur: 0.07, slide: -120, gain: 0.3 });
        tone({ freq: 1800, dur: 0.03, noise: true, gain: 0.12 });
        break;
      case 'capture':
        tone({ freq: 190, dur: 0.12, slide: -100, gain: 0.4 });
        tone({ freq: 2500, dur: 0.07, noise: true, gain: 0.3 });
        break;
      case 'check':
        tone({ freq: 520, dur: 0.12, type: 'square', gain: 0.1 });
        tone({ freq: 260, dur: 0.1, slide: -100, gain: 0.3 });
        break;
      case 'castle':
        tone({ freq: 260, dur: 0.07, slide: -120, gain: 0.3 });
        tone({ freq: 300, dur: 0.07, slide: -120, gain: 0.3, delay: 0.1 });
        break;
      case 'promote':
        [440, 554, 659, 880].forEach((f, i) => tone({ freq: f, dur: 0.1, gain: 0.15, delay: i * 0.06 }));
        break;
      case 'start':
        tone({ freq: 440, dur: 0.1, gain: 0.15 });
        tone({ freq: 660, dur: 0.14, gain: 0.15, delay: 0.1 });
        break;
      case 'end':
        [660, 520, 392].forEach((f, i) => tone({ freq: f, dur: 0.16, gain: 0.18, delay: i * 0.12 }));
        break;
      case 'win':
        [392, 494, 587, 784].forEach((f, i) => tone({ freq: f, dur: 0.16, gain: 0.18, delay: i * 0.1 }));
        break;
      case 'wrong':
        tone({ freq: 160, dur: 0.18, type: 'sawtooth', gain: 0.12 });
        break;
    }
  } catch {}
}

/** Passenden Sound zu einem chess.js-Zug (verbose) abspielen. */
export function playForMove(move, isCheck = false, isOver = false) {
  if (isOver) return play(isCheck ? 'check' : 'end');
  if (isCheck) return play('check');
  if (move.promotion) return play('promote');
  if (move.flags.includes('k') || move.flags.includes('q')) return play('castle');
  if (move.captured) return play('capture');
  return play('move');
}
