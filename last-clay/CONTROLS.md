# Last Clay: how to play

Start a small local server in this folder and open the page in a browser:

    python3 -m http.server 8080
    http://localhost:8080/

| Key | What it does |
|---|---|
| **W A S D** (or arrows) | walk |
| **Mouse** | look around (click once to catch the mouse) |
| **Left click** | strike; three in a row, the third hits hardest |
| **Shift** | roll; nothing hurts you while you are rolled up |
| **Space** | jump; in cutscenes: hold to hurry them along |
| **E** | touch, turn, look; hold it to light furnaces and kilns |
| **Right click** | hold, let go: slam the ground (after the first kiln) |
| **Q** (or R) | throw an ember where you look (after the second kiln) |
| **F** (or middle click) | keep your eyes on one enemy, again to let go |
| **Esc** | pause, settings, back to the last fire, leave |

No mouse at hand: **J** strikes, **K** slams.

## Good to know

- The cups are your health, the flames below them the heat for slams and embers. Striking gives heat back, and it returns slowly by itself.
- The little spark that flies ahead of you shows the way.
- Blue fire bowls heal you and are where you begin again. Broken pots and enemies leave embers that heal a little.
- Deep water dissolves clay: you lose half a cup and stand on the last safe ground.
- Shields: hit them often, or break them at once with a slam or an ember. Glaze that is spat at you can be struck back. Jump over waves in the ground.
- Six thumb prints of the potter are hidden, two in each place. Each one makes you a cup tougher.
- The game remembers your progress by itself (in this browser). "Go on" in the menu takes you back to the last fire.

## For testing

In the browser console: `__game.state()` tells where things stand, `__game.jump(1)`, `(2)`, `(3)` or `('boss')` puts you at the start of a place.
`tools/play.mjs` runs test scripts in a hidden, muted browser; `tools/bots.sh` lets a bot play every place at once.
