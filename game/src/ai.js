// Captain Vex: a readable opponent. Her intent is shown before she acts,
// so every one of her turns can be planned against.
import { atkOf, legalTargets, playCard, attack, synergySuits } from './state.js';

export function vexIntent(g) {
  const ready = g.foe.board.filter((u) => u.ready);
  const guards = g.you.board.filter((u) => u.card.kw === 'guard');
  if (!ready.length) return 'Vex is gathering her crew…';
  const total = ready.reduce((s, u) => s + atkOf(g.foe, u), 0);
  if (guards.length) return 'Vex must break your Guard (' + total + ' attack ready).';
  if (total >= g.you.hp + g.you.shield) return 'Vex smells a finish: ' + total + ' attack ready!';
  return 'Vex plans to strike your lantern for ' + total + '.';
}

function cardScore(g, card) {
  let score = card.cost * 2;
  if (card.kind === 'creature') {
    score += card.atk + card.hp;
    if (g.foe.board.some((u) => u.card.suit === card.suit)) score += 3; // chase synergy
    if (card.kw === 'guard' && g.you.board.length >= 2) score += 3;
    if (card.kw === 'rush') score += 2;
  } else if (card.spell === 'starfall') score += g.you.board.length * 3;
  else if (card.spell === 'blast3') score += 4;
  else score += 3;
  return score;
}

export function vexTurn(g, fx) {
  // Play the best affordable cards, synergy first.
  let guard = 0;
  while (guard++ < 8) {
    let best = -1, bestScore = -1;
    g.foe.hand.forEach((card, i) => {
      if (card.cost <= g.foe.energy && cardScore(g, card) > bestScore) {
        bestScore = cardScore(g, card); best = i;
      }
    });
    if (best < 0 || !playCard(g, g.foe, g.you, best, fx)) break;
    if (g.phase === 'over') return;
  }
  // Attack: take a clean kill, else go for the lantern.
  for (const u of [...g.foe.board]) {
    if (g.phase === 'over') return;
    if (!u.ready) continue;
    const targets = legalTargets(g, g.foe, g.you);
    const kill = g.you.board.find((t) => targets.includes(t.uid)
      && atkOf(g.foe, u) >= t.hp && atkOf(g.you, t) < u.hp);
    const mustGuard = targets.length && targets[0] !== 'hero'
      && g.you.board.some((t) => t.card.kw === 'guard');
    const target = kill ? kill.uid
      : mustGuard ? targets.sort((a, b) =>
          (g.you.board.find((t) => t.uid === a)?.hp || 99)
          - (g.you.board.find((t) => t.uid === b)?.hp || 99))[0]
      : 'hero';
    attack(g, g.foe, g.you, u.uid, target, fx);
  }
  const suits = synergySuits(g.foe);
  if (suits.length) g.banner = 'Vex holds ' + suits.join(' + ') + ' synergy: +1 attack.';
}
