# Lowfire: how to play

## Start
In this folder:

    python3 -m http.server 8000

Then open http://localhost:8000 in Chrome. Click once in the picture so the game can catch the mouse.

## Controls

| Key | What it does |
|---|---|
| W A S D | walk |
| Mouse (or left and right arrow) | look around |
| Mouse wheel | camera nearer or further |
| Left click (or J) | strike; three in a row, the third is heavy |
| Space | jump; strike in the air to slam down |
| Shift | roll; blows pass through you while you roll |
| Right click (or F, K) | throw an ember, after the first kiln; costs some heat |
| Q | white heat, after the third kiln, when the heat bar is full |
| E | use: kilns, valves, the boat |
| Tab (or C, middle click) | keep your eyes on a foe, press again to let go |
| Esc (or P) | pause |
| Hold Space | skip a scene |
| E after falling | try again |

## Good to know
- The little cups are your life. The bar under them is heat; you gain it by striking and by breaking pots.
- Standing lamps with a bowl keep your fire: they heal you, save, and are where you come back.
- Foes glow or lean back before they strike. Roll then, and hit while they rest.
- Deep water costs one cup.
- Each kiln makes you stronger: the ember, then a glaze shell that takes one blow, then white heat.
- Nine pieces of gold are hidden along the way. Every three give one more cup.
- The Moulds are hard outside and soft inside: wait until they open, or crack them with the third strike, a slam or an ember.
- The Elder's fists stay down after a blow. That is the moment.

## Saving
The game saves by itself at every lamp, after fights and at every kiln. Close it whenever you like and choose **Continue**.
It is kept in this browser, for this address. Use the same port next time or it will not find it.

## For testing
In the browser console:

    __game.state()        // scene, place, hp, maxHp, x, y, z, kilnsLit, enemiesAlive, bossHp, won, ...
    __game.jump(1)        // start of place 1, 2, 3 or 'boss'

`scene` is `menu`, `play`, `cutscene`, `pause`, `dead` or `end`. `jump` replaces the saved road.
`node tools/play.mjs tests/real.mjs` checks the keys (add `PART=b` for dying and saving, `PART=c` for the jumps).
