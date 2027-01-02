# Underdeep

A semi-idle RPG in an HD-2.5D pixel style. The Merchant, a small squat goblin from Underdeep with a sack bigger than himself, works his way down through the rooms beneath the world and fights on his own. You never steer him: you decide the order and the rules of his skill rotation, and in a fight you can tap a ready skill to bring it forward.

```bash
npm install
npm run dev     # play at localhost:5173
npm test        # rules, balance and replay tests
npm run build   # one self-contained dist/index.html
```

`tools/sprites.html` (with `npm run dev` running) shows a model from five sides and in its poses: `?m=merchant,spindle,crow&z=3`.

## How a fight works

- The Merchant swings on his own. What he carries gives a second row of up to four small buttons under his learnt skills, each with a long rest (45 to 90 seconds). He uses them himself, keeps one for bosses if told to, and a tap asks for one now.
- He can turn into something bigger. A medal fills in a fight and a tap (or a setting) lets it out. While it lasts he has only the form's own moves (`MOVES` in `src/sim/cards.ts`); his skills and gear are put away.
- He carries up to four skills, each resting on its own clock. There is no queue and no order to set (`FIRST` settles ties). Each has a rule: as soon as ready, when the foe casts, while it burns, staggers or is trapped, or below half health.
- Foes announce big moves on a cast bar. **Red** is one huge blow: block it with Pot Lid. **Violet** is a drain: break it with Pocket Sand. A counter staggers the foe, and one you tap yourself staggers it for longer.
- Bosses wait until challenged. Each asks for a different answer, so the four skills that beat the last one should not beat the next. `test/sim.test.ts` holds the game to that.
- Time away is played out by the same rules, up to eight hours, and never starts a boss fight.

Two bosses have a trick of their own, in their entry in `FOES`, and `trick` says it under the name for as long as the fight lasts. The Takings is covered in coins (`hoard`) that turn most of every blow until it staggers, so block, then spend everything at once; the Ferry Anchor goes through. The Old Growth grows back (`regrow`) every second it is not on fire, so keep a burn going and mind that Patched Bellows ends it.

## The skills

The Merchant fights like a goblin: he brawls (Headbutt, Tantrum, and swings that take turns between cleaver, fist, boot and whatever is in the sack), tinkers (Patched Bellows, Quick Stitches, Pot Lid) and throws things (Lit Bottle, Jaw Trap, Pocket Sand). Test for a new one: if a knight would do it the same way, it is not goblin yet. Skill ids in the code are older than the names and stay, so saves keep working.

## Skills learnt from foes

There is one list of skills and no second system beside it. Some come with levels, some are cards in the filing cabinet, and a few are taught by something he does (`deed`). The rest are learnt by beating a foe often enough (`from` and `wins` in `SKILLS`, `src/sim/data.ts`): a boss teaches at the first win, the others after 8 to 120 wins, or 300 for Salvage. The test for a new one: it must open a combination that was not there before. A bigger version of an existing skill does not get in.

| Skill | From | What it does to the others |
| --- | --- | --- |
| Hot Coals | Candle End | Doubles a burn already going, so it belongs between Lit Bottle and Patched Bellows |
| Sharpen | The Sexton | Doubles whichever damaging skill comes next |
| Bite | Blocked Drain | Heals for half its damage, and twice that from a burning foe |
| Rummage | The Undertow | Takes 6 seconds off every other skill's rest |

The first batch of new skills is for two-handed weapons and fists, so that each sort of weapon has an answer to a boss: Lean On It blocks with a two-handed weapon, Tripwire works with anything (`STOPS_A`, `test/batch.test.ts`).

Older pairs still stand: Pot Lid or Pocket Sand to stagger, then Headbutt; Lit Bottle, then Patched Bellows. Pocket Sand also blinds, softening the next hit.

### Practice

Using a skill is what improves it (`MARKS`, `TWISTS` in `src/sim/data.ts`). There are ten tally marks per skill, from 20 uses to 23,000, and each takes 2% off its rest. The third mark offers two twists: one at a time, free to change, chosen in the Skills screen. A twist must change what the skill does for the others or when it is worth using. A bigger number alone does not qualify.

## The filing cabinet

