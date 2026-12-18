// Entry point: wires the rules engine, Captain Vey's AI, sound and renderer
// together, and handles mouse + keyboard play. `?shot=title|play|win|loss`
// stages deterministic screens so screenshots are real renders of this code.
import { createGame, playCard, endPlayerTurn, endFoeTurn } from './state.js';
import { takeFoeTurn } from './ai.js';
import { renderTitle, renderTable, renderEnd } from './render.js';
import { playTone } from './audio.js';

const root = document.getElementById('app');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261218;

let state = createGame(seed);
let selectedUid = null;

function stageShot(kind) {
  state = createGame(7);
  if (kind === 'title') { state.screen = 'title'; return; }
  state.screen = 'play';
  state.round = 3;
  state.score = 420;
  state.player.hp = 24; state.player.shield = 7;
  state.player.energy = 4; state.player.maxEnergy = 5;
  state.foe.hp = 19; state.foe.shield = 4;
  const showcase = state.player.hand.find((card) => card.kind === 'attack') || state.player.hand[0];
  state.lastPlayed = { side: 'player', card: showcase, chained: true };
  state.log = [
    `Your ${showcase.name} lands with a suit chain (+2).`,
    'Captain Vey raises 4 shield and watches your hand.',
    'Round 3. The tide turns back to you.',
  ];
  if (kind === 'win') {
    state.screen = 'win'; state.winner = 'player';
    state.foe.hp = 0; state.player.hp = 18; state.score = 1010;
  }
  if (kind === 'loss') {
    state.screen = 'loss'; state.winner = 'foe';
    state.player.hp = 0; state.foe.hp = 11; state.score = 390;
  }
}

function draw() {
  if (state.screen === 'title') renderTitle(root);
  else if (state.screen === 'play') renderTable(root, state, selectedUid);
  else renderEnd(root, state);
  status.textContent = state.log[0] || '';
}

function startDuel() {
  state = createGame(Date.now());
  state.screen = 'play';
  selectedUid = null;
  playTone('play');
  draw();
}

function humanPlays(uid) {
  if (state.turn !== 'player' || state.busy) return;
  const card = state.player.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (card.cost > state.player.energy) { playTone('loss'); return; }
  selectedUid = uid;
  draw();
  setTimeout(() => {
    if (playCard(state, 'player', uid)) {
      playTone(card.kind === 'attack' ? 'hit' : card.kind === 'shield' ? 'shield' : card.kind === 'heal' ? 'heal' : 'play');
      if (state.winner) playTone(state.winner === 'player' ? 'win' : 'loss');
    }
    selectedUid = null;
    draw();
  }, 170);
}

function humanEndsTurn() {
  if (state.turn !== 'player' || state.busy || state.winner) return;
  state.busy = true;
  endPlayerTurn(state);
  draw();
  takeFoeTurn(state, () => { playTone('hit'); draw(); }, () => {
    state.busy = false;
    if (!state.winner) endFoeTurn(state);
    if (state.winner) playTone(state.winner === 'player' ? 'win' : 'loss');
    draw();
  });
}

root.addEventListener('click', (event) => {
  const cardButton = event.target.closest('[data-card]');
  if (cardButton) { humanPlays(Number(cardButton.dataset.card)); return; }
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'start' || action === 'restart') startDuel();
  if (action === 'end') humanEndsTurn();
});

window.addEventListener('keydown', (event) => {
  if (state.screen !== 'play') {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); startDuel(); }
    return;
  }
  const index = Number(event.key) - 1;
  if (index >= 0 && state.player.hand[index]) humanPlays(state.player.hand[index].uid);
  if (event.key.toLowerCase() === 'e') humanEndsTurn();
});

const shot = params.get('shot');
if (shot) stageShot(shot);
draw();

// Exposed for local play-testing in the console; not used by the game itself.
window.tidebound = { get state() { return state; }, startDuel, humanPlays, humanEndsTurn };
