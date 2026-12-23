# Trix Slots 2

A 3D casino slot machine in the browser. Five reels, nine paylines, wilds, scatters, and free spins, rendered with Three.js and WebGPU.

**Play:** [pfaustino.github.io/trixslots2](https://pfaustino.github.io/trixslots2/)

```bash
npm install
npm run dev
```

Open the local page, set a bet, and spin.

## Play

| Input | Action |
| --- | --- |
| Space or SPIN | Spin the reels |
| − / + | Change the bet |
| MAX BET | Jump to the highest bet |
| AUTO | Keep spinning until you stop it |
| P or PAYTABLE | Open the paytable |
| M | Mute |
| Drag | Look around the casino floor |

Wins pay left to right on a payline. Three or more matching faces count, and Trix Wild substitutes for every symbol except Scatter. Three or more Trix Scatters anywhere on the glass award free spins. After a win, the **WHY YOU WON** panel names the line, the path across the reels, and the faces that paid.

## Build

```bash
npm run build
npm run preview
```
