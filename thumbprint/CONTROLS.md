# Thumbprint: how to play

**Start:** in this folder run `python3 -m http.server 8000` and open `http://127.0.0.1:8000/index.html` in Chrome, Edge, Safari or Firefox. (Opening the file by double click does not work, browsers block modules that way.)

| Key | What it does |
|---|---|
| W A S D (or arrows) | Walk |
| Mouse | Look around (click once so the game may hold the mouse) |
| Left click (or J) | Strike. Three in a row, the third is the strongest |
| Shift (or C) | Roll. While he rolls nothing hurts him; rolling at the last moment gives an ember |
| Space | Jump |
| E | Light a lamp or a kiln, mend a plate |
| R | Mend yourself, 3 embers for 1 life |
| Q, Tab or middle mouse | Keep your eyes on one enemy |
| Right click (or K) | Ember slam, 2 embers. From the first kiln on |
| F | Throw an ember, 1 ember. From the second kiln on; also lights lamps out of reach |
| Esc or P | Pause (also in scenes): volume, mouse speed, shaking, back to the last lamp |
| Hold Space | Skip a scene |

**Good to know**
- He is clay. Deep water costs one life and puts him back on land.
- Embers (the small drops under your life) come from striking enemies and breaking jars.
- A lit lamp heals him, keeps your place and dries the wet clay that blocks the way.
- Lighting a kiln fires *him* too: one more life and a new power each time.
- Six painted plates tell what happened. Six seams of gold are hidden; every second one gives one more life.
- An ember floats ahead now and then. It knows the way.
- The game keeps your place by itself after every lamp, fight and find. Close it and choose Continue.

**For testing** (browser console): `__game.state()` and `await __game.jump(1)`, `2`, `3` or `'boss'`. A jump changes the saved game like normal play does.
