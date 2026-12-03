# Senja Circuit — best-racing-game-20261202-2000

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/pergingopi/best-racing-game-20261202-2000-bot/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/pergingopi/best-racing-game-20261202-2000-bot/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

**Senja Circuit** is a complete, original top-down 2D circuit racer that runs
entirely offline in a desktop browser. You drive the orange #7 car around a
hand-built dusk circuit — a long start straight, a tight left hairpin, a fast
top sweeper and a kinked run down the right side — against RAKA, an AI rival
in the teal #21 car who brakes for corners, chases the racing line and
rubber-bands just enough to keep the race close. Three laps, a 3-2-1-GO
countdown, live lap counter, race timer, best lap, speed readout, position
badge (P1/P2), a live gap readout and a minimap. Run off the asphalt onto the
grass and the car slows and slides; hold Space to handbrake-drift through the
hairpin, with tyre smoke and a skid hiss. All art is drawn procedurally on
canvas and all sounds are synthesized live with WebAudio; no libraries, no
network requests.

## Cara main

- **↑ / W** — gas, **↓ / S** — rem/mundur, **← → / A D** — belok
- **Spasi** — handbrake (drift), **R** — restart instan, **P** — jeda, **M** — bisu
- Mouse: klik tombol **MULAI BALAPAN** / **BALAPAN LAGI** di layar
- Menang = selesaikan 3 lap sebelum RAKA. Waktu terbaikmu tersimpan di browser.

## Cara jalanin

```sh
node serve.ts        # lalu buka http://localhost:8080
```

Build dossier (yang diserahkan ke make.fun):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshot deterministik (untuk `shots.json`): buka
`http://localhost:8080/?shot=start&seed=7` (juga `race`, `corner`, `finish`).
