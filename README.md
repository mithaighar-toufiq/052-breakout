# #052 Breakout — Intermediate

A complete Breakout arcade game on a single canvas: levels, lives, score, power-ups, keyboard + mouse + touch controls.

## Features
- Paddle control by mouse, touch-drag, or Left/Right arrow keys; Space / tap launches the ball; P or the button pauses
- Real ball physics: wall and brick reflection based on the smaller overlap axis, and paddle bounce angle controlled by where the ball lands on the paddle (edge hits angle sharply, centre hits go straight up), with a slight speed-up per paddle hit
- Progressive levels: more rows, gap patterns from level 3, 2-HP bricks from level 2 and 3-HP top row from level 4, faster ball each level, level-clear bonus and +1 life (max 5)
- 3 lives, game-over screen, persistent high score in `localStorage`
- Power-ups drop from destroyed bricks: **W** wide paddle (12s), **M** multi-ball (up to 4), **+** extra life, **S** slow ball (8s) — caught with the paddle for bonus points
- Difficulty selector (Easy / Normal / Hard) and optional WebAudio beep sound effects; both persist
- HUD for score, lives, level, bricks remaining, high score; responsive canvas that scales to phone screens

## How to run
Open `index.html` in any modern browser. Works from `file://`, no internet needed.

## Tech
Single self-contained HTML file: inline CSS, vanilla JavaScript, Canvas 2D with `requestAnimationFrame` and delta-time stepping, `localStorage`. No libraries, no external assets.

## Honest limits
- Sound is simple oscillator beeps (no audio files); some browsers only allow audio after the first user interaction, which the Start button provides.
- High score and settings are per-browser (`localStorage`) — no accounts or leaderboards.
- Very fast balls on high levels can occasionally tunnel through a brick corner between frames; delta-time is capped to keep this rare.

Built by MITHAIGHAR TOUFIQ
