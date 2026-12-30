# Golem games

Three browser games made from the same request on 30 December 2026, each by Claude in a different way. A small clay golem walks through a flooded pottery town at night to relight its three kilns. Everything in them is made in code; the only library is [three.js](https://threejs.org) (included, MIT licence).

| Folder | Made by | Time |
|---|---|---|
| `last-clay` | One Claude, then three strict test-and-fix rounds. **The favourite.** | 101 min |
| `thumbprint` | A team of agents with separate testers | 209 min |
| `lowfire` | One Claude, one request | 86 min |

## Play

Mac:

    cd last-clay
    python3 -m http.server 8101

Windows: the same with `python` instead of `python3`.

Then open http://127.0.0.1:8101 in Chrome and click once in the picture. Use another port for each game (8102, 8103) and keep it: the saved game belongs to the port. The keys are in each folder's `CONTROLS.md`.
