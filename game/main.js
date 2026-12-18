'use strict';
/* Tide & Ember — Lantern Duel: turn flow, card resolution, resonance
   combos, input (mouse + keyboard), and the title/win/loss screens.
   Two duelists, 30 life each, 4 lantern-light a turn. Her hand is
   face-up: read it, counter it, chain one suit for +2 resonance. */

const MAX_LIFE = 30;
const MAX_LIGHT = 4;
const HAND_LIMIT = 7;
const SHIELD_CAP = 15;
const RESONANCE_BONUS = 2;
const KEEPER_THINK_MS = 900;
const KEEPER_PLAY_MS = 700;

let state = null;

function newDuelist(random) {
  return {
    hp: MAX_LIFE, maxHp: MAX_LIFE, shield: 0,
    light: MAX_LIGHT, maxLight: MAX_LIGHT,
    hand: [], deck: buildShuffledDeck(random),
  };
}

function drawCards(duelist, count, dealtUids) {
  for (let i = 0; i < count; i++) {
    if (duelist.hand.length >= HAND_LIMIT) return;
    if (duelist.deck.length === 0) {
      if (state.discard.length === 0) return;
      duelist.deck = state.discard.splice(0).sort(() => Math.random() - 0.5);
    }
    const card = duelist.deck.pop();
    duelist.hand.push(card);
    if (dealtUids) dealtUids.push(card.uid);
  }
}

function freshGame(random) {
  state = {
    player: newDuelist(random),
    keeper: newDuelist(random),
    discard: [], turn: 'player', round: 1,
    selected: -1, busy: false, over: false,
    playerSuitsPlayed: [], keeperSuitsPlayed: [],
    playerLastSuit: null, keeperLastSuit: null,
    playerScore: 0, keeperScore: 0, cardsPlayed: 0,
    log: 'Your turn — chain one suit for resonance, counter her last suit for +2!',
    highlightUid: null, dealtUids: [],
  };
  drawCards(state.player, 5, state.dealtUids);
  drawCards(state.keeper, 5, null);
  return state;
}

function dealDamage(attacker, defender, amount, isPlayerAttacking) {
  const absorbed = Math.min(defender.shield, amount);
  defender.shield -= absorbed;
  const through = amount - absorbed;
  defender.hp = Math.max(0, defender.hp - through);
  if (isPlayerAttacking) state.playerScore += amount; else state.keeperScore += amount;
  return { absorbed, through };
}

