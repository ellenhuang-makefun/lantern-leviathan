// Rendering: every screen is built from state, cards readable at thumbnail size.
import { SUITS, byId } from './cards.js';
import { atkOf, synergySuits, legalTargets } from './state.js';
import { vexIntent } from './ai.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function cardHtml(card, opts) {
  const o = opts || {};
  const suit = SUITS[card.suit];
  const atk = o.atk !== undefined ? o.atk : card.atk;
  const hp = o.hp !== undefined ? o.hp : card.hp;
  const stats = card.kind === 'creature'
    ? '<div class="stats"><span class="atk">⚔ ' + atk + (atk > card.atk ? '<span class="buff">▲</span>' : '')
      + '</span><span class="hp">♥ ' + hp + '</span></div>' : '';
  const tag = card.kw === 'guard' ? '<div class="tag">GUARD</div>'
    : card.kw === 'rush' ? '<div class="tag">RUSH</div>' : '';
  return '<div class="card s-' + card.suit + (o.cls ? ' ' + o.cls : '') + '"'
    + (o.data ? ' data-' + o.data : '') + '>'
    + '<div class="cost">' + card.cost + '</div>'
    + '<div class="suit" style="color:' + suit.color + '">' + suit.glyph + '</div>'
    + '<div class="cname">' + esc(card.name) + '</div>'
    + '<div class="art">' + card.art + '</div>'
    + '<div class="ctext">' + esc(card.text) + '</div>' + tag + stats + '</div>';
}

function heroHtml(p, foe, g) {
  const pct = Math.max(0, Math.min(100, p.hp / 30 * 100));
  return '<div class="hero"><div class="portrait' + (foe ? ' foe' : '') + '">'
    + (foe ? '🦑' : '🏮') + '</div><div><div class="heroname">' + esc(p.name)
    + (p.shield ? ' <span class="shield">🛡 ' + p.shield + '</span>' : '') + '</div>'
    + '<div class="hpbar"><div class="hpfill" style="width:' + pct + '%"></div>'
    + '<div class="hptext">♥ ' + Math.max(0, p.hp) + ' / 30</div></div></div>'
    + (foe ? '<div class="intent">👁 ' + esc(vexIntent(g)) + '</div>' : '') + '</div>';
}
function boardHtml(g, p, foeSide) {
  const targets = g.attacker ? legalTargets(g, g.you, g.foe) : [];
  return p.board.map((u) => {
    let cls = 'small';
    if (!foeSide && u.ready) cls += ' ready';
    if (!foeSide && !u.ready) cls += ' tired';
    if (foeSide && targets.includes(u.uid)) cls += ' target';
    if (u.rested) cls += ' tired';
    return cardHtml(u.card, { cls, atk: atkOf(p, u), hp: u.hp,
      data: (foeSide ? 'target="' : 'unit="') + u.uid + '"' });
  }).join('') || '<div style="color:rgba(255,255,255,.45);font-style:italic;padding:60px 0">— empty waters —</div>';
}

