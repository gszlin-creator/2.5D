# Lantern Road (working title)

A semi-idle RPG in an HD-2.5D pixel style. A goblin with a borrowed lantern walks an endless road and fights on its own. You never steer it: you decide the order and the rules of its skill rotation, and in a fight you can tap a ready skill to bring it forward.

```bash
npm install
npm run dev     # play at localhost:5173
npm test        # rules, balance and replay tests
npm run build   # one self-contained dist/index.html
```

`tools/sprites.html` (with `npm run dev` running) shows a model from five sides and in its poses: `?m=goblin,toad,crow&z=3`.

## How a fight works

- The goblin swings on its own. Swings and blocks fill the lantern; when full, **Lampburst** fires.
- Up to four skills sit in the rotation, read from the top. Each has a cooldown and a rule: as soon as ready, when the foe casts, while it burns, while it staggers, or below half health.
- Foes announce big moves on a cast bar. **Red** is one huge blow: block it with Pot lid. **Violet** is a drain: break it with Pocket sand. A counter staggers the foe, and one you tap yourself staggers it for longer.
- Bosses wait until challenged. Each asks for a different answer, so the rotation that beat the last one should not beat the next. `test/sim.test.ts` holds the game to that.
- Time away is played out by the same rules, up to eight hours, and never starts a boss fight.

## Layout

| Path | Holds |
| --- | --- |
| `src/sim` | The whole game: plain JSON state, `step(state)`, and the player's commands. No browser code. |
| `src/render` | three.js world, 3D puppets drawn as pixel sprites (`rig`, `goblin`, `beasts`), moving camera, depth of field, bloom, day and night. Reads events, never changes the state. |
| `src/ui` | Phone-first interface in plain DOM. |

`State.party` is a list with one fighter in it, so companions can join later as more of the same. Foe targeting still assumes the first member.

## Decisions

- **three.js, not Godot.** The reference game uses Godot, but Godot's web export only has the Compatibility renderer, which has no depth of field, and this look depends on it. One WebGL build serves the browser and an iOS web view.
- **The rules can run on a server.** Seeded randomness, fixed 0.1 s steps and JSON state mean a backend can replay a player's commands and check the result. Saves are local for now, so the clock and the save can be tampered with.
- **All art is original and generated in code.** The references set a direction (light, density, miniature focus; cooldown skills, cast bars, counters). No assets, characters or names come from them.

Font: Jersey 15, SIL Open Font License.
