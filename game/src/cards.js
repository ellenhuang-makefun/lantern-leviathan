// The card pool: four suits told apart by colour and shape, never text alone.
export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', color: '#d64533' },
  tide: { name: 'Tide', glyph: '●', color: '#2b7fb8' },
  thorn: { name: 'Thorn', glyph: '◆', color: '#3f9e4d' },
  star: { name: 'Star', glyph: '★', color: '#8a5fc0' },
};

const C = (id, name, suit, cost, atk, hp, art, text, kw) =>
  ({ id, name, suit, cost, atk, hp, art, text, kw: kw || '', kind: 'creature' });
const S = (id, name, suit, cost, art, text, spell) =>
  ({ id, name, suit, cost, atk: 0, hp: 0, art, text, kw: '', kind: 'spell', spell });

export const POOL = [
  C('cinder-fox', 'Cinder Fox', 'ember', 2, 3, 2, '🦊', 'Rush. Attacks at once.', 'rush'),
  C('magma-tortoise', 'Magma Tortoise', 'ember', 3, 2, 6, '🐢', 'Guard. Must be attacked first.', 'guard'),
  C('ash-archer', 'Ash Archer', 'ember', 3, 3, 3, '🏹', 'On play: deal 1 to the foe.', 'ping'),
  C('phoenix-pup', 'Phoenix Pup', 'ember', 5, 5, 4, '🔥', 'Rush. A small sun with wings.', 'rush'),
];
POOL.push(
  C('mist-serpent', 'Mist Serpent', 'tide', 3, 3, 4, '🐍', 'Slips through harbour fog.'),
  C('coral-knight', 'Coral Knight', 'tide', 4, 3, 6, '🪸', 'Guard. Reef-born and stubborn.', 'guard'),
  C('tide-oracle', 'Tide Oracle', 'tide', 2, 1, 3, '🔮', 'On play: draw a card.', 'draw'),
  C('wave-dancer', 'Wave Dancer', 'tide', 4, 5, 3, '🌊', 'Rush. Arrives with the swell.', 'rush'),
  C('seed-sprite', 'Seed Sprite', 'thorn', 1, 1, 2, '🌱', 'On play: gain 1 energy.', 'energy'),
  C('bramble-bear', 'Bramble Bear', 'thorn', 4, 4, 5, '🐻', 'Mostly thorns, partly bear.'),
  C('thorn-archer', 'Thorn Archer', 'thorn', 3, 4, 2, '🌿', 'Arrows grow back. She does not.'),
  C('elder-treant', 'Elder Treant', 'thorn', 6, 5, 8, '🌳', 'Guard. Older than the harbour.', 'guard'),
);
POOL.push(
  C('comet-cat', 'Comet Cat', 'star', 3, 4, 3, '🐱', 'Rush. Chases its own tail-light.', 'rush'),
  C('moon-moth', 'Moon Moth', 'star', 2, 2, 3, '🦋', 'On play: heal your hero 3.', 'heal3'),
  C('star-smith', 'Star Smith', 'star', 4, 3, 5, '⚒', 'On play: +1/+1 to a friend.', 'buff'),
  C('nova-dragon', 'Nova Dragon', 'star', 7, 7, 7, '🐲', 'The lantern the leviathan fears.'),
);
POOL.push(
  S('ember-blast', 'Ember Blast', 'ember', 2, '💥', 'Deal 3 damage to any foe.', 'blast3'),
  S('healing-rain', 'Healing Rain', 'tide', 2, '🌧', 'Heal your hero 6. Draw 1.', 'rain'),
  S('thorn-snare', 'Thorn Snare', 'thorn', 1, '🕸', 'Deal 2 to a creature. It rests.', 'snare'),
  S('starfall', 'Starfall', 'star', 4, '☄', 'Deal 2 to every foe creature.', 'starfall'),
  S('second-wind', 'Second Wind', 'tide', 2, '🍃', 'Draw 2 cards.', 'draw2'),
  S('lantern-ward', 'Lantern Ward', 'star', 2, '🏮', 'Gain 5 shield.', 'ward'),
);

export function buildDeck(rng) {
  const deck = [];
  for (const card of POOL) { deck.push(card); deck.push(card); }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
export const byId = (id) => POOL.find((c) => c.id === id);