Since 0.24: the cabinet is two levels deep and no more, the cabinet and a drawer. His four are on a belt along the bottom of every Goblin page (`belt` in `cabinet.ts`), and a skill is swapped where it lies: press it and then a slot, or a slot and then a skill. Looking at one slot or through one seal replaces what is on the page and is left with Done or back; it is never a page of its own. A folder has a shelf of skills and a shelf of habits (the cards that were called passives). Rules in `library.ts`: every skill is one of four kinds (`kindOf`), leaves or wants some of four seals (`leaves`, `wants`, `SEALS`), and may stop a cast (`stops`). Only two drawers are kept open (`s.kept`, `keep`), and a habit works only in an open drawer (`has` in `cards.ts`); skills work whatever drawer they came from. The nine habits that only bettered one skill are now that skill's fifth mark (`KNACKS` in `cards.ts`). A skill with `at` in `SKILLS` is found at that depth of that place (`found` in `engine.ts`), and the nearest thing still to be found in each open place shows as a sealed card that says only where and its `rumour` (`rumoursFor`), which he can pin (`s.pinned`).

Everything he can learn is under Goblin (`src/ui/cabinet/`, rules in `src/sim/library.ts`): drawers, then folders side by side as dividers, each one line of cards in order. He gets one point a level (`cards` in the save). A skill joins by itself once it is in `SKILLS` and has a card; `src/sim/shelf.ts` is the cabinet looking straight at the save, so nothing is kept twice. A folder can ask for a sort of weapon (`HOLDS`), and a skill held with the wrong one rests until he changes.

Each of the four slots takes three steps: open, ready when a fight starts with its first rest halved, and a fifth less rest (`BREAKS`). They cost study notes (`placeCost`), which come only from bosses and people, never from a night away. His forms are won, not bought: Hobgoblin by beating all four bosses, Fomorelin by beating all four at depth 30 (`FORM_AT`). `measure.ts` fights a few rounds to say what a change is worth.

## The Sack

One of everything, never two (`ITEMS` in `src/sim/hoard.ts`): a weapon, a set of clothes and two oddities. Each gives one skill or one effect of its own, only while he has it on him, and never changes a learnt skill. Each comes from one source and no other: a shop in Gloomreach (`price`, `src/sim/till.ts`), a region's foes, a boss or a job. Shop prices are set against what he earns. Nothing has ranks to buy: his level makes him stronger (`grown` in `engine.ts`). To add one: an entry in `ITEMS`, what it does in `give` or where `works` is asked, and a shape in `src/render/arms.ts` for a weapon.

## Where he fights

The four places are equals, and each has a depth of its own that never ends (`src/sim/depth.ts`, chosen under Places, beside Gloomreach). `State.mile` is the depth he is at, in `State.place`; `State.dives` keeps, for each place, the deepest he has been, the last landing he has beaten and his orders.

- **Depth** goes up by wins, never by time: five a depth at first, twenty later (`killsFor`). Where he is more than ten behind his best anywhere, one win is enough. Each depth is tougher, and pays 13% more gold and 12% more experience. Bosses climb a little faster than ordinary foes (`BOSSES`, `CREEPS`).
- **Landings** are 5, 10 and every ten after (`isLanding`). The place's boss blocks the way until it is beaten. Losing to it costs nothing. The first win over a place's boss opens the next place.
- **Push or Stay** (`dive` in `engine.ts`): with no depth he pushes on from his deepest; with one he repeats it, all night if need be. An ordinary foe that beats him while he pushes sends him up one depth and changes him to Stay (`back`); a ribbon offers to push on again.
- **Foes** are listed by place in `REGIONS`: `foes` come one a depth from the start, and `later` names each newcomer and the depth it joins at. A new creep is one more entry there.

What decides where to go: a skill still to be learnt there, and what the place is good for (`PERKS`): practice in the Chapel, experience in the Undercroft, gold in the Pit, grub in the Rootvault. Saves from when the places were one road of rooms are carried over by `chart`.

## Errands

Somebody in Gloomreach can ask things of him (`src/sim/errands.ts`): a few steps, told in talk, that end in a skill only they can teach. Each step is a number the game keeps anyway, counted from when they asked. There is one so far, Doctor Marrow's manual, to try the pattern. The Places page says how far along it is. A new one is an entry in `ERRANDS`.

## Pace

