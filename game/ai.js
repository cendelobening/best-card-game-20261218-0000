'use strict';
/* The Lantern Keeper: a readable, counterable opponent. Her hand is
   face-up on the table, and every choice follows rules a player can
   learn: finish a wounded foe, mend when hurt, wall up against a
   loaded hand, and chain one suit for resonance. */

function estimateIncomingThreat(playerHand, playerLight) {
  let threat = 0;
  for (const card of playerHand) {
    if (card.cost <= playerLight && (card.kind === 'strike' || card.kind === 'drain' || card.kind === 'surge')) {
      threat += card.power;
    }
  }
  return threat;
}

function scoreAiCard(card, state) {
  const foe = state.player;
  const self = state.keeper;
  let score = cardFaceValue(card) - card.cost * 0.4;

  /* Resonance: a second card of a suit already played this turn is
     worth +2 power, so the Keeper loves completing a pair. */
  if (state.keeperSuitsPlayed.includes(card.suit)) score += 2.4;
  else if (self.hand.some((c) => c !== card && c.suit === card.suit && c.cost + card.cost <= self.light)) score += 1.1;

  /* Element counter: a suit that hunts the Tidecaller's last-played
     suit lands +2, so she reaches for the counter when it is live. */
  if (elementCounterBonus(card.suit, state.playerLastSuit)) score += 2.2;

  if (card.kind === 'strike' || card.kind === 'drain' || card.kind === 'surge') {
    const throughShield = Math.max(0, card.power - foe.shield);
    if (throughShield >= foe.hp) score += 100;              // lethal: take it
    if (foe.hp <= 10) score += 3;                            // press a wounded foe
    if (foe.shield >= 6 && card.power <= foe.shield) score -= 2.5; // don't chip a wall
  }
  if (card.kind === 'mend' || card.kind === 'drain') {
    const missing = self.maxHp - self.hp;
    if (missing <= 2) score -= 6;                            // never mend a full lantern
    else if (self.hp <= 12) score += 4.5;                    // hurt: mend early
  }
  if (card.kind === 'ward') {
    const threat = estimateIncomingThreat(foe.hand, 4);
    if (threat >= 8) score += 3.5;                           // wall up vs a loaded hand
    if (self.shield >= 9) score -= 4;                        // already walled
    if (self.hp <= 10) score += 2;
  }
  if (card.kind === 'draw') {
    if (self.hand.length <= 2) score += 2.5;                // refuel an empty hand
    if (self.deck.length === 0) score -= 5;
  }
  return score;
}

function chooseKeeperPlay(state) {
  /* Returns the index of the card to play next, or -1 to end the turn.
     She keeps playing while a card is worth its light. */
  let bestIndex = -1;
  let bestScore = 0.6;
  state.keeper.hand.forEach((card, index) => {
    if (card.cost > state.keeper.light) return;
    const score = scoreAiCard(card, state);
    if (score > bestScore) { bestScore = score; bestIndex = index; }
  });
  return bestIndex;
}

function keeperTauntFor(card) {
  const lines = {
    strike: 'The Keeper strikes!',
    ward: 'The Keeper raises a wall.',
    mend: 'The Keeper mends her lantern.',
    draw: 'The Keeper draws from the deep.',
    drain: 'The Keeper siphons your light.',
    surge: 'The Keeper lets the wall fall on you!',
  };
  return lines[card.kind] || 'The Keeper plays.';
}
