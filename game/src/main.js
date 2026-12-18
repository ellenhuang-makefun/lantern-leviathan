// Input and flow: mouse and keyboard, title to duel to victory or defeat.
import { newDuel, playCard, attack, startTurn, log, summon } from './state.js';
import { byId } from './cards.js';
import { vexTurn } from './ai.js';
import { battleHtml, titleHtml, overHtml } from './render.js';
import { sfx, floatNumber, confetti, toggleMute, muted } from './fx.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
let g = newDuel(Number(params.get('seed') || 7));
let showRules = params.get('shot') === 'title';

function render() {
  app.innerHTML = (g.phase === 'title' ? titleHtml(showRules)
    : g.phase === 'over' ? overHtml(g) : battleHtml(g))
    + '<button class="mutebtn" id="mute">' + (muted ? '🔇 sound off' : '🔊 sound on') + '</button>';
  wire();
}

function showFx(fx) {
  for (const f of fx) {
    if (f.kind === 'hero') floatNumber(app, f.who === 'foe' ? 1020 : 1020,
      f.who === 'foe' ? 70 : 400, '-' + f.dmg);
    if (f.kind === 'heal') { floatNumber(app, 1020, 400, '+' + f.dmg, true); sfx.heal(); }
    if (f.kind === 'clash') sfx.hit();
  }
  if (fx.some((f) => f.kind === 'hero')) sfx.hit();
}

function afterAction(fx) {
  render();
  showFx(fx);
  if (g.phase === 'over') {
    if (g.winner === 'you') { sfx.win(); confetti(app); } else sfx.lose();
  }
}
function endTurn() {
  if (g.phase !== 'battle') return;
  g.selected = null; g.attacker = null;
  sfx.turn();
  const fx = [];
  startTurn(g, g.foe);
  vexTurn(g, fx);
  if (g.phase !== 'over') {
    g.turn++;
    startTurn(g, g.you);
    log(g, 'Turn ' + g.turn + ': the lantern flares.');
  }
  afterAction(fx);
}

function clickHand(i) {
  if (g.selected === i) {
    const fx = [];
    if (playCard(g, g.you, g.foe, i, fx)) { sfx.play(); g.selected = null; afterAction(fx); }
    else { g.selected = null; render(); }
  } else { g.selected = i; g.attacker = null; render(); }
}

function wire() {
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  on('mute', () => { toggleMute(); render(); });
  on('start', () => { g.phase = 'battle'; log(g, 'Vex: "Nice lantern. I collect those."'); render(); });
  on('rules', () => { showRules = !showRules; render(); });
  on('again', () => { g = newDuel(Math.floor(Math.random() * 1e9)); g.phase = 'battle'; render(); });
  on('endturn', endTurn);
  app.querySelectorAll('[data-hand]').forEach((el) =>
    el.onclick = () => clickHand(Number(el.dataset.hand)));
  app.querySelectorAll('[data-unit]').forEach((el) => el.onclick = () => {
    const uid = Number(el.dataset.unit);
    const u = g.you.board.find((x) => x.uid === uid);
    if (u && u.ready) { g.attacker = uid; g.selected = null; render(); }
  });
  app.querySelectorAll('[data-target]').forEach((el) => el.onclick = () => {
    if (!g.attacker) return;
    const fx = [];
    if (attack(g, g.you, g.foe, g.attacker, Number(el.dataset.target), fx)) {
      g.attacker = null; afterAction(fx);
    }
  });
  const foeHero = app.querySelector('.topbar .hero');
  if (foeHero) foeHero.onclick = () => {
    if (!g.attacker) return;
    const fx = [];
    if (attack(g, g.you, g.foe, g.attacker, 'hero', fx)) { g.attacker = null; afterAction(fx); }
  };
}

document.addEventListener('keydown', (e) => {
  if (g.phase === 'title' && e.key === 'Enter') document.getElementById('start')?.click();
  if (g.phase === 'over' && (e.key === 'r' || e.key === 'R')) document.getElementById('again')?.click();
  if (g.phase !== 'battle') return;
  if (e.key === ' ') { e.preventDefault(); endTurn(); }
  if (e.key === 'Escape') { g.selected = null; g.attacker = null; render(); }
  const n = Number(e.key);
  if (n >= 1 && n <= g.you.hand.length) clickHand(n - 1);
});
// Deterministic showcase states for screenshots: real renders of this code.
function showcase(shot) {
  if (shot === 'battle' || shot === 'win' || shot === 'loss') {
    g.phase = 'battle';
    g.turn = 6;
    g.you.hp = 24; g.you.shield = 5; g.you.energy = 4; g.you.maxEnergy = 6;
    g.foe.hp = 18; g.foe.energy = 2; g.foe.maxEnergy = 6;
    const put = (p, id, hp, ready) => {
      const u = summon(byId(id), p); u.hp = hp; u.ready = ready; p.board.push(u); return u;
    };
    put(g.foe, 'coral-knight', 4, true);
    put(g.foe, 'mist-serpent', 4, true);
    put(g.foe, 'comet-cat', 2, true);
    put(g.you, 'cinder-fox', 2, true);
    put(g.you, 'phoenix-pup', 4, true);
    put(g.you, 'bramble-bear', 3, false);
    g.you.hand = ['nova-dragon', 'ember-blast', 'tide-oracle', 'lantern-ward', 'seed-sprite'].map(byId);
    g.foe.hand = g.foe.hand.slice(0, 4);
    g.selected = 1;
    g.log = ['Vex plays Coral Knight.', 'Cinder Fox trades with Mist Serpent.',
      'Ember synergy: your flames gain +1 ⚔.', 'Turn 6: the lantern flares.'];
    g.stats = { dealt: 12, played: 7 };
    if (shot === 'win') { g.phase = 'over'; g.winner = 'you'; g.foe.hp = 0; g.you.hp = 17; }
    if (shot === 'loss') { g.phase = 'over'; g.winner = 'foe'; g.you.hp = 0; g.foe.hp = 9; }
  }
}
showcase(params.get('shot'));
render();
if (params.get('shot') === 'win') confetti(app);