`RANK` and `PRICE` in `src/sim/data.ts` set it, with `BOSSES` and `CREEPS` in `src/sim/depth.ts`. A rank multiplies, so it is always worth the same share, and his level brings them. Prices and foes both climb steeply at first and gently after a bend, so that bosses need preparing for but nothing becomes a wall. Measured with simulated players who come for ten minutes three times a day and leave him fighting: the Sexton falls in the first five minutes. Going round all four places, each is at about depth 10 after a day, 20 after two and 30 after three; keeping to one, it is at 30, 50 and 60. Saves from before ranks multiplied are given the rank that is worth as much (`settle`).

## The jobs

He does one thing at a time (`JOBS` in `src/sim/data.ts`, `workTurn` in `engine.ts`): fight for gold, levels and skills; gather for grub; dig for scrap; cook suppers; repair weapons. The rule that keeps it one game: **fighting makes him stronger, jobs change how the skills go together.** `src/sim/work.ts` has everything below and `test/work.test.ts` holds it to it.

**Go** on any job opens its page, and every page has the same parts, always in sight: where, collection and, from his third mark at that job, tricks. Fight has no page: what he has met is under Places, beside where he fights. There are two levels, made of different things (`GUIDELINE.md`, Interface): the list is green, a job's page oak and gold. Whatever leads down wears the colour of where it goes, and the way back is always top left and says where it goes.

- **Places** (`SPOTS`). The activity belongs to the place: fishing at Tallow Quay, pinching eggs in the Loft, foraging on the Top Shelf; digging in Penny Pit and Paupers' Row, salvage at Low Tide. All pay the same grub or scrap. What differs is what turns up.
- **Collections** (`SETS`, `KEEPS`). A rare thing every twelfth haul, which feeds the pot or the bench, and three to keep, at 10, 50 and 150 hauls. No luck in any of it. A finished place gives 1 more a haul. A new place needs its three before it ships.
- **Suppers** (`SUPPERS`): grub and one or two rare finds. Each lasts until he next beats a boss.
- **Repairs** (`MENDS`, `State.broken`). Every weapon he finds comes home broken. He can hold it, but it gives no skill and no effect until it is mended at the bench. A weapon with no price of its own costs `PLAIN`. The bench lists only what is waiting, so it stays short however many weapons there are.
- **Racks** (`ALTERS`, `State.racks`). Upgrades belong to a sort of weapon (`Grip`: one hand, two hands, fists), never to one weapon, and work on every weapon of that sort. A rack holds two at once. Once made they are his, and changing over is free. A new weapon needs no upgrades of its own.
- **How he gathers** (`WAYS_TO_GATHER` in `src/render/goblin-gather.ts`). Three sets of moves, for any place to use: `fish` with a rod, `forage` with both hands, `hunt` with a bow. A place picks one with `way` in its `Site` and needs no new moves, only its scenery and what it `brings`. Nowhere is hunted in yet; `tools/hunt.html` shows it on a road, and a place that uses it has to move its ground by `stalked`.
- **Tricks** (`ROOTS`). Paused: nothing is to be added to these or to the racks for now. Ten marks, earned by doing the job, teach steps one at a time, laid out like his skill drawers: the Basics, then one side that pays when you tap and one that pays while you do not, each ending in a step with a price. They are about the job alone. What makes him a better fighter is learnt elsewhere.
- **Lend a hand.** In the last quarter of a haul a tap anywhere on the picture brings in one more. Nothing is lost by not tapping.
- **One ribbon** (`nextUp`, `want`). When a boss has beaten him it offers the best answer, in this order: a skill that stops the move he had nothing for (`missing`), a set he kept for that boss, a repair, a supper. For the last two a tap takes him to where the missing thing is; when there is enough it offers to cook; then he goes back to the fight by himself.

The pages are in `src/ui/trades.ts`, the places in `src/render/places.ts` and `sites.ts`, the small things in `src/render/props.ts`. `tools/job-pictures.mjs` makes the pictures. `VITE_TRIAL=1 npx vite build` makes a copy with its own save and three starting points (`src/ui/trial.ts`).

### The clarity rule

Every new place is held to this before it goes live. `GUIDELINE.md` has the whole standard for places, characters and creeps, and `tools/standard.mjs` measures it.

