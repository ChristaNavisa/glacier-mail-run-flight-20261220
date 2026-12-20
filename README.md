# Glacier Mail Run — 16 Rings, 4 Valleys, 3 Weather Bands, 3 Cargo Drops, Radar, Ice Runway Landing

[![make.fun](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/ChristaNavisa/glacier-mail-run-flight-20261220/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/ChristaNavisa/glacier-mail-run-flight-20261220/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200)

A bright alpine-noon flight game. You are the mail pilot of a ski-equipped
high-wing plane crossing four glacier valleys at midday: Pineglass Valley,
Aurora Fjord Bend, Sunspill Glacier and the Lantern Icefield.

## The run

- **16 glowing orange rings** — fly through each one; dead-centre passes earn
  a centre bonus, misses cost hull.
- **4 named valleys** with their own light, river bends, pine forests and
  red-roof cabins.
- **3 weather bands** — clear alpine air, a crosswind shelf, then a snow
  squall with gusts that push the plane and drift falling cargo.
- **3 cargo drops** — press Space over the red-and-white targets (Pineglass
  clinic, Fjord lighthouse, Lantern observatory); crates fall under parachute
  with wind drift, closer to the bullseye scores more.
- **Full instruments** — big ALT / SPD / HDG readouts, compass tape, sweeping
  radar with rings, cargo targets and the runway, throttle / fuel / hull bars.
- **Ice runway landing** — after ring 16, line up on Ice Runway 36 and touch
  down gently, centred and slow for the big landing bonus; leftover fuel and
  hull add to the score.

## Controls

- Arrow keys or WASD: bank and pitch (mouse also steers)
- Shift / Ctrl: throttle up / down
- Space: drop cargo
- P: pause · M: sound on/off · Enter: take off / fly again

## Run it

Static files, no build step, no network:

```sh
node serve.ts          # then open http://localhost:8080
```

Hand-in program (writes the dossier the judge reads):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Entered in [Make the best flight game on make.fun](https://make.fun/c/best-flight-game-20261219-1200).
