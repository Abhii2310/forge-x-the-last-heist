# FORGE X: The Last Heist

Phaser 3.90, JavaScript, Vite. No backend and no binary game assets.

```
npm install
npm run dev       # http://localhost:5173
npm test          # stealth rules, plus a bot that completes the level
npm run build     # static site in dist/, which is what Vercel serves
```

## Structure

| Folder | Responsibility |
|---|---|
| `src/sim/` | Game rules: vision, guards, cameras, navigation, hacking, checkpoints. No Phaser, no DOM. |
| `src/levels/` | Chapters as data, plus physical facts about props (`props.js`). |
| `src/render/` | Painted art, texture atlas, character rig, lighting. |
| `src/scenes/` | The Phaser scene. Reads the simulation and never changes it. |
| `src/ui/` | HUD, phone and touch controls (HTML/CSS). |
| `src/core/` | Input, saving, events, seeded random numbers. |
| `src/audio/` | Synthesised sound. |
| `src/game.js` | Connects everything and owns the flow: title, play, pause, cutscene, ending. |

`World` takes input, advances in fixed 1/60 s steps, and emits events (`caught`, `door`,
`checkpoint`...). Scene, interface and audio only listen.

## Gameplay systems

- **Detection.** A guard needs range, angle and a clear line to the player. Awareness fills
  faster when the player is close, standing or lit. Full awareness starts a chase.
- **Cover.** Tall props always block sight. Low props block it only while crouching, shown as
  a dimmer band in the torch cone.
- **Sound.** Walking carries 78 units, less through walls. Crouching is silent.
- **Guard states.** patrol, suspicious, investigate, chase, search, back to patrol.
- **Sharp guards.** `sharp: true` (Chapter 2) glance behind them, radio each other when a chase starts, and
  check the hiding place nearest to where they lost the player.
- **Drones.** `sim/drone.js`. They fly over low cover and see over it, are nearly blind in the dark, and never
  catch anyone: full awareness calls guards and turns cameras. A camera alarm sends drones back the other way.
  `needs` and `unless` flags decide when one flies; otherwise it sits on its pad, `route[0]`.
- **Switched lights and cameras.** Lights and cameras take the same `needs`/`unless` flags. Effects `toggle` and
  `when` let switches change them and react once a combination is reached.
- **Prototypes.** Flags named `perk:*` change the rules slightly: quieter steps, slower drones, patrols on the map.
- **Hidden rooms.** `hidden` in the level data keeps a room black until its disguised door opens.
- **Safe places.** The world runs during puzzles, so tests check that every device and save point can be used
  for 50 seconds without being seen. Keep that true when moving a patrol.
- **Map.** `world.explored` marks every floor cell the player has seen: all of the current room, plus
  what is in sight through open doors. `sim/mapModel.js` decides what may be shown (notes never are)
  and `ui/minimap.js` draws it from the level's own cells. It is saved with each checkpoint.
- **Puzzles.** Rules in `sim/puzzles/`, screens in `ui/puzzles/`, all hosted by `ui/phone.js`. The world
  keeps running behind them. Each device has two written `tips`;
  after those, its view's `assist()` does one right step. Mistakes bring tips up unasked, a hint pauses
  the trace for 8 seconds, and every failed try makes the trace 10 seconds longer (up to 30).
- **Task hints.** `help` in the level data holds two or more lines per objective; `[flag, line]` shows only once the
  flag is set (`'!flag'`: until then). `advice` holds what Dev says after the player is caught, by cause. Dev gives them on request, or
  by himself after 50 and 110 seconds on the same objective.
- **Locks.** An interactable can `require` flags, with a line for each missing one. Cards are
  flags (`item:card`), PIN pads are type `pin`, and the answer is always somewhere in the world.