1. No haze in front of the fight or level with it. Haze belongs to the far distance and close round a lamp.
2. The fight, the middle and the far distance differ in brightness, not only in softness. The middle is sharp but plainer, darker and cooler; the far is pale and simple. They still come apart with the colour taken out.
3. Every stone, crate and pillar reads as one shape, and nothing slides over the ground as he walks. Mess is welcome: paint wear, dirt and broken joints onto the ground so they hold still, and never let light cut the pattern. A road is always clearly a road.
4. Judge every place moving, not only as a still.
5. Every place has the soft painted shade where things meet the ground, walls and each other. It holds still as he walks.

`Air.lift`, `front`, `behind` and `foot` in `lens.ts` make him stand out: they lift him, quieten what is in front of him and sink what is right behind him, at his own height only. A place that measures less than 25 apart gets a higher `behind`.

In code: `layered` in `stage.ts` (off only to compare), `Air.layers` in `lens.ts` for where the middle and far begin, measured from the focal plane, and `uClear` in `world.ts`, which takes light and tone once for each paving stone, at its centre. Ground marks alpha 0.9 so the lens does not cut its light into steps a second time. The three job rooms bring their own view and are not touched by it.

### The soft shade

`src/render/shade.ts` darkens the places light hardly gets to: under a table, along the foot of a wall, behind a crate. It is worked out once from the shapes themselves, into a block of cells (six to the unit) that stands still in the world, and is shown in three flat cool steps. Open ground is never darkened.

- A new place gets it without asking. A room built with `Still`, a town built with `Town` and any stretch of road work theirs out as they are put up. `test/shade.test.ts` fails for a place in `SITES`, or a town, that has none; a place built some other way has to fill `Cells` itself and hand the result to `useNook`.
- `Town.done` is told which part of the town he walks through. Its `ease` softens a place by hand: a staircase is all corners and goes dull without it.
- The road is shaded a few thousandths of a second at a time, two stretches or more ahead of him.
- Feet are round marks, set every picture by `feet`, which finds whatever touches the ground on any body. Nobody needs to list them.
- What swings, burns or is moved about on its own throws none. A boss ring clears the shade of whatever it hides.
- `tools/shade.html` draws any place with the shade off and on, from the same instant.

### Everything is seen through the Lens

`src/render/lens.ts` draws the whole scene, the Merchant included, on one coarse grid, about 40 pixels to the unit, so he is always about sixty tall. Haze round lamps, shade, focus, glow and film colour all happen on that grid. Shade near him leans cool and what is lit leans warm, in flat steps; nothing is speckled, because that muddies the light. The finished picture is cut into 18 steps of brightness (`step0`), so glow, haze and far things show clear pixel edges too. Only whole pixels are enlarged. `daub.ts` holds what such a scene is made of (rock, leaves, water, solid figures), `painted.ts` the three rooms where he works. Haze belongs in the distance and round lamps, never as a veil over him and a foe: mist starts behind the focal plane, and `clear` (0 in rooms, 0.3 on the road) thins the veil and cools what stands behind a fight.

Two ways in. A room (fishing, digging, tinkering; all in `painted.ts`) has a `View`: its own light and a camera that stands still. The road and fights use `Stage.open` and the moving camera, which steps by whole pixels while the finished picture slides by the remainder, so edges do not crawl and walking stays smooth. `Beat` carries what a blow does to the picture. All figures are solid: `Figure` for the Merchant and what he throws, `Solid` for foes. `CALM` in surface.ts is what keeps stone and ground from turning into speckle.

- The camera stands still, so that edges do not crawl along the grid. Shaking moves by whole pixels.
- `Figure` marks its pixels with alpha 0.5, and the lens then softens its light steps on him.
- `FACE` in `painted.ts` counts loads in saves and must not change.

## Interface

How it has to look, and which piece to use when, is in `GUIDELINE.md`. This is where it lives.

- **The pieces** (`src/ui/book/`). Every page is built from them: `book.ts` is how to ask for one, `book.css` its sizes, colours and movement, `art.ts` its drawing, `scene.ts` the painted picture at the head of a page and the scenery behind the deeper ones. Each is a small plaque drawn once in square dots, whose corners stay as they are while the middle stretches (`border-image`), so one drawing does for a button and a whole page. The four levels are four sets of the same names in `book.css` (`.lv1` to `.lv4`), and a page that sits in one takes its colours from there. `plunge` moves between levels, `unroll` opens a page.
- **The pages.** `cabinet/`, `sack.ts` and `trades.ts` say what is on them, and their style sheets only where it goes. The talk and shops in Gloomreach (`src/stroll/visit.ts`) use the same pieces. `test/standard.test.ts` fails when a page draws its own.
- **The frame round them** (`src/ui/look/`): the storybook itself, its curtains, moon, ribbons, tabs and call-outs (`fable.ts`, `fable.css`), over the plainer look it grew from (`mono.ts`, `look.css`), whose layouts, lettering and helpers it keeps. `dots.ts` is the sheet of dots everything is drawn on, `icons.ts` cuts the skill drawings in `kit.ts` into dots, and `pictures.json` holds the item pictures. Title cards for bosses and new places are `src/ui/card.ts`.