function resolveCard(side, card) {
  const self = side === 'player' ? state.player : state.keeper;
  const foe = side === 'player' ? state.keeper : state.player;
  const suitsPlayed = side === 'player' ? state.playerSuitsPlayed : state.keeperSuitsPlayed;
  /* Resonance chain escalates: the second card of a suit this turn
     lands +2, the third +4 — the chain chip on the table counts it. */
  const chainCount = suitsPlayed.filter((s) => s === card.suit).length;
  const resonance = chainCount * RESONANCE_BONUS;
  /* Element counter: your suit hunts the foe's last-played suit. */
  const foeLastSuit = side === 'player' ? state.keeperLastSuit : state.playerLastSuit;
  const counter = elementCounterBonus(card.suit, foeLastSuit);
  const comboBonus = resonance + counter;
  suitsPlayed.push(card.suit);
  if (side === 'player') state.playerLastSuit = card.suit; else state.keeperLastSuit = card.suit;
  self.light -= card.cost;
  state.cardsPlayed += 1;
  state.discard.push(card);
  const who = side === 'player' ? 'You play' : 'Keeper plays';
  let note = who + ' ' + SUITS[card.suit].glyph + ' ' + card.name +
    (resonance ? ' — RESONANCE CHAIN ×' + (chainCount + 1) + ' +' + resonance + '!' : '') +
    (counter ? ' — COUNTER +' + counter + ' vs her ' + SUITS[foeLastSuit].name + '!' : '') +
    (comboBonus ? '' : '.');

  if (card.kind === 'strike' || card.kind === 'drain' || card.kind === 'surge') {
    let damage = card.power + comboBonus;
    if (card.kind === 'surge') damage += Math.floor(self.shield / 2);
    const hit = dealDamage(self, foe, damage, side === 'player');
    note += ' ' + damage + ' damage' + (hit.absorbed ? ' (' + hit.absorbed + ' blocked)' : '') + '.';
    spawnFloater('-' + hit.through + ' ❤', side === 'player' ? '#ffd75e' : '#ff8a7a',
      document.getElementById(side === 'player' ? 'keeper-bar' : 'player-bar'));
    LanternAudio.takeHit();
    if (card.kind === 'drain') {
      const healed = Math.min(self.maxHp - self.hp, Math.ceil(card.power / 2));
      self.hp += healed;
      note += ' Heals ' + healed + '.';
    }
  } else if (card.kind === 'ward') {
    const gained = Math.min(SHIELD_CAP - self.shield, card.power + comboBonus);
    self.shield += gained;
    note += ' +' + gained + ' shield.';
    spawnFloater('⛨ +' + gained, '#9fd8ff', document.getElementById(side === 'player' ? 'player-bar' : 'keeper-bar'));
  } else if (card.kind === 'mend') {
    const healed = Math.min(self.maxHp - self.hp, card.power + comboBonus);
    self.hp += healed;
    note += ' Heals ' + healed + ' life.';
    spawnFloater('✚ +' + healed, '#9fe870', document.getElementById(side === 'player' ? 'player-bar' : 'keeper-bar'));
    LanternAudio.heal();
  } else if (card.kind === 'draw') {
    const count = card.power + (comboBonus ? 1 : 0);
    drawCards(self, count, side === 'player' ? state.dealtUids : null);
    note += ' Draws ' + count + '.';
  }
  if (card.bonusDraw) drawCards(self, card.bonusDraw, side === 'player' ? state.dealtUids : null);
  if (card.bonusShield) self.shield = Math.min(SHIELD_CAP, self.shield + card.bonusShield);
  if (card.bonusLight) self.light = Math.min(self.maxLight + 2, self.light + card.bonusLight);
  if (comboBonus) LanternAudio.resonance(); else LanternAudio.playCard(card.suit);
  state.log = note;
  checkGameOver();
}

function checkGameOver() {
  if (state.over) return;
  if (state.keeper.hp <= 0) endGame(true);
  else if (state.player.hp <= 0) endGame(false);
}

function endGame(playerWon) {
  state.over = true;
  state.turn = 'over';
  state.busy = false;
  LanternAudio.fanfare(playerWon);
  showOverlay(playerWon ? 'win' : 'loss');
  renderAll();
}

function playSelectedCard() {
  if (!state || state.over || state.busy || state.turn !== 'player') return;
  const card = state.player.hand[state.selected];
  if (!card) { state.log = 'Pick a card first — click it, or press 1–5.'; renderAll(); return; }
  if (card.cost > state.player.light) {
    state.log = card.name + ' needs ' + card.cost + ' light; you have ' + state.player.light + '.';
    renderAll(); return;
  }
  state.player.hand.splice(state.selected, 1);
  state.selected = -1;
  resolveCard('player', card);
  renderAll();
}

function selectCard(index) {
  if (!state || state.over || state.busy || state.turn !== 'player') return;
  if (state.selected === index) { playSelectedCard(); return; }
  state.selected = index;
  LanternAudio.wake();
  LanternAudio.selectCard();
  const card = state.player.hand[index];
  if (card) {
    const chainCount = state.playerSuitsPlayed.filter((s) => s === card.suit).length;
    const counter = elementCounterBonus(card.suit, state.keeperLastSuit);
    const bonus = chainCount * RESONANCE_BONUS + counter;
    state.log = SUITS[card.suit].glyph + ' ' + card.name + ' — ' + card.text +
      (bonus ? ' Combo ready: +' + bonus + (counter ? ' (counter!)' : ' (resonance chain!)') +
        ' Click again to unleash.' : ' Click again or press Enter to play.');
  }
  renderAll();
}

function beginTurn(side) {
  const duelist = side === 'player' ? state.player : state.keeper;
  duelist.light = duelist.maxLight;
  duelist.shield = Math.floor(duelist.shield / 2); // walls crumble overnight
  if (side === 'player') state.playerSuitsPlayed = []; else state.keeperSuitsPlayed = [];
  drawCards(duelist, 1, side === 'player' ? state.dealtUids : null);
}

