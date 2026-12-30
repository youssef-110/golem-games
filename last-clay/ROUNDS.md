# Playing it as a strict stranger

## Round 1: what was wrong, what changed
- Glaze jellies were pushed out of the quay while rising and hung over the water, out of reach. They now stay above ground a player can stand on.
- The giant looked like meat. Rebuilt from coils of clay, with his straw hat, and taller. His arms no longer hide the player: whatever stands between the camera and the golem dissolves.
- Broken pieces flew about black: they now have the colour of the pot they came from.
- Camera in a corner lost the golem: it now lifts over him. Lamp posts and enemies close to the camera dissolve.
- Dragon Hill had a gorge without a way out: falling there now puts you back on the path. It also looked empty: porcelain graveyard and ember bowls added.
- Holding Space through a cutscene flattened the golem. Fixed.
- The second and third firing looked the same. The last one is now dark stoneware mended with gold.
- Hints covered the name of the boss.

## Round 2
- The floating pans were a trap: bigger, slower, a fall costs half a cup, fire bowls on both sides.
- The boss was too hard without thumb prints: heavy blows on his hands and his fall now free healing embers.
- Shield bearers were thin and held their blade in the air: rebuilt with a shard axe that sits in the hand.
- The end of the pier in the town was blocked by a shelf.
- All six thumb prints walked to by a bot (`tools/marks.mjs`): all can be reached.
- The boss music drowned the blows: quieter music, louder blows.

## Round 3 (at real speed, from "New game", also in a 1920x1080 window)
- The game froze for up to 1.2 seconds when a kind of enemy appeared for the first time. All enemies are now built behind the loading screen; the game's own work stayed under 10 ms per frame in the last check of all four parts.
- When the giant leaned past the camera he fell apart into shreds. He is now solid: the camera stays in front of him, and a round window opens where he covers the golem.
- Thin dark stripes ran over the picture whenever the game lowered its sharpness. Fixed in the contact shadows.
- After a hit the golem blinked away completely and only his flame was left. He now glows softly while nothing can hurt him.
- The white star of a blow was a paper cut-out covering the fight: smaller and softer.
- After one slow moment the picture could sharpen again only once. It now recovers each time.
