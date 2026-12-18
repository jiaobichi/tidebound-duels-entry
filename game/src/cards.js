// Card catalogue for Tidebound Duels. Every name, suit and effect is original
// to this entry. A card is fully described by data so the rules engine, the
// opponent AI and the renderer all read the same readable values.
export const SUITS = {
  tide:  { label: 'Tide',  glyph: '◐', color: '#35c4e8', deep: '#0b4a68' },
  ember: { label: 'Ember', glyph: '◆', color: '#ff8a4c', deep: '#7a2d12' },
  grove: { label: 'Grove', glyph: '▲', color: '#62d98b', deep: '#14532d' },
  storm: { label: 'Storm', glyph: '✦', color: '#c4a6ff', deep: '#43256e' },
};

export const CARD_TYPES = [
  { id: 'tide-spear',   name: 'Tide Spear',    suit: 'tide',  cost: 1, kind: 'attack', power: 5,  text: 'Deal 5 damage.' },
  { id: 'undertow',     name: 'Undertow',      suit: 'tide',  cost: 2, kind: 'attack', power: 7,  draw: 1, text: 'Deal 7 damage. Draw 1.' },
  { id: 'moonwell',     name: 'Moonwell',      suit: 'tide',  cost: 2, kind: 'heal',   power: 7,  text: 'Restore 7 health.' },
  { id: 'ember-dart',   name: 'Ember Dart',    suit: 'ember', cost: 0, kind: 'attack', power: 3,  text: 'Deal 3 damage.' },
  { id: 'cinder-arc',   name: 'Cinder Arc',    suit: 'ember', cost: 2, kind: 'attack', power: 9,  text: 'Deal 9 damage.' },
  { id: 'phoenix-rite', name: 'Phoenix Rite',  suit: 'ember', cost: 3, kind: 'attack', power: 12, text: 'Deal 12 damage.' },
  { id: 'barkshield',   name: 'Barkshield',    suit: 'grove', cost: 1, kind: 'shield', power: 7,  text: 'Gain 7 shield.' },
  { id: 'rootwall',     name: 'Rootwall',      suit: 'grove', cost: 2, kind: 'shield', power: 11, text: 'Gain 11 shield.' },
  { id: 'seed-keeper',  name: 'Seed Keeper',   suit: 'grove', cost: 1, kind: 'heal',   power: 4,  draw: 1, text: 'Restore 4 health. Draw 1.' },
  { id: 'spark-jolt',   name: 'Spark Jolt',    suit: 'storm', cost: 1, kind: 'attack', power: 4,  draw: 1, text: 'Deal 4 damage. Draw 1.' },
  { id: 'gale-step',    name: 'Gale Step',     suit: 'storm', cost: 1, kind: 'energy', power: 2,  draw: 1, text: 'Gain 2 energy. Draw 1.' },
  { id: 'tempest-crown',name: 'Tempest Crown', suit: 'storm', cost: 3, kind: 'attack', power: 10, draw: 1, text: 'Deal 10 damage. Draw 1.' },
];

const COPIES = {
  'tide-spear': 3, 'undertow': 2, 'moonwell': 2,
  'ember-dart': 3, 'cinder-arc': 3, 'phoenix-rite': 1,
  'barkshield': 3, 'rootwall': 2, 'seed-keeper': 2,
  'spark-jolt': 3, 'gale-step': 2, 'tempest-crown': 1,
};

let uid = 0;
export function buildDeck(random) {
  const deck = [];
  for (const type of CARD_TYPES) {
    for (let i = 0; i < COPIES[type.id]; i += 1) deck.push({ ...type, uid: ++uid });
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
