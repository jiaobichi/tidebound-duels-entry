// Captain Vey's readable AI. Her intent is announced before her turn, and she
// values lethal damage, suit chains, shields when threatened and healing when
// low — strong enough to counter, transparent enough to plan around.
import { playCard } from './state.js';

function cardValue(state, card) {
  const foe = state.foe;
  const player = state.player;
  const chain = foe.lastSuit === card.suit ? 2 : 0;
  if (card.kind === 'attack') {
    const through = Math.max(0, card.power + chain - player.shield);
    return through * 3 + (through >= player.hp ? 100 : 0) + (card.draw || 0) * 2;
  }
  if (card.kind === 'shield') return (player.hand.length >= 4 ? 14 : 8) + card.power;
  if (card.kind === 'heal') return foe.hp <= 14 ? 18 + card.power : 4;
  if (card.kind === 'energy') return 9 + (card.draw || 0) * 2;
  return 1;
}

export function foeIntent(state) {
  const playable = state.foe.hand.filter((card) => card.cost <= Math.min(6, 2 + state.round));
  if (!playable.length) return 'Captain Vey is gathering the tide.';
  const best = [...playable].sort((a, b) => cardValue(state, b) - cardValue(state, a))[0];
  if (best.kind === 'attack') return `Intent: strike hard with ${best.suit} — shield up or finish her first.`;
  if (best.kind === 'shield') return 'Intent: raise a shield wall — save your biggest hit.';
  if (best.kind === 'heal') return 'Intent: mend her wounds — pressure her now.';
  return 'Intent: surge for energy — expect a longer chain next turn.';
}

export function takeFoeTurn(state, onStep, done) {
  const step = () => {
    if (state.winner) { done(); return; }
    const playable = state.foe.hand
      .filter((card) => card.cost <= state.foe.energy)
      .sort((a, b) => cardValue(state, b) - cardValue(state, a));
    // Stop when the remaining cards are worth less than keeping them.
    if (!playable.length || cardValue(state, playable[0]) < 7) { done(); return; }
    playCard(state, 'foe', playable[0].uid);
    onStep();
    setTimeout(step, 720);
  };
  setTimeout(step, 650);
}
