// DOM renderer: title screen, moonlit card table, readable cards, life and
// shield totals, score, battle log, and win/loss screens. All art is CSS and
// suit glyphs drawn by this file — no images, fonts or network requests.
import { SUITS } from './cards.js';
import { foeIntent } from './ai.js';

const esc = (text) => String(text).replace(/[&<>"]/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
));

function healthBar(who) {
  const pct = Math.max(0, Math.round((who.hp / who.maxHp) * 100));
  return `<div class="hpbar"><span style="width:${pct}%"></span></div>`;
}

function duelistPanel(state, side) {
  const who = side === 'player' ? state.player : state.foe;
  const active = state.turn === side && state.screen === 'play';
  return `
    <section class="duelist ${side} ${active ? 'active' : ''}">
      <div class="avatar ${side}" aria-hidden="true">${side === 'player' ? '◐' : '♛'}</div>
      <div class="who">
        <h2>${esc(who.name)}</h2>
        <p>${esc(who.title)}</p>
        ${healthBar(who)}
      </div>
      <div class="totals">
        <strong class="hp">♥ ${who.hp}/${who.maxHp}</strong>
        <span class="shield">⛨ ${who.shield} shield</span>
        <span class="energy">${'●'.repeat(who.energy)}${'○'.repeat(Math.max(0, who.maxEnergy - who.energy))} ${who.energy} energy</span>
      </div>
    </section>`;
}

function cardFace(card, options = {}) {
  const suit = SUITS[card.suit];
  const playable = options.playable;
  const selected = options.selected;
  const tag = options.button ? 'button' : 'article';
  const attrs = options.button
    ? `type="button" data-card="${card.uid}" ${playable ? '' : 'disabled'} aria-label="Play ${esc(card.name)}, cost ${card.cost}, ${esc(card.text)}"`
    : '';
  return `
    <${tag} class="card suit-${card.suit} ${playable ? 'playable' : ''} ${selected ? 'selected' : ''}"
      style="--suit:${suit.color};--deep:${suit.deep}" ${attrs}>
      <span class="cost" title="Energy cost">${card.cost}</span>
      <span class="glyph" aria-hidden="true">${suit.glyph}</span>
      <strong class="card-name">${esc(card.name)}</strong>
      <span class="power">${card.kind === 'attack' ? '⚔' : card.kind === 'shield' ? '⛨' : card.kind === 'heal' ? '♥' : '✦'} ${card.power}</span>
      <span class="card-text">${esc(card.text)}</span>
      <span class="suit-label">${suit.label}${options.keyHint ? ` · key ${options.keyHint}` : ''}</span>
    </${tag}>`;
}

function foeHand(state) {
  return `<div class="foe-hand" aria-label="Captain Vey holds ${state.foe.hand.length} cards">
    ${state.foe.hand.map((card, i) => `
      <div class="card-back" style="--tilt:${(i - (state.foe.hand.length - 1) / 2) * 5}deg">
        <span>◐</span><small>TIDEBOUND</small>
      </div>`).join('')}
  </div>`;
}

function lastPlayed(state) {
  if (!state.lastPlayed) {
    return `<div class="table-center empty"><span class="moon">☾</span>
      <p>Chain two cards of one suit for +2 power.<br>Read Captain Vey's intent, then answer it.</p></div>`;
  }
  const { side, card, chained } = state.lastPlayed;
  return `<div class="table-center">
    <p class="played-by">${side === 'player' ? 'You played' : 'Captain Vey played'}${chained ? ' · <b>SUIT CHAIN +2</b>' : ''}</p>
    ${cardFace(card)}
  </div>`;
}