Three kinds of lettering: Underdeep Poster for names, titles, buttons and call-outs, with a great first letter and small little words (`lockup` in `kit.ts`); Underdeep Gothic Pixel for numbers; Alegreya Sans for sentences. The pixel faces are set only at sizes that make a dot a whole or half CSS pixel. The controls lie over the view, so `Stage.inset` is told what they cover and frames the fight in the rest.

Every won fight ends with a flourish, for show only (`src/render/payoff.ts`, played by `pay` in `stage.ts`): one enormous thing out of the sack and a torn paper ticket, No Refunds, for a creep; everything he owns, a rubber stamp and a small theatre, Paid in Full, for a boss. The rules are done with the foe before it starts, so it changes no damage or reward; a creep's goes quicker when the picture is running behind, and a boss win holds the road for 9.4 seconds so that the receipt and the next place's title card each get their turn. `VITE_COMPARE=paid npx vite build` makes a copy with two buttons, Creep and Boss, for watching it.

`VITE_COMPARE=1 npx vite build` makes a copy with buttons to call up the big moments and to switch back to the plainer look; the live build has none. `tools/looks.html` lays out every animation frame by frame.

## Layout

| Path | Holds |
| --- | --- |
| `src/sim` | The whole game: plain JSON state, `step(state)`, and the player's commands. No browser code. |
| `src/render` | three.js world, solid 3D figures (`rig`, `goblin`, `beasts`, `props`), staged skill effects (`fx`), moving camera, one pixel lens (`lens`), day and night. Reads events, never changes the state. |
| `src/ui` | Phone-first interface in plain DOM. |

`State.party` is a list with one fighter in it, so companions can join later as more of the same. Foe targeting still assumes the first member.

## Decisions

- **three.js, not Godot.** The reference game uses Godot, but Godot's web export only has the Compatibility renderer, which has no depth of field, and this look depends on it. One WebGL build serves the browser and an iOS web view.
- **The rules can run on a server.** Seeded randomness, fixed 0.1 s steps and JSON state mean a backend can replay a player's commands and check the result. Saves are local for now, so the clock and the save can be tampered with.
- **All art is original and generated in code.** The references set a direction (light, density, miniature focus; cooldown skills, cast bars, counters). No assets, characters or names come from them.

Fonts: Underdeep Poster for names and titles, cut from Grenze Gotisch and Grenze by `tools/poster.py`; our own Underdeep Gothic Pixel for numbers and what a fight says; Alegreya Sans for reading; Jersey 15 for paper inside the world. All SIL Open Font License.

## The underground

It never comes up for air: no sky, sun or horizon. Time is kept by the lamps, which are lit, turned down, put out and lit again.

Four places, side by side, each with no bottom. How depth works is under Where he fights. Beating the Sexton gets the Vestry Key, which opens the Undercroft; the Undertow opens the Pit, and The Takings the Rootvault.

| Place | Creeps, one a depth from the start | Boss |
| --- | --- | --- |
| Tithe Chapel | Candle End, Last Bell, Holy Water; Back Pew from 6, Evensong from 12, Grotesque from 20 | The Sexton (block) |
| Drowned Undercroft | Blocked Drain, Wet Dog, Salvage, Leading Light; Long Soak from 12, Burial at Sea from 20 | The Undertow (break, then block) |
| Penny Pit | The Canary, Night Shift, Petty Cash; Loose Ceiling from 6, Final Notice from 12, Temporary Support from 20 | The Takings |
| Rootvault | Button, Old Bones, Side Salad; Straw Man from 6, Ripe from 12, Dragon Fruit from 20 | The Old Growth |

