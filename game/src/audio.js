// Golden Hour Garden — small synth sounds, WebAudio only, no files.
// The context is created on the first gesture, never at load, so a staged
// screenshot in a headless browser never throws for want of a click.
import { EVENT } from './config.js';

let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (context) return context;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  } catch {
    context = null;
  }
  return context;
}

/** One short tone: a frequency, a length, a wave, a quiet gain. */
function tone(freq, seconds, type = 'sine', gain = 0.08, when = 0) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  try {
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  } catch {
    // Sound is garnish: a browser that refuses it still plays the game.
  }
}

/** A little arpeggio: notes a few hundredths of a second apart. */
function arpeggio(notes, seconds = 0.12, type = 'sine') {
  notes.forEach((freq, i) => tone(freq, seconds, type, 0.07, i * 0.07));
}

/** Ring the sound for one event bit the world raised. */
export function playEvents(events) {
  if (!events || muted) return;
  if (events & EVENT.PLANT) tone(330, 0.12, 'triangle');
  if (events & EVENT.WATER) {
    tone(520, 0.1, 'sine', 0.05);
    tone(660, 0.14, 'sine', 0.05, 0.08);
  }
  if (events & EVENT.HARVEST) arpeggio([523, 659, 784], 0.14, 'triangle');
  if (events & EVENT.SELL) arpeggio([880, 1174], 0.12, 'square');
  if (events & EVENT.DAY) arpeggio([392, 523], 0.16, 'sine');
  if (events & EVENT.WIN) arpeggio([523, 659, 784, 1046, 1318], 0.2, 'triangle');
  if (events & EVENT.LOSE) arpeggio([392, 330, 262], 0.22, 'sine');
  if (events & EVENT.PEST) tone(180, 0.18, 'sawtooth', 0.05);
  if (events & EVENT.DENIED) tone(140, 0.08, 'square', 0.04);
}
