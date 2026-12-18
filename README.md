# LANTERN TIDE — A Harbor Card Duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Robert-Kung/makefun-card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Robert-Kung/makefun-card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original offline desktop browser card game built for [make.fun](https://make.fun) (`best-card-game-20261218-0000`).

## Features
- **4 Harbor Rivals** with distinct decks, reactive portraits, and readable tells (Captain Maren, Tidekeeper Oru, Madame Vesper, Arch-Clocksmith Bram).
- **40 Unique Cards across 4 Suits** distinguished by both color and custom geometric emblems (Ember Flame, Tide Wave Crest, Gale Twin Feather, Gilt Sun Coin).
- **3-Pier Causal Clash**: Read two face-up telegraphed plays plus one wax-sealed bluff card, counter with the Elemental Wheel (`Ember > Gale > Tide > Ember`, `+2`), amplify adjacent piers with Gilt Catalyst (`+2` & refund 1 Lantern), chain Same-Suit Surges, and sweep all 3 piers for Harbor Blitz (`+4`).
- **Full Keyboard & Mouse Controls**: `1–5` select hand card, `Q/W/E` deploy to West/Center/East pier, `Space` resolve clash, `R` tactical redraw, `H` rules, `M` audio mute.

## Run Locally
```bash
node serve.ts
# Open http://localhost:8080 in desktop Chrome
```

## Build Submission Dossier
```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