A creep lives in one place and no other, and fits what the place is: bones, undead and prayer in the Chapel; water and the soggy dead in the Undercroft; greed, mines, debt and bad building in the Pit; things that grow, fungus, food and fear of fire in the Rootvault. `test/depth.test.ts` holds them to it. Each place is to have six and a boss for its first 30 depths; the Rootvault has all of its own, in `src/render/garden.ts`.

To add one, give it an id, name, quip, foes and boss in `REGIONS` (`src/sim/data.ts`) and a look in `LOOKS` (`src/render/regions.ts`). It also needs a `perk`. Before adding one, answer: what was it built for, who still works there, what lights it, what is it made of, and what can the Merchant sell from it?

How a region is drawn:

- `src/render/ready.ts` has the graphics chip make its shaders before they are needed: all at once behind the loading page, a few a frame after that. Something new that is not in the scene from the start is handed to `later` while it is still a way off, or the frame that first shows it stands still.
- `src/render/surface.ts` paints every stone, plank and moss surface on the graphics chip at start-up, at 64 pixels to the unit, so that nothing beside the Merchant looks blurred. It also keeps the light map: any number of candles and lamps for the price of one lookup. Three.js lights are only for the few that must cast shadows.
- `src/render/models.ts` holds the scenery (`SHOP`), built from the shapes in `scenery.ts`. `DRESS` in `world.ts` says where a region puts it. Each 14-unit stretch is poured into one mesh, so another prop costs triangles but no draw call.
- Keep the camera side low, and nothing tall within 6 units of the boss ring. A person is 2.6 units tall, the Merchant 1.58.
- The road camera (`SHOTS` in `stage.ts`) sits low and mostly ahead of him, so the roof, arches and lamps are in the picture and his face shows past the sack. Only things in `LOW` (`world.ts`) may stand on the camera side of the road.
- With `npm run dev` running, `tools/surfaces.html?s=flag` shows a surface and `tools/scenery.html?m=post,booth&s=3` shows models.

## The big moments

The world stays dark and calm so that finishers, staggers, bosses arriving and bosses falling can be loud (`src/render/spectacle.ts`). Each gets a pause on the blow, paperwork, and a beat in which the rest of the picture sinks into shade. The whole screen never turns one colour. None of it touches the rules, and that beat and the camera moves are off when the device asks for reduced motion.

## What the fight says

Numbers and words over a fight (`src/ui/numbers.ts`) are set in our own gothic pixel letters, cut in `tools/gothic-pixel.py`. Each effect has its own colours (`INK`), and the condition it leaves is named in the same ones: fire orange, traps blue, sea gear teal, brawling yellow, dirt brown, a bite pink. Size, movement and words each say what something is, so colour is never the only clue: what he deals flies up, what he takes drops, burns climb, drains are pulled to the foe. Only crits and finishers slam. A skill's name is called out on a slab cut to its length (`shout` in `src/ui/look/mono.ts`); the finisher's crosses the whole view with his glare in it, and nothing talks over it. Only one is ever out.

The controls say the rest (`src/ui/look/tells.ts`): the states the foe is in are named under its health for as long as they last (`sealsOn`), each of his four sits on the plate it has in the cabinet and wears a gold ring while the foe is in a state it cashes in on (`tellSkill`), and a resting skill keeps its picture while the shade lifts off it. An ordinary foe's name is small; a boss gets the great lettering for its first seconds (`GRAND`). A new seal shows once it is in `SEALS` and has a line in `holds`. `test/tells.test.ts` keeps what is shown to what the rules go by.

What to do next is one line (`advise` in `src/sim/advice.ts`): after `nextUp` has had its say about a loss or a broken weapon, it names points to spend, something to mend, room in the sack, or notes for a slot, in that order. The ribbon under his skills shows it and the away page ends with it. `bigMoves` there gives the boss's ribbon its marks. A new kind of advice is a line in `advise` and a place to go in the ribbon's `onclick` in `panel.ts`; `test/advice.test.ts` holds the order.

Places and Foes get their pictures from `src/ui/look/album.ts`. A place's is cut from the fight as it is drawn there (`develop`, called once a frame from `main.ts`) and kept in the browser; a foe's is drawn ahead from its model by `node tools/mugs.mjs` (with `npm run dev` running) into `public/mugs.json`, which is fetched when Foes is first opened. After adding or changing a foe, run that tool; `test/album.test.ts` fails until it has a portrait.