export function battleHtml(g) {
  const suits = synergySuits(g.you);
  const banner = suits.length
    ? suits.map((s) => SUITS[s].glyph + ' ' + SUITS[s].name + ' synergy +1 ⚔').join(' · ')
    : 'Pair two of a suit for +1 ⚔ synergy';
  const pips = Array.from({ length: g.you.maxEnergy }, (_, i) =>
    '<span class="' + (i < g.you.energy ? '' : 'off') + '">●</span>').join('');
  const hand = g.you.hand.map((card, i) => cardHtml(card, {
    cls: (g.selected === i ? 'sel ' : '') + (card.cost > g.you.energy ? 'dim' : ''),
    data: 'hand="' + i + '"' })).join('');
  const foeHand = g.foe.hand.map(() => '<div class="card back small">🏮</div>').join('');
  const hint = g.attacker ? 'Choose a target — Guard must be answered first. Esc cancels.'
    : g.selected !== null ? 'Click again to play it. Esc cancels.'
    : 'Click a card to play · click a glowing creature, then a target · keys 1–5, Space ends turn';
  return '<div class="topbar"><div class="brand">🏮 Lantern &amp; Leviathan</div>'
    + '<div class="turnpill">Turn ' + g.turn + ' · your move</div>'
    + heroHtml(g.foe, true, g) + '</div>'
    + '<div class="row foehand">' + foeHand + '</div>'
    + '<div class="row board foeboard">' + boardHtml(g, g.foe, true) + '</div>'
    + '<div class="midline"><div class="rule"></div><div class="banner">' + banner
    + '</div><div class="rule"></div></div>'
    + '<div class="row board myboard">' + boardHtml(g, g.you, false) + '</div>'
    + '<div class="log"><h3>Captain\'s log</h3>' + g.log.map(esc).join('<br>')
    + '<div class="deckinfo">Your deck ' + g.you.deck.length + ' · Vex deck ' + g.foe.deck.length + '</div></div>'
    + '<div class="side">' + heroHtml(g.you, false, g)
    + '<div class="energy" style="margin-top:10px">Energy <span class="pips">' + pips
    + '</span> ' + g.you.energy + '/' + g.you.maxEnergy + '</div>'
    + '<button class="endturn" id="endturn">End turn ⏵</button></div>'
    + '<div class="hint">' + hint + '</div>'
    + '<div class="row hand myhand">' + hand + '</div>';
}
export function titleHtml(showRules) {
  const fan = ['nova-dragon', 'cinder-fox', 'coral-knight', 'elder-treant']
    .map((id) => cardHtml(byId(id), {})).join('');
  const legend = Object.values(SUITS).map((s) =>
    '<span style="color:' + s.color + '">' + s.glyph + ' ' + s.name + '</span>').join('');
  const rules = showRules ? '<div class="rules">'
    + '<b>Goal:</b> sink Captain Vex from ♥30 to 0 before she douses your lantern.<br>'
    + '<b>Play:</b> spend ● energy on creatures and spells. Click a glowing creature, then its target.<br>'
    + '<b>Guard</b> must be attacked first · <b>Rush</b> attacks at once · two of a suit grant <b>+1 ⚔ synergy</b>.<br>'
    + '<b>Read her:</b> Vex\'s intent is shown every turn. Counter it, then strike.</div>' : '';
  return '<div class="screen"><h1>Lantern &amp;<br>Leviathan</h1>'
    + '<div class="sub">A card duel against Captain Vex, who collects lighthouses.</div>'
    + '<div class="fan">' + fan + '</div>'
    + '<button class="bigbtn" id="start">⚔ Start the duel</button>'
    + '<button class="ghostbtn" id="rules">' + (showRules ? 'Hide rules' : 'How to play') + '</button>'
    + rules + '<div class="legend">' + legend + '</div></div>';
}

export function overHtml(g) {
  const won = g.winner === 'you';
  return '<div class="screen overpad"><div style="font-size:64px">' + (won ? '🏮✨🐲' : '🦑🌊🏮') + '</div>'
    + '<h1>' + (won ? 'Victory!' : 'Defeat') + '</h1>'
    + '<div class="sub">' + (won
      ? 'The leviathan turns away. Your lantern burns on, keeper.'
      : 'Captain Vex snuffs the lantern and sails off humming.') + '</div>'
    + '<div class="endstats"><div><b>' + g.turn + '</b>turns</div>'
    + '<div><b>' + g.stats.dealt + '</b>damage dealt</div>'
    + '<div><b>' + g.stats.played + '</b>cards played</div>'
    + '<div><b>♥ ' + Math.max(0, g.you.hp) + '–' + Math.max(0, g.foe.hp) + '</b>final life</div></div>'
    + '<button class="bigbtn" id="again">' + (won ? '⚔ Duel again' : '⚔ Rematch') + '</button>'
    + '<div class="sub" style="font-size:15px;margin-top:14px">Press R to play again</div></div>';
}