function endPlayerTurn() {
  if (!state || state.over || state.busy || state.turn !== 'player') return;
  state.selected = -1;
  state.turn = 'keeper';
  state.busy = true;
  state.log = 'The Lantern Keeper considers her hand…';
  beginTurn('keeper');
  renderAll();
  setTimeout(keeperStep, KEEPER_THINK_MS);
}

function keeperStep() {
  if (state.over) return;
  const index = chooseKeeperPlay(state);
  if (index === -1) {
    state.highlightUid = null;
    state.turn = 'player';
    state.busy = false;
    state.round += 1;
    beginTurn('player');
    state.log = 'Round ' + state.round + ' — your turn. Her hand is face-up: counter it!';
    renderAll();
    return;
  }
  const card = state.keeper.hand[index];
  state.highlightUid = card.uid;
  state.log = keeperTauntFor(card);
  renderAll();
  setTimeout(() => {
    state.keeper.hand.splice(index, 1);
    state.highlightUid = null;
    resolveCard('keeper', card);
    renderAll();
    if (!state.over) setTimeout(keeperStep, KEEPER_PLAY_MS + 150);
  }, KEEPER_PLAY_MS);
}

function renderAll() {
  renderDuelistBar(document.getElementById('keeper-bar'), state.keeper,
    { face: '🏮', label: 'The Lantern Keeper', fillClass: 'keeper', score: state.keeperScore });
  renderDuelistBar(document.getElementById('player-bar'), state.player,
    { face: '🧭', label: 'You, the Tidecaller', fillClass: '', score: state.playerScore });
  renderHandRow(document.getElementById('keeper-hand'), state.keeper,
    { highlightUid: state.highlightUid });
  renderHandRow(document.getElementById('player-hand'), state.player,
    { keyHints: true, selectedIndex: state.selected, dimUnaffordable: state.turn === 'player',
      dealtUids: state.dealtUids, onCardClick: selectCard,
      resonanceSuits: state.turn === 'player' ? state.playerSuitsPlayed : [],
      counterSuit: state.turn === 'player' ? state.keeperLastSuit : null });
  state.dealtUids = [];
  renderPiles(state);
  renderComboChips(state);
  document.getElementById('turn-label').textContent = state.over
    ? (state.keeper.hp <= 0 ? '🏆 Victory!' : '🌊 The tide takes you…')
    : state.turn === 'player' ? '⚔ Your turn · Round ' + state.round : '🏮 Keeper’s turn · Round ' + state.round;
  document.getElementById('log-line').textContent = state.log;
  const mine = state.turn === 'player' && !state.busy && !state.over;
  document.getElementById('play-button').disabled = !mine;
  document.getElementById('end-button').disabled = !mine;
  document.getElementById('mute-button').textContent = LanternAudio.muted ? 'Muted M' : 'Sound M';
}

function showOverlay(screen) {
  const overlay = document.getElementById('overlay');
  const fan = document.getElementById('overlay-fan');
  fan.innerHTML = '';
  ['ember-nova', 'tide-mend', 'stone-wall', 'gale-cyclone'].forEach((id) => {
    fan.appendChild(cardElement(makeCardFromTemplate(findTemplateById(id)), {}));
  });
  const title = document.getElementById('overlay-title');
  const subtitle = document.getElementById('overlay-subtitle');
  const text = document.getElementById('overlay-text');
  const stats = document.getElementById('overlay-stats');
  const button = document.getElementById('overlay-button');
  if (screen === 'title') {
    title.textContent = 'Tide & Ember';
    subtitle.textContent = '— Lantern Duel —';
    text.textContent = 'Duel the Lantern Keeper across a night-harbour table. Spend 4 light a turn, ' +
      'chain one suit for an escalating resonance bonus, and counter her last-played suit for +2. ' +
      'Her hand is face-up — read it. First lantern to go dark loses, 30 life each.';
    stats.textContent = '▲ Ember ▸ ✦ Gale ▸ ◆ Stone ▸ ● Tide ▸ ▲ Ember · counter = +2';
    button.textContent = 'Light the lanterns ▶';
  } else if (screen === 'win') {
    title.textContent = '🏆 Victory!';
    subtitle.textContent = '— her lantern goes dark —';
    text.textContent = 'The Keeper bows and dims her lantern. The harbour lights are yours tonight, Tidecaller.';
    stats.textContent = 'Rounds ' + state.round + ' · Your damage ★ ' + state.playerScore +
      ' · Life left ❤ ' + state.player.hp + ' · Cards played ' + state.cardsPlayed;
    button.textContent = 'Duel again ▶';
  } else {
    title.textContent = '🌊 Defeat';
    subtitle.textContent = '— your lantern goes dark —';
    text.textContent = 'The tide closes over your light. The Keeper relights the harbour and waits for your return.';
    stats.textContent = 'Rounds ' + state.round + ' · Your damage ★ ' + state.playerScore +
      ' · Her life left ❤ ' + state.keeper.hp + ' · Cards played ' + state.cardsPlayed;
    button.textContent = 'Relight & retry ▶';
  }
  overlay.classList.remove('hidden');
}