Every drawing of a called-out name is painted once and kept (`src/ui/reel.ts`), and those he is likely to shout (`shouts` in `engine.ts`) are painted ahead, one a frame.

A crit is earned, never rolled: `land` in `engine.ts` marks a blow as one (`crit`) when a set-up paid off, such as Headbutt on a staggered foe, and lists the conditions that have just taken hold (`left`). A new kind of number is a row in `KINDS`; a new condition is a row in `SAYS` and a line in `land`. `tools/numbers.html` shows them all: `?t=.2` holds them still, `?big=1` makes them crits.

## Sound

Three pieces of our own, played by recordings of real instruments: `road` (an overture in D minor with a bossa nova in the middle), `job` (a bossa nova, for forage, dig and tinker) and `boss`. All three are built on one tune, the Merchant's. The effects are crisp and dry in a fight, and cloth, parchment and leather in the interface.

- `tools/sound/` writes it all: `tunes.py` is the music, note by note, `effects.py` builds every effect, `CREDITS.md` says whose recordings they are. The results go to `public/sound/` and are fetched once the game is running (about 6.5 MB in all, and only what is needed).
- `src/sound/cues.ts` says which sound goes with what. The stage plays a cue as it *shows* a thing, not when the rules settle it, so the ear and the eye agree. A new skill needs a line in `WIND` and one in `LANDS`; `test/sound.test.ts` fails without either.
- `src/sound/index.ts` plays them. Pieces of tune take turns (`TURNS`), the music steps back for great moments (`ROOM`), and after two times round a tune rests for a minute. Without sound, as in the tests, every call does nothing.
- `src/ui/ears.ts` gives every button its sound from one place, and is the little note by his health that opens the volume.

Browsers allow no sound before the first touch. On an iPhone the game keeps to the silent switch and does not stop other music. In a native wrapper the same is `AVAudioSession` category `ambient`.

## Screens

`src/ui/layout.ts` picks a layout from the space available, never from the device, so it also covers split view. Resizing touches no game state: folding mid-fight carries on.

| Layout | Used by |
|---|---|
| `tall` | bar phones held upright |
| `rail` | iPhone Duo closed (466 x 678 points), bar phones on their side: controls down the right, as iOS places them |
| `book` | iPhone Duo open (951 x 669), desktop: road on the left page, panel on the right, seam on the fold up to 1100 px |
| `stack` | iPhone Duo open and turned upright (669 x 951) |

Where there is little height (640 points or less), `src/ui/look/short.css` gives an open menu the whole screen: the fight's bars are put away, his four rest as one row of medals until one is being placed or changed, and pages below the first leave out their painting.

`src/ui/look/narrow.css` is what gives way on the Duo's outer screen opened from the home screen (`strip`), where the page is about 313 points wide beside the column of controls. To see that layout without a Duo, serve the built page with `env(safe-area-inset-right)` replaced by `84px` at 382 x 556.

Panel pixels come from Apple's specification; the point sizes are third-party reports. Not yet run on a Duo or its simulator.

## The Merchant's body and what he wears

