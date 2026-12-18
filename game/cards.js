'use strict';
/* Tide & Ember — card catalogue: four elemental suits, each told apart
   by colour AND shape, and the deck recipe both duelists draw from. */

const SUITS = {
  ember: { name: 'Ember', glyph: '▲', colour: '#ff7a3c', deep: '#8a2c10', tagline: 'burns bright, hits hard' },
  tide:  { name: 'Tide',  glyph: '●', colour: '#2fb7d8', deep: '#0d4d66', tagline: 'flows, mends, draws deep' },
  stone: { name: 'Stone', glyph: '◆', colour: '#b8a86a', deep: '#5c4d22', tagline: 'patient walls of rock' },
  gale:  { name: 'Gale',  glyph: '✦', colour: '#9fe870', deep: '#2e5c1e', tagline: 'fast hands, cheap tricks' },
};

/* The element counter cycle: each suit hunts the next one round the
   harbour. Play a suit that counters the foe's last-played suit and
   the card lands +2 harder — Ember burns Gale, Gale erodes Stone,
   Stone dams Tide, Tide douses Ember. */
const ELEMENT_COUNTERS = { ember: 'gale', gale: 'stone', stone: 'tide', tide: 'ember' };
const COUNTER_BONUS = 2;

function elementCounterBonus(cardSuit, foeLastSuit) {
  return foeLastSuit && ELEMENT_COUNTERS[cardSuit] === foeLastSuit ? COUNTER_BONUS : 0;
}

function counterHunterOf(suit) {
  return Object.keys(ELEMENT_COUNTERS).find((s) => ELEMENT_COUNTERS[s] === suit);
}

/* kind: strike = damage, ward = shield, mend = heal, draw = draw cards,
   drain = damage + heal, surge = damage that grows with your shield. */
const CARD_TEMPLATES = [
  { id: 'ember-spark',   suit: 'ember', name: 'Spark Jab',    cost: 1, kind: 'strike', power: 3, copies: 3, text: 'Deal 3 damage.' },
  { id: 'ember-flare',   suit: 'ember', name: 'Flare Arc',    cost: 2, kind: 'strike', power: 6, copies: 2, text: 'Deal 6 damage.' },
  { id: 'ember-nova',    suit: 'ember', name: 'Lantern Nova', cost: 3, kind: 'strike', power: 10, copies: 1, text: 'Deal 10 damage.' },
  { id: 'ember-siphon',  suit: 'ember', name: 'Cinder Siphon', cost: 2, kind: 'drain', power: 4, copies: 1, text: 'Deal 4, heal 2.' },
  { id: 'tide-splash',   suit: 'tide',  name: 'Splash',       cost: 1, kind: 'strike', power: 2, copies: 3, text: 'Deal 2, draw 1.' , bonusDraw: 1 },
  { id: 'tide-mend',     suit: 'tide',  name: 'Moonlit Mend', cost: 2, kind: 'mend',   power: 6, copies: 2, text: 'Heal 6 life.' },
  { id: 'tide-deep',     suit: 'tide',  name: 'Deep Current', cost: 1, kind: 'draw',   power: 2, copies: 2, text: 'Draw 2 cards.' },
  { id: 'tide-wave',     suit: 'tide',  name: 'Breaker Wave', cost: 3, kind: 'strike', power: 8, copies: 1, text: 'Deal 8 damage.' },
  { id: 'stone-pebble',  suit: 'stone', name: 'Pebble Toss',  cost: 1, kind: 'strike', power: 2, copies: 2, text: 'Deal 2, gain 2 shield.', bonusShield: 2 },
  { id: 'stone-wall',    suit: 'stone', name: 'Harbour Wall', cost: 1, kind: 'ward',   power: 5, copies: 3, text: 'Gain 5 shield.' },
  { id: 'stone-bulwark', suit: 'stone', name: 'Bulwark',      cost: 2, kind: 'ward',   power: 9, copies: 1, text: 'Gain 9 shield.' },
  { id: 'stone-avalanche', suit: 'stone', name: 'Avalanche',  cost: 2, kind: 'surge',  power: 3, copies: 1, text: 'Deal 3 + half your shield.' },
  { id: 'gale-dart',     suit: 'gale',  name: 'Wind Dart',    cost: 1, kind: 'strike', power: 3, copies: 3, text: 'Deal 3 damage.' },
  { id: 'gale-gust',     suit: 'gale',  name: 'Second Gust',  cost: 1, kind: 'draw',   power: 1, copies: 2, text: 'Draw 1, gain 1 light.', bonusLight: 1 },
  { id: 'gale-cyclone',  suit: 'gale',  name: 'Cyclone',      cost: 2, kind: 'strike', power: 5, copies: 2, text: 'Deal 5 damage.' },
  { id: 'gale-tempest',  suit: 'gale',  name: 'Tempest',      cost: 3, kind: 'drain',  power: 6, copies: 1, text: 'Deal 6, heal 3.' },
];

let nextCardUid = 1;

function makeCardFromTemplate(template) {
  return {
    uid: nextCardUid++,
    id: template.id, suit: template.suit, name: template.name,
    cost: template.cost, kind: template.kind, power: template.power,
    text: template.text,
    bonusDraw: template.bonusDraw || 0,
    bonusShield: template.bonusShield || 0,
    bonusLight: template.bonusLight || 0,
  };
}

function buildShuffledDeck(random) {
  const deck = [];
  for (const template of CARD_TEMPLATES) {
    for (let i = 0; i < template.copies; i++) deck.push(makeCardFromTemplate(template));
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const swap = deck[i]; deck[i] = deck[j]; deck[j] = swap;
  }
  return deck;
}

function findTemplateById(id) {
  return CARD_TEMPLATES.find((t) => t.id === id);
}

function cardFaceValue(card) {
  /* One rough number for the AI and for sorting hints: what a card is
     worth if played right now, before resonance. */
  let value = card.power;
  if (card.kind === 'draw') value = card.power * 2.2;
  if (card.kind === 'drain') value = card.power * 1.5;
  if (card.kind === 'mend') value = card.power * 0.9;
  return value + card.bonusDraw * 2 + card.bonusShield * 0.7 + card.bonusLight * 1.6;
}