function hideOverlay() {
  document.getElementById('overlay').classList.add('hidden');
}

function startDuel() {
  LanternAudio.wake();
  freshGame(Math.random);
  hideOverlay();
  renderAll();
}

/* Deterministic staged states for screenshots (?screen=table|win|loss).
   The normal game needs no parameter and plays in full. */
function stageScreenshotState(screen) {
  freshGame(() => 0.42);
  const pick = (ids) => ids.map((id) => makeCardFromTemplate(findTemplateById(id)));
  state.player.hand = pick(['ember-flare', 'ember-spark', 'tide-mend', 'stone-wall', 'gale-cyclone']);
  state.keeper.hand = pick(['stone-bulwark', 'ember-nova', 'tide-deep', 'gale-dart', 'ember-siphon']);
  state.player.hp = 24; state.player.shield = 4; state.player.light = 3;
  state.keeper.hp = 17; state.keeper.shield = 5; state.keeper.light = 4;
  state.playerScore = 21; state.keeperScore = 14; state.round = 4;
  state.playerSuitsPlayed = ['ember'];
  state.playerLastSuit = 'ember';
  state.keeperLastSuit = 'ember';
  state.selected = 1;
  state.log = '▲ Spark Jab chains +2 · ● Tide counters her ▲ Ember · her Lantern Nova (10) is coming!';
  state.discard = pick(['gale-dart', 'tide-splash', 'stone-pebble', 'ember-spark', 'tide-deep', 'gale-gust']);
  if (screen === 'win') {
    state.keeper.hp = 0; state.player.hp = 13; state.playerScore = 38; state.cardsPlayed = 17;
    state.over = true; state.turn = 'over'; state.selected = -1;
    showOverlay('win');
  } else if (screen === 'loss') {
    state.player.hp = 0; state.keeper.hp = 9; state.playerScore = 26; state.cardsPlayed = 19;
    state.over = true; state.turn = 'over'; state.selected = -1;
    showOverlay('loss');
  } else if (screen === 'title') {
    showOverlay('title');
  } else {
    hideOverlay();
  }
  renderAll();
}

function onKeyDown(event) {
  LanternAudio.wake();
  const key = event.key.toLowerCase();
  if (key >= '1' && key <= '7') selectCard(Number(key) - 1);
  else if (key === 'enter') {
    if (!document.getElementById('overlay').classList.contains('hidden')) startDuel();
    else playSelectedCard();
  }
  else if (key === ' ' || key === 'e') { event.preventDefault(); endPlayerTurn(); }
  else if (key === 'r') startDuel();
  else if (key === 'm') { LanternAudio.muted = !LanternAudio.muted; renderAll(); }
}

function bootLanternDuel() {
  scatterLanternDots();
  document.getElementById('play-button').addEventListener('click', () => { LanternAudio.wake(); playSelectedCard(); });
  document.getElementById('end-button').addEventListener('click', () => { LanternAudio.wake(); endPlayerTurn(); });
  document.getElementById('restart-button').addEventListener('click', startDuel);
  document.getElementById('mute-button').addEventListener('click', () => { LanternAudio.muted = !LanternAudio.muted; renderAll(); });
  document.getElementById('overlay-button').addEventListener('click', startDuel);
  document.addEventListener('keydown', onKeyDown);
  const screen = new URLSearchParams(location.search).get('screen');
  if (screen) stageScreenshotState(screen);
  else { freshGame(Math.random); showOverlay('title'); renderAll(); }
}

bootLanternDuel();
