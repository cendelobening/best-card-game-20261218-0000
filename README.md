# Tide & Ember — Lantern Duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/cendelobening/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/cendelobening/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A complete, original card duel in the browser. You are the Tidecaller,
duelling the Lantern Keeper across a night-harbour table. Both duelists
have 30 life, a 30-card deck, and 4 lantern-light to spend each turn.
Her hand is face-up on the table — read it, counter it, and chain two
cards of one elemental suit in a turn for +2 resonance.

Four suits, told apart by colour and shape: ▲ Ember burns, ● Tide
mends and draws, ◆ Stone walls up, ✦ Gale darts cheap and fast. Cards
strike, shield, heal, draw, drain, and surge off your own shield; walls
crumble by half each round, so timing a Bulwark against her Lantern
Nova is the heart of the game.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any
static server). No network, no build step, no dependencies.

- Click a card to select it; click again (or press Enter) to play it.
- Keys 1–5 select, Space / E ends the turn, R restarts, M mutes.
- Sound is synthesized with WebAudio and starts only after your first
  click or keypress.

## Layout

- `game/cards.js` — the four suits and the card catalogue / deck recipe
- `game/ai.js` — the Lantern Keeper's readable decision rules
- `game/render.js` — duelist bars, hands, piles, damage floaters
- `game/audio.js` — synthesized chimes, no audio files
- `game/main.js` — turn flow, card resolution, resonance, screens, input
- `game/style.css` — the night-harbour table and card faces
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`

Hand-in check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