- `goblin-bones.ts` is his skeleton. It has sixteen named slots (both grips, hip, back, bag, crown, face, belt, shoulders, wrists, feet) for hanging things on him.
- `goblin-moves.ts` is how he moves. A move says where his hips, feet and hands go, and the limbs work themselves out, so a new weapon or bag needs no new moves.
- `goblin-gear.ts` is his bags and the rag under everything. `wardrobe.ts` is his six sets of clothes, hat and coat together: each is a function in `SETS` that hangs pieces on his bones and may model a skin that bends with them. A set is made the first time he puts it on, even after he has been painted, and its skin is a file fetched beforehand (`cloth`). The gold shoulders, fur and crown his level earns (`goblin-trim.ts`) go with the Merchant's set only. What he holds is in `arms.ts`, one shape for each weapon in `sim/hoard.ts`; fist weapons are worn on both hands (`MITTS`). Look at any of it with `tools/goblin-view.html`.
- `charms.ts` is the oddities from his sack: the two he has packed hang on the outside of it, and the orb, candle and bell come to his left hand while their skill goes off. `gifts.ts` is how each skill that comes from his gear looks and sounds (`GIFTS`): its moves, its timing, its effects and its cues. Gear that is not listed there still looks like the skill it borrows (`like` in `sim/hoard.ts`).
- `goblin-trim.ts` is what his gear gains as it is improved. Each of the four slots changes how he looks at ranks 3, 9 and 18 (`LOOKS` in `data.ts`), with a line for each in `LOOK_NOTES`. Pieces are big and plain, because he is sixty pixels tall, and red, gold and green stay his colours.
- `goblin-forms.ts` is what he can turn into: new flesh over the same skeleton, so every move works at once. `stage.become('hobgoblin')`, `stage.become('fomorelin')` and `stage.become(null)` switch it, looks only; `stage.fetch(id)` builds one ahead of time.
- `tools/goblin.html` shows him in any pose, in paint, grey or black, and `tools/arena.html` films him in a fight or, with `?job=dig`, at work.
- `tools/things.html` lays out everything he throws or holds. To add something for the sack: a line in `SMALL` in `src/render/props.ts`; for the lantern, `BIG` and `STOCK`. Shape it in clay and it gets the paint, the outline and the pixels by itself.
- Effects are sparks and motes, never drawn lines: use `trail` in `fx.ts` for light running from one place to another.
- Creeps get their outline in `solid.ts`, thinner than his. A model can set its own with `root.userData.ink`.
- Creeps stand on a library of bodies in `src/render/frames/`: quadruped, amphibian, dragon, wyvern, bird, small, tall, big and fat person, undead, crawler, snake and slime. Pick one in `library.ts`, give it a `size`, leave off what it has not got (`tail`, `wings`, `fore`, `hind`), sculpt on its joints and return `b.model(...)`. It then walks, strikes, reels, looks about and falls with no more code. `heft` is its weight, and slows everything with its square root; odd proportions pass their own plan to `beast()`, `person()`, `crawler()`, `snake()` or `slime()`. `tools/frames.html` films the plain bodies (`?type=dragon`) or finished creeps (`?foe=hound`). `test/frames.test.ts` checks that feet hold the ground and nothing jumps.
- `test/goblin.test.ts` fails if any part of him, or anything he holds, passes through another part of him in any move, or if a tool reaches past the edge of his sprite.
- `ink.ts` draws the dark lines round him and between his parts. Any model can have them: set `root.userData.ink = { wide, clear, colour, not }` and `bake` in `rig.ts` adds them. With `hair` the line is exactly one pixel of the picture, near or far; that is how the Merchant is done.
- A move that strikes something sets `hit`, which puts the working end of the tool on its spot in `TOUCH`. `test/goblin-work.test.ts` checks that the pick and hammer land there, that his body swings more than his wrists, and that the whetstone stays out of the blade.
- A plain blow is begun early (`mine` and `primed` in `stage.ts`), so that `LANDS` of the way through it falls on the moment the rules deal the damage. He steps in by `STEP`; the stage moves him, not the pose, or he leaves his own picture. Red and gold (`CLOTHES.red`) are his colours: keep them off foes.
- A new creep is an animal, or what was once a man, that has grown into something valuable: a bell with legs, a bird too big for its cage. One main colour, and its light the brightest thing on it.
- For a tool held in both hands, set `two: 1` and `haft` (where along it the left hand goes). `slide` moves the right hand up it. The left hand then follows the tool by itself.
- A build works out his skin and sack beforehand (`baking.ts`, `bake.ts`, `tools/skins.mjs`), so the game opens without waiting for them. Development and tests model them live. A piece added to his first outfit is packed too if its `build` is given a name.
- Everybody and everything else (creeps, bosses, things thrown, the people of Gloomreach) is worked out by the build too, each into a small file in `dist/skins`. `larder.ts` fetches them ahead of need; wrap a new maker in `stocked`. A missing file only means it is modelled live, as it used to be. The first build takes about half a minute and later ones a second, because results are kept in `node_modules/.cache/skins`.
- The loading page lies in `src/ui/book/loading/`. `tools/first.mjs` puts it at the top of the built page and everything heavy at the foot, so it shows while the rest is still arriving. Nothing in it may move except by `transform` and `opacity`, or it stops whenever the game is busy. Its pictures are painted by `tools/loading-art.ts` and kept by `node tools/loading.mjs`. Another scene is another set of pictures and a few lines of words in `page.html`.
- `node tools/speed.mjs` measures a built copy. What is allowed is in `GUIDELINE.md`, under Speed.
