// Duel state and rules. Pure logic: rendering lives in render.js.
import { buildDeck, byId } from './cards.js';

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let uid = 1;
export function summon(card, owner) {
  return { uid: uid++, card, owner, hp: card.hp, maxHp: card.hp,
    bonusAtk: 0, bonusHp: 0, ready: card.kw === 'rush', rested: false };
}

export function newDuel(seed) {
  const rng = mulberry(seed);
  const mk = (name) => ({ name, hp: 30, shield: 0, energy: 3, maxEnergy: 3,
    deck: buildDeck(rng), hand: [], board: [] });
  const g = { rng, turn: 1, phase: 'title', winner: null,
    you: mk('You, Lantern Keeper'), foe: mk('Captain Vex'),
    log: [], selected: null, attacker: null, stats: { dealt: 0, played: 0 } };
  for (let i = 0; i < 5; i++) { draw(g, g.you); draw(g, g.foe); }
  return g;
}

export function draw(g, p) {
  if (p.deck.length && p.hand.length < 8) p.hand.push(p.deck.pop());
}
export function log(g, text) {
  g.log.push(text);
  if (g.log.length > 5) g.log.shift();
}

// Suit synergy: two or more friends of one suit each gain +1 attack.
export function synergySuits(p) {
  const counts = {};
  for (const u of p.board) counts[u.card.suit] = (counts[u.card.suit] || 0) + 1;
  return Object.keys(counts).filter((s) => counts[s] >= 2);
}
export function atkOf(p, u) {
  return u.card.atk + u.bonusAtk + (synergySuits(p).includes(u.card.suit) ? 1 : 0);
}

export function hurtHero(g, p, dmg, fx) {
  const soaked = Math.min(p.shield, dmg);
  p.shield -= soaked;
  p.hp -= dmg - soaked;
  if (fx) fx.push({ kind: 'hero', who: p === g.you ? 'you' : 'foe', dmg });
  if (p.hp <= 0) { g.winner = p === g.you ? 'foe' : 'you'; g.phase = 'over'; }
}

export function sweepDead(g) {
  for (const p of [g.you, g.foe]) {
    const dead = p.board.filter((u) => u.hp <= 0);
    for (const u of dead) log(g, u.card.name + ' is swept away.');
    p.board = p.board.filter((u) => u.hp > 0);
  }
}

export function playCard(g, p, foe, index, fx) {
  const card = p.hand[index];
  if (!card || card.cost > p.energy) return false;
  if (card.kind === 'creature' && p.board.length >= 4) return false;
  p.hand.splice(index, 1);
  p.energy -= card.cost;
  if (p === g.you) g.stats.played++;
  if (card.kind === 'creature') {
    const u = summon(card, p);
    p.board.push(u);
    log(g, p.name.split(',')[0] + ' plays ' + card.name + '.');
    onPlay(g, p, foe, u, fx);
  } else {
    log(g, p.name.split(',')[0] + ' casts ' + card.name + '.');
    castSpell(g, p, foe, card, fx);
  }
  sweepDead(g);
  return true;
}
function onPlay(g, p, foe, u, fx) {
  const kw = u.card.kw;
  if (kw === 'ping') hurtHero(g, foe, 1, fx);
  if (kw === 'draw') draw(g, p);
  if (kw === 'energy') p.energy = Math.min(p.maxEnergy + 1, p.energy + 1);
  if (kw === 'heal3') { p.hp = Math.min(30, p.hp + 3); if (fx) fx.push({ kind: 'heal', who: p === g.you ? 'you' : 'foe', dmg: 3 }); }
  if (kw === 'buff') {
    const friend = p.board.find((x) => x !== u);
    if (friend) { friend.bonusAtk++; friend.hp++; friend.maxHp++; }
  }
}

function castSpell(g, p, foe, card, fx) {
  const s = card.spell;
  if (s === 'blast3') {
    const guard = foe.board.find((u) => u.card.kw === 'guard');
    if (guard) guard.hp -= 3; else hurtHero(g, foe, 3, fx);
  }
  if (s === 'rain') { p.hp = Math.min(30, p.hp + 6); draw(g, p); if (fx) fx.push({ kind: 'heal', who: p === g.you ? 'you' : 'foe', dmg: 6 }); }
  if (s === 'snare') {
    const target = [...foe.board].sort((a, b) => atkOf(foe, b) - atkOf(foe, a))[0];
    if (target) { target.hp -= 2; target.rested = true; target.ready = false; }
    else hurtHero(g, foe, 2, fx);
  }
  if (s === 'starfall') for (const u of foe.board) u.hp -= 2;
  if (s === 'draw2') { draw(g, p); draw(g, p); }
  if (s === 'ward') p.shield += 5;
}

// Attack: creatures trade damage; Guard must be answered first.
export function legalTargets(g, p, foe) {
  const guards = foe.board.filter((u) => u.card.kw === 'guard');
  return guards.length ? guards.map((u) => u.uid) : foe.board.map((u) => u.uid).concat(['hero']);
}

export function attack(g, p, foe, attackerUid, target, fx) {
  const a = p.board.find((u) => u.uid === attackerUid);
  if (!a || !a.ready) return false;
  if (!legalTargets(g, p, foe).includes(target)) return false;
  a.ready = false;
  const dmg = atkOf(p, a);
  if (target === 'hero') {
    hurtHero(g, foe, dmg, fx);
    if (p === g.you) g.stats.dealt += dmg;
    log(g, a.card.name + ' hits ' + foe.name.split(',')[0] + ' for ' + dmg + '.');
  } else {
    const d = foe.board.find((u) => u.uid === target);
    d.hp -= dmg;
    a.hp -= atkOf(foe, d);
    if (fx) fx.push({ kind: 'clash', uid: d.uid, dmg });
    log(g, a.card.name + ' trades with ' + d.card.name + '.');
  }
  sweepDead(g);
  return true;
}

export function startTurn(g, p) {
  p.maxEnergy = Math.min(7, p.maxEnergy + (g.turn > 1 || p === g.foe ? 1 : 0));
  p.energy = p.maxEnergy;
  draw(g, p);
  for (const u of p.board) { u.ready = !u.rested; u.rested = false; }
}
export { byId };
