# PlayGround

<!-- omgithub:readme:start -->
## 🚀 Build, play, and remix with OMGithub

**Created using [OMGithub.com](https://go.ondev.store/).**

[![OMGithub](https://img.shields.io/badge/OMGithub-Open%20project-orange?style=for-the-badge)](https://go.ondev.store/Racineri/PlayGround)
[![GitHub](https://img.shields.io/badge/GitHub-Source-181717?logo=github&style=for-the-badge)](https://github.com/Racineri/PlayGround)

- 🎮 [Open the project](https://go.ondev.store/Racineri/PlayGround).
- ✨ [Remix this project](https://go.ondev.store/Racineri/PlayGround?remix=1).
- 💻 [Explore the source](https://github.com/Racineri/PlayGround).
- 🛠️ [Check build runs](https://github.com/Racineri/PlayGround/actions).
- 🐛 [Report an issue](https://github.com/Racineri/PlayGround/issues).
- 👤 [Explore the creator's projects](https://go.ondev.store/Racineri).
- 🌍 [Create with OMGithub](https://go.ondev.store/).
<!-- omgithub:readme:end -->

---

# Isolation — Fever Rules 1v1

A self-contained 3D half-court basketball game built with Three.js. No build step, no external game assets, and no network calls at runtime.

## Run it

```bash
./start.sh
# then open http://localhost:3002/
```

Or serve the folder with any static server:

```bash
python3 -m http.server 3002
```

Optional URL flags: `?start=1` skips the intro, `?pos=ai` starts on defense, `?fever=1` fills the Fever meter, and `?debug=1` shows a small state readout.

## Controls

| Action | Input |
| --- | --- |
| Move | Left on-screen analog stick (mouse drag or touch) |
| Dribble / create space | Swipe the right gesture zone |
| Shoot | Press and drag down in the gesture zone, then flick up to release |
| Steal | Swipe the gesture zone while on defense |
| Contest | Press and hold the gesture zone while on defense |
| Fever | Activate when the Fever meter is full |
| Pace | SLOW / NORMAL / SUPER SLOW buttons (Slow is the default) |

The shot meter's green band is the perfect-release window. Clean releases, ankle-breaking combos, steals, and stops fill the Fever meter; Fever widens the release window and boosts movement and shooting.

## Rules

- 3:00 game clock and a 20-second shot clock.
- 2 points inside the arc, 3 points beyond it.
- After a defensive rebound or steal, the new offense must clear the ball beyond the arc before attacking.
- A made basket hands possession to the other side; a miss is rebounded probabilistically.
- Tied games go to overtime. The Fever meter rewards stops and clean creation.

## FeverBasketball attribution

The ruleset, terminology, and AI decision model are inspired by the open-source research environment [NeteaseFuxiRL/FeverBasketball](https://github.com/NeteaseFuxiRL/FeverBasketball) from Netease Fuxi AI Lab and Netease Leihuo Technology. That repository documents the observation/action spaces, scene model (attack, defense, freeball, ballclear, assist), 20-second attack clock, and 1v1/2v2/3v3 settings for the commercial game *Fever Basketball*.

The upstream repository contains research documentation and reference images only — no playable client, runtime code, or licensed game assets. This project therefore reimplements the rules and the spirit of its action model procedurally in Three.js; no upstream code or assets are bundled. All 3D geometry, textures, UI, audio, and AI behavior here are original to this project.

## Technical notes

- Three.js r152 is vendored locally in `three.min.js`.
- The court, hoop, arena, players, ball, and UI are generated procedurally.
- Audio is synthesized with the Web Audio API; no audio files are required.
- The game runs entirely in the browser and stores no data.
