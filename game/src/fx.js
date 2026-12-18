// Sound and flourish: tiny WebAudio chimes, floating numbers, confetti.
let ctx = null;
export let muted = false;
export function toggleMute() { muted = !muted; return muted; }

function tone(freq, dur, type, gain, when) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.08, ctx.currentTime + (when || 0));
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (when || 0) + dur);
    o.connect(g).connect(ctx.destination);
    o.start(ctx.currentTime + (when || 0));
    o.stop(ctx.currentTime + (when || 0) + dur);
  } catch (e) { /* sound is a garnish, never a gate */ }
}
export const sfx = {
  play: () => { tone(520, 0.12, 'triangle'); tone(780, 0.14, 'triangle', 0.06, 0.07); },
  hit: () => tone(150, 0.18, 'sawtooth', 0.07),
  heal: () => { tone(660, 0.15); tone(880, 0.2, 'sine', 0.06, 0.1); },
  turn: () => tone(440, 0.1, 'triangle', 0.05),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.09, i * 0.14)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.4, 'sine', 0.09, i * 0.18)),
};

export function floatNumber(app, x, y, text, heal) {
  const el = document.createElement('div');
  el.className = 'floatnum' + (heal ? ' heal' : '');
  el.textContent = text;
  el.style.left = x + 'px'; el.style.top = y + 'px';
  app.appendChild(el);
  setTimeout(() => el.remove(), 1050);
}

export function confetti(app) {
  const colors = ['#e8b64c', '#d64533', '#57b6d9', '#7cc46a', '#b48ce0'];
  for (let i = 0; i < 90; i++) {
    const el = document.createElement('div');
    el.className = 'confetti';
    el.style.left = Math.random() * 1260 + 'px';
    el.style.background = colors[i % colors.length];
    el.style.animationDuration = 2.2 + Math.random() * 1.8 + 's';
    el.style.animationDelay = (-Math.random() * 2.4) + 's';
    app.appendChild(el);
    setTimeout(() => el.remove(), 5200);
  }
}