export function renderTitle(root) {
  root.innerHTML = `
    <section class="screen title-screen">
      <div class="title-cards" aria-hidden="true">
        ${['tide', 'ember', 'grove', 'storm'].map((suit, i) => `
          <div class="mini-card" style="--suit:${SUITS[suit].color};--tilt:${(i - 1.5) * 9}deg">
            <span>${SUITS[suit].glyph}</span><small>${SUITS[suit].label}</small>
          </div>`).join('')}
      </div>
      <p class="eyebrow">AN ORIGINAL DUEL OF TIDES AND EMBERS</p>
      <h1>Tidebound<br>Duels</h1>
      <p class="tagline">Out-read Captain Vey across a moonlit table. Spend energy,
        chain matching suits for bonus power, raise shields against her announced
        intent — and take the Ninth Tide.</p>
      <div class="how">
        <span><b>1–5 / click</b> play a card</span>
        <span><b>E</b> end turn</span>
        <span><b>Same suit twice</b> +2 power</span>
        <span><b>40 ♥</b> each — first to fall loses</span>
      </div>
      <button class="primary" data-action="start" type="button">▶ &nbsp;Sit at the table</button>
      <p class="fine">Keyboard &amp; mouse · plays fully offline · one complete duel, about five minutes</p>
    </section>`;
}

export function renderTable(root, state, selectedUid) {
  const yourTurn = state.turn === 'player' && !state.busy;
  root.innerHTML = `
    <section class="screen table-screen">
      <header class="topbar">
        <div class="brand">◐ TIDEBOUND DUELS</div>
        <div class="round">ROUND ${state.round}</div>
        <div class="score">SCORE <strong>${state.score}</strong></div>
        <button class="ghost" data-action="restart" type="button">↻ New duel</button>
      </header>

      ${duelistPanel(state, 'foe')}
      ${foeHand(state)}
      <p class="intent">${esc(foeIntent(state))}</p>

      <div class="felt">
        ${lastPlayed(state)}
        <aside class="log" aria-label="Battle log">
          <h3>Battle log</h3>
          ${state.log.slice(0, 5).map((line) => `<p>${esc(line)}</p>`).join('')}
        </aside>
      </div>

      ${duelistPanel(state, 'player')}
      <div class="hand" aria-label="Your hand">
        ${state.player.hand.map((card, i) => cardFace(card, {
          button: true,
          playable: yourTurn && card.cost <= state.player.energy,
          selected: card.uid === selectedUid,
          keyHint: i + 1,
        })).join('')}
      </div>
      <footer class="actions">
        <span class="hint">${yourTurn
          ? 'Click a glowing card (or press its number). Chain one suit twice for +2.'
          : 'Captain Vey is playing…'}</span>
        <button class="primary end" data-action="end" type="button" ${yourTurn ? '' : 'disabled'}>
          End turn (E) →
        </button>
      </footer>
    </section>`;
}

export function renderEnd(root, state) {
  const won = state.screen === 'win';
  root.innerHTML = `
    <section class="screen end-screen ${won ? 'won' : 'lost'}">
      <div class="burst" aria-hidden="true">${won ? '✦ ☾ ✦' : '◐'}</div>
      <p class="eyebrow">${won ? 'THE NINTH TIDE IS YOURS' : 'THE TIDE KEEPS ITS KEEPER'}</p>
      <h1>${won ? 'Victory!' : 'Defeat'}</h1>
      <p class="tagline">${won
        ? `Captain Vey bows across the table. You finished with ${state.player.hp} health in round ${state.round}.`
        : `Captain Vey still holds ${state.foe.hp} health. Read her intent, shield the big strike, and chain your suits.`}</p>
      <div class="final-stats">
        <span>FINAL SCORE <strong>${state.score}</strong></span>
        <span>ROUNDS <strong>${state.round}</strong></span>
        <span>YOUR HEALTH <strong>♥ ${state.player.hp}/${state.player.maxHp}</strong></span>
        <span>CAPTAIN VEY <strong>♥ ${state.foe.hp}/${state.foe.maxHp}</strong></span>
      </div>
      <button class="primary" data-action="restart" type="button">↻ &nbsp;Play another duel</button>
      <p class="fine">Every duel shuffles a fresh 27-card deck for each duelist.</p>
    </section>`;
}
