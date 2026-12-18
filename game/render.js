'use strict';
/* Rendering: turns game state into the table you see — duelist bars
   with life and shield, both hands face-up, piles, and floaters. */

function kindLabel(card) {
  return { strike: '⚔ Damage', ward: '⛨ Shield', mend: '✚ Heal', draw: '🃏 Draw', drain: '⚔ Drain', surge: '⚔ Surge' }[card.kind];
}

function cardElement(card, options) {
  const suit = SUITS[card.suit];
  const el = document.createElement('div');
  el.className = 'card suit-' + card.suit;
  el.dataset.uid = card.uid;
  el.style.borderColor = suit.deep;
  el.innerHTML =
    '<div class="cost-orb" title="Light cost">' + card.cost + '</div>' +
    '<div class="suit-banner" style="background:linear-gradient(90deg,' + suit.deep + ',' + suit.colour + ')">' +
      suit.glyph + ' ' + suit.name + ' ' + suit.glyph + '</div>' +
    '<div class="power" style="color:' + suit.deep + '">' + suit.glyph + card.power + '</div>' +
    '<div class="kind-label">' + kindLabel(card) + '</div>' +
    '<div class="card-name">' + card.name + '</div>' +
    '<div class="card-text">' + card.text + '</div>' +
    (options && options.keyHint ? '<div class="key-hint">' + options.keyHint + '</div>' : '');
  return el;
}

function lightPips(light, maxLight) {
  let pips = '';
  for (let i = 0; i < maxLight; i++) pips += i < light ? '◆' : '◇';
  return pips;
}

function renderDuelistBar(element, duelist, options) {
  const pct = Math.max(0, Math.round((duelist.hp / duelist.maxHp) * 100));
  element.innerHTML =
    '<div class="duelist-name"><span class="face">' + options.face + '</span> ' + options.label + '</div>' +
    '<div class="hp-wrap"><div class="hp-track"><div class="hp-fill ' + options.fillClass + '" style="width:' + pct + '%"></div></div>' +
    '<div class="hp-text">❤ ' + duelist.hp + ' / ' + duelist.maxHp + '</div></div>' +
    '<div class="shield-badge">⛨ Shield ' + duelist.shield + '</div>' +
    '<div class="light-pips" title="Lantern light">' + lightPips(duelist.light, duelist.maxLight) + '</div>' +
    '<div class="score-text">★ ' + options.score + '</div>';
}

function renderHandRow(element, duelist, options) {
  element.innerHTML = '';
  duelist.hand.forEach((card, index) => {
    const el = cardElement(card, { keyHint: options.keyHints ? String(index + 1) : null });
    if (options.selectedIndex === index) el.classList.add('selected');
    if (options.dimUnaffordable && card.cost > duelist.light) el.classList.add('unaffordable');
    if (options.highlightUid === card.uid) el.classList.add('just-played');
    if (options.dealtUids && options.dealtUids.includes(card.uid)) {
      el.classList.add('dealt');
      el.style.animationDelay = (index * 0.07) + 's';
    }
    if (options.onCardClick) el.addEventListener('click', () => options.onCardClick(index));
    element.appendChild(el);
  });
  if (duelist.hand.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'card';
    empty.style.opacity = '.45';
    empty.innerHTML = '<div class="card-name" style="margin-top:60px">No cards</div>';
    element.appendChild(empty);
  }
}

function renderPiles(state) {
  document.getElementById('deck-pile').innerHTML =
    '<div class="pile-count">' + state.player.deck.length + '</div><div class="pile-label">Your deck</div>' +
    '<div class="pile-label">▲ ● ◆ ✦</div>';
  const top = state.discard[state.discard.length - 1];
  document.getElementById('discard-pile').innerHTML =
    '<div class="pile-count">' + state.discard.length + '</div><div class="pile-label">Discard</div>' +
    '<div class="pile-label">' + (top ? SUITS[top.suit].glyph + ' ' + top.name : '—') + '</div>';
}

function spawnFloater(text, colour, anchor) {
  const layer = document.getElementById('floaters');
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  el.style.color = colour;
  const rect = anchor ? anchor.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0 };
  el.style.left = (rect.left + rect.width / 2 - 40 + (Math.random() * 60 - 30)) + 'px';
  el.style.top = (rect.top + 6) + 'px';
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1600);
}

function scatterLanternDots() {
  const sky = document.getElementById('sky');
  for (let i = 0; i < 42; i++) {
    const dot = document.createElement('div');
    dot.className = 'lantern-dot';
    const size = 14 + Math.random() * 46;
    dot.style.width = size + 'px';
    dot.style.height = size + 'px';
    dot.style.left = (Math.random() * 100) + '%';
    dot.style.top = (Math.random() * 92) + '%';
    dot.style.animationDelay = (Math.random() * 6) + 's';
    sky.appendChild(dot);
  }
}