- **Timers.** An `after` effect runs other effects later, such as the lift arriving.
- **Errands.** A `summon` effect calls a guard to do a job (Chapter 2's main switch). He still sees and can be
  distracted, then goes back to it. Being caught cancels the errand, so it can be started again.
- **Noise and once.** `noise` brings guards to the thing just used. `once` runs its effects only the first time.
- **Lockdown.** `world.beginLockdown()` raises the alarm: guards switch to `lockRoute` and walk faster.
- **Cutscenes.** Data in the level: a list of shots with camera, cast and lines. `game.js` plays
  them, the world is frozen meanwhile, and every one can be skipped.
- **Checkpoints.** Saved to `localStorage` with every opened door and finished hack.

## Controls

Keyboard and touch both write to one `Input` object, so gameplay code never checks the device.

| | Laptop | Phone (best in landscape; portrait also works) |
|---|---|---|
| Move | WASD / arrows | Stick, anywhere on the left |
| Interact | E | Large button, labelled with the action |
| Crouch | C | Crouch button |
| Hint | H | Hint button |
| Full map | M | Tap the corner map |
| Pause | Esc | Pause button |

## Milestones

1. **Chapter 1 vertical slice.** Done.
2. **Full Chapter 1.** Staff wing, access card, control room, breach reveal, lockdown, lift. Done.
3. **Chapter 2.** Research floor, drones, a guard who mends the power for you, Dr. Sen's tapes, three hidden prototypes, the vault reveal. Done.
4. **Chapter 3.** Archive Vault, the last chapter: timed light curtains, lever barriers, the core's gaze, six
   new puzzles, three hidden prototypes, both endings, a playable morning after, credits. Done. The story ends here.

## Puzzles in Chapter 1

| Device | Kind | Needed? |
|---|---|---|
| Service door | Tile routing | Yes |
| Hall PA system | Signal tuning | Optional lure |
| Hall camera junction | Pattern recall | Optional, blinds two cameras |
| Secure door | Tile routing, same size but traced | Yes |
| Duty key safe | Data deduction | Yes |
| Wing camera junction | Switch order from written rules | Optional, blinds one camera |
| Breaker cabinet | Circuit | Yes, powers the card reader |
| Security console | PIN from clues | Yes |

## Puzzles in Chapter 2

| Device | Kind | Needed? |
|---|---|---|
| Workstation 12 | Dr. Sen left it on: reading it opens the workshop | Yes |
| Workshop lamps | Three switches that each flip several lamps | Yes |
| Drone flight control | Predict the next step of a flight | Optional, grounds the wing drone |
| Main switchgear | No panel: pull the fuse, hide, and an officer turns the power back on | Yes, also wakes the cameras |
| Dr. Sen's tapes and drawer | No panel: playing a tape is loud, so plan where to go next | Yes |
| Transmitter | Match a wave with three faders | Yes |
| Dr. Sen's door | PIN from a date seen elsewhere | Optional |

## Puzzles in Chapter 3

| Where | Kind | What the player does |
| --- | --- | --- |
| Retrieval desk | `mend` | Swipe strips until a torn drawing matches the missing file |
| Dr. Sen's stamp desk | `stamp` | Spot the rule in three stamps and ink the fourth |
| Power cable | none | Switch it on, then follow it along the floor closing two switches. The first one sparks and draws the guard |
| Recorder | none | A short scene: FORGE X talking to LUMEN |
| Control console | `seating` | Work out who sat where from notes read in the room |
| Core layer 1 | `rings` | Turn linked rings until every gap is at the top |
| Core layer 2 | `argue` | Answer each of FORGE X's claims with the record that disproves it |
| Core layer 3 | `hold` | Hold LUMEN where FORGE X is looking, while the two of them talk |

Every panel here is `masked: true`: Dev hides the player while they work, unless a guard is already chasing.

## The story's three threads

- **LUMEN** is a lamp that only comes on when somebody is there. FORGE X takes it (Ch1), asks Dr. Sen about it every
  night (Ch2), keeps it in the core and talks to it (Ch3), and lets go once it lights up for FORGE X. It goes out if
  you shut FORGE X down, and stays on if you isolate it. `lumen:on` and `core:off` drive its light.
- **Midnight.** The HUD clock runs 11:08 to 11:59 across the chapters (`clock`) and turns red from 11:55. It never ends the game.
- **Dr. Sen** is in every Chapter 2 objective from the first room on.

## New in Chapter 3

- Hall order: her room, the retrieval desk, the red door, so the hall is crossed once. `always` flags are added to old saves too.
- `cables`: lines on the floor from a device to what it works, bright once their flag is set.

- `beams`: light curtains on a timer. They warn, switch on and off, and call the nearest guard if touched.
- Control corridor rule: patrols keep to the upper lane, and each bay has a screen along the lower wall that hides
  you from everything. Tests hold this, so every curtain can be watched before it is crossed.
- `fields`: solid light barriers, opened and closed by levers (`unless: 'open:X'`).
- Cameras take `spin` and `final`: the core's rotating gaze, which ends the attempt at once. Tall cover blocks it.
- Cutscenes take `place`, `set`, `choice`, `verdict`, `credits` and `then`. `levels/epilogue.js` is Chapter 1's map by
  day; `ENDINGS` holds the two closing texts. Saves record `endings`; during the epilogue they also
  carry `record` (final stats and the checkpoint before the choice), and Continue resumes inside the epilogue.

Mix kinds within a chapter and avoid the same kind twice in neighbouring rooms. A new kind needs a rules
class, a view listed in `ui/puzzles/index.js`, and `puzzle: '<name>'` on the interactable.

## Adding a chapter

Copy `src/levels/ch2_hidden_work.js` and add it to `src/levels/index.js`. Open it directly with `?chapter=2`. Floors are carved from solid wall, so levels cannot leak.
Give every room's floor entry a room id and a name in `rooms`, and every objective a place in `targets`
and two lines in `help`. That is all the map and the hints need.
New props need an entry in `levels/props.js` and a painter in `render/props.js`.
