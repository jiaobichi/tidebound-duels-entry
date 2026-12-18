// Rules engine: pure state transitions for one duel. The renderer only reads
// this state, and the AI plays through the same playCard/endTurn functions as
// the human, so both sides obey identical costs, shields and combo rules.
import { buildDeck } from './cards.js';

export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function duelist(name, title, deck) {
  return {
    name, title, hp: 40, maxHp: 40, shield: 0,
    energy: 3, maxEnergy: 3, deck, hand: [], discard: [],
    lastSuit: null, combo: 0,
  };
}

export function createGame(seed = Date.now()) {
  const random = seededRandom(seed);
  const player = duelist('You', 'Tidebound duelist', buildDeck(random));
  const foe = duelist('Captain Vey', 'Keeper of the Ninth Tide', buildDeck(random));
  const state = {
    screen: 'title', round: 1, turn: 'player', score: 0,
    player, foe, log: ['Captain Vey waits across the moonlit table.'],
    lastPlayed: null, winner: null, busy: false, random,
  };
  drawCards(state, player, 5);
  drawCards(state, foe, 5);
  return state;
}

export function drawCards(state, who, count) {
  for (let i = 0; i < count; i += 1) {
    if (who.deck.length === 0) {
      who.deck = who.discard.splice(0).sort(() => state.random() - 0.5);
      if (who.deck.length === 0) return;
    }
    if (who.hand.length < 8) who.hand.push(who.deck.pop());
  }
}

function dealDamage(state, target, amount, sourceName) {
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  const through = amount - blocked;
  target.hp = Math.max(0, target.hp - through);
  if (target === state.foe) state.score += through * 10;
  state.log.unshift(
    `${sourceName} hits ${target.name} for ${through}` +
    (blocked ? ` (${blocked} stopped by shield).` : '.'),
  );
  if (target.hp <= 0) finish(state, target === state.foe ? 'player' : 'foe');
  return through;
}

export function canPlay(state, who, card) {
  return state.screen === 'play' && !state.busy && card.cost <= who.energy;
}

export function playCard(state, side, uidWanted) {
  const who = side === 'player' ? state.player : state.foe;
  const target = side === 'player' ? state.foe : state.player;
  const index = who.hand.findIndex((card) => card.uid === uidWanted);
  if (index < 0) return false;
  const card = who.hand[index];
  if (card.cost > who.energy || state.winner) return false;

  who.hand.splice(index, 1);
  who.energy -= card.cost;
  // Combo rule: chaining the same suit twice in a turn adds +2 power and
  // score, so hand order is a real decision rather than "play the biggest".
  const chained = who.lastSuit === card.suit;
  who.combo = chained ? who.combo + 1 : 0;
  who.lastSuit = card.suit;
  const bonus = chained ? 2 : 0;
  if (chained && side === 'player') state.score += 25;

  if (card.kind === 'attack') dealDamage(state, target, card.power + bonus, `${who.name}'s ${card.name}`);
  if (card.kind === 'shield') {
    who.shield += card.power + bonus;
    state.log.unshift(`${who.name} raises ${card.power + bonus} shield with ${card.name}.`);
  }
  if (card.kind === 'heal') {
    const healed = Math.min(who.maxHp - who.hp, card.power + bonus);
    who.hp += healed;
    state.log.unshift(`${who.name} restores ${healed} health with ${card.name}.`);
  }
  if (card.kind === 'energy') {
    who.energy += card.power;
    state.log.unshift(`${who.name} surges with ${card.name}: +${card.power} energy.`);
  }
  if (card.draw) drawCards(state, who, card.draw);
  who.discard.push(card);
  state.lastPlayed = { side, card, chained };
  return true;
}

function beginTurn(state, who) {
  who.maxEnergy = Math.min(6, 2 + state.round);
  who.energy = who.maxEnergy;
  who.shield = Math.floor(who.shield / 2);
  who.lastSuit = null;
  who.combo = 0;
  drawCards(state, who, Math.max(0, 5 - who.hand.length));
}

export function endPlayerTurn(state) {
  if (state.winner) return;
  state.turn = 'foe';
  state.log.unshift('Captain Vey studies the tide and answers…');
  beginTurn(state, state.foe);
}

export function endFoeTurn(state) {
  if (state.winner) return;
  state.round += 1;
  state.turn = 'player';
  beginTurn(state, state.player);
  state.log.unshift(`Round ${state.round}. The tide turns back to you.`);
}

function finish(state, winner) {
  state.winner = winner;
  state.screen = winner === 'player' ? 'win' : 'loss';
  if (winner === 'player') state.score += 250 + state.player.hp * 15;
  state.log.unshift(winner === 'player'
    ? 'Captain Vey bows. The Ninth Tide is yours.'
    : 'The tide closes over your hand. Captain Vey keeps the table.');
}
