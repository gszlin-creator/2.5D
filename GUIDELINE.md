# The look of Underdeep

What every new page, place, character and creep is held to. George approved the style behind it between 30 December 2026 and 1 January 2027; the numbers are Claude's, measured on the game as it stands. `README.md` says how things are built. This says what they have to look like, and how to check.

**In one line:** an old storybook about a goblin, painted in big clear pixels, lit by amber lamps in a teal dark.

## For everything

1. Everything is clearly pixel: paint, light, haze, glow, pictures in the interface. No smooth gradients, no speckle.
2. Every shape reads at a glance, and the eye goes first to the Merchant, then to the foe, then to what can be pressed.
3. Nothing is done twice. If a piece, a body or a prop exists, use it. If it nearly fits, improve it for everyone.
4. It is judged moving, in the running game, at the sizes at the end of this page.
5. The tone is goblin: sly, grand and slightly shabby. Never cute, never gritty.

## Interface

A page brings words and says which piece each goes on. How a piece looks and moves is decided in `src/ui/book/` and nowhere else. Ask for pieces through `book.ts`; the drawings are in `art.ts`, the sizes and movement in `book.css`.

### The pieces

| Piece | How to ask for it | Use it for |
| --- | --- | --- |
| Strip | `strip` | The top of every page inside a menu. Back is always its left corner and says where it goes. Then the page's parts, or its name once the picture has gone up, then what there is to spend. On a first page, the glass that finds anything is its right corner. |
| Picture | `front` | The head of every page, straight under the strip: the storybook's scenery in the level's colours, the page's name on a ribbon, one line in his voice. Him on the first page of a tab, the medal that was pressed anywhere else. It goes up with the page, and then the strip says the name. |
| Parts | `parts` | The parts of a page that already has a name in its strip. |
| Folders | `folders` | What is filed on this page: two to four side by side, more in two rows. |
| Ways | `ways` | Other ways to see the same things (strongest, newest, A to Z), or a setting. |
| Card | class `bk-card` | One thing: a skill, an item, a foe, a job. Dark is a thing like any other, `his` is cream, `next` has a bright edge and can be had now, `no` has a broken edge and cannot yet. |
| Tile | class `bk-tile` | A place something goes into. `has` when it is full. |
| Steps | `steps` | A number he can set, by ones and by tens. |
| Plaque | `act` | Pressing it does something here. |
| Pennant | `flag` | Pressing it takes him somewhere. The cream one marks where he is. |
| Stud | `stud`, or `ready` on a choice | The gold diamond. It means one thing everywhere: there is something for him here. |
| Tag | `<em>` | One or two words: new, now, a kind. |
| Heading, note | `head`, `note` | Between groups; a line in the page's own voice. |
| Bar | `bar` | How far along something is. |
| Said | `tell` | What has just been done, with Undo if it can be undone. |
| Loading page | `turnIn`, `told`, `turnAway` in `loading.ts` | Any wait longer than a second. He walks past a storybook street while seven lamps are lit one by one, and the page turns when it is ready. Green for the road, night for the city. |
| Plate | `plate` | Behind a skill's medal, everywhere a skill is shown: a square sets something up, a diamond cashes it in, a shield answers a big move, an octagon keeps him going. A gold frame once it has every mark. |
| Seal | `seal` | A state a foe can be left in. Gold when something on his belt answers it. Pressing one gathers what shares it on the page he is on, and never opens a page. |
| Ribbon | `here` on `strip` | Below the first page of a menu, the page's name hangs beside the way back, so the corner always reads as the way down to here. |
| Slip | class `bk-slip` | A small paper laid over the picture: talk, a shop, the volume. |

A new piece goes into `src/ui/book/` and into this table. Do not write it inside a page.

### How they are used

- **Four levels, four materials.** 1 green lacquer, 2 oak and gold, 3 velvet, 4 night. Whatever leads down wears the colour of the level it leads to. Two levels are plenty; a third is for small helper pages, and a fourth needs a reason.
- **One gold plaque to a card.** Gold is the one thing worth pressing. Anything else is plain or outlined, and taking something back is underlined text.
- **Cream is his, or chosen.** Green is what there is, gold is rules, rewards and great moments. Red and violet belong to foes and bad news. Colours come from the names at the top of `book.css`; a page's own file holds none.
- **Three kinds of lettering.** Underdeep Poster for names, titles and buttons. Gothic Pixel for big numbers. Alegreya Sans for sentences. Reading sizes are 14, 15.5 and 17; poster 20 and 40; numbers 25 and 37.5. Nothing smaller than 14.
- **Words.** Short and plain, in the game's voice. A button says what happens: "Unlock", "Mend it", "All drawers". Never "OK" or "Back" alone.
- **Little height.** Where the screen is 640 points high or less, an open menu takes all of it, his four rest as a row of medals, and pages below the first have no painting (`src/ui/look/short.css`). A new page has to be looked at there too.
- **Nothing waits unmentioned.** Whatever a new system gives him to spend, wear or claim gets a line in `advise` (`src/sim/advice.ts`), so the ribbon can say so.
- **Pictures nobody has to paint.** A place and a foe get their picture from the game itself (`src/ui/look/album.ts`, `tools/mugs.mjs`), never from a hand-made file in the page.
- **Room for a thumb.** Anything pressed is at least 44 points high. Nothing important sits under the bottom row.
- **Movement says where things are.** Opening a menu, its cards unroll one after another. Going deeper zooms into what was pressed, going back zooms out of it (`plunge`). What is newly his is stamped. Nothing moves for longer than about a third of a second apart from the first unrolling, and all of it is off when the device asks for less motion.
- **The world stays in view.** Menus are quiet. Grandeur is for bosses arriving, new places and finishers.
- **The fight shows the set-up.** A skill's plate and a foe's seals look the same in a fight as in the cabinet, a skill's picture is never hidden by a number, and an ordinary foe's name stays small. Nothing lies across the Merchant and the foe at any size.

### A new page, step by step

1. Say what level it is on, what leads to it, and which row of the table below it is filed under.
2. `strip`, then `front`, then `folders` or `ways` if there is more than one screen of things, then cards.
3. Its own style sheet says only where things go, and everything in it starts with the page's own name, such as `#cab`.
4. Run `npx vitest run test/standard.test.ts`, then look at it at all the sizes below.

### Where things are filed

Everything has one place, and only one. If a second page needs it, that page has a button that goes there.

| Tab | Question it answers | What is filed there |
| --- | --- | --- |
| Goblin | What can he do? | Skills in their drawers, his slots, his form, what he is working towards. Beside them, loadouts and what each boss does. |
| Sack | What does he have? | What he wears and holds, and everything else he has found. Beside it, what is still out there. |
| Jobs | What work is there? | One row to a job. Inside each: where, collection, tricks, always in that order. |
| Places | Where can he go, and who is there? | Gloomreach and every road he can fight on. Beside them, every foe he has met, by region. |

1. **Every page has the same top, at the same height:** strip, picture, then what is on it. Nothing stands above the strip.
2. **Back is the top left corner, always,** and goes up one level, never to somewhere else. On a first page it goes to the fight.
3. **Two presses** from the fight to any thing, and a third to use it. A third level is only for a small helper page.
4. **What was pressed is what opens.** The same name and the same medal, so he can see he is in the right place.
5. **The same order every time.** What he has, then what he could have next, then what is still shut. Regions run in the order he meets them.
6. **Gold diamonds lead all the way.** If a tab wears one, so does what to press on its page, down to the thing itself.
7. **A button that says go, goes.** No button only closes the page it is on, except the way back.
8. **One search.** The glass in the top right corner of all four first pages finds every skill, thing, foe and place he knows of, and pressing one goes to where it is filed. No page has a search of its own. Something new to find gets a line in `src/sim/seek.ts`, and what he has not met is never given away.
9. **Something new to file** goes under the question it answers. If it answers none of the four, say so to George before adding a tab.

## Places

1. **Haze sits only far behind.** Never in front of the action or level with it, except close round a lamp.
2. **Three depths, three brightnesses.** Where he stands is the sharpest and has the strongest light. The middle is plainer, darker and cooler. The far is pale and simple. They still separate with the colour taken out.
3. **He stands at least 25 apart in grey** from what is right behind him, on a scale of 0 to 255. Measure it (below). If it fails, raise `behind` for the place, which quietens what is behind him, or move a lamp; do not put an outline round him.
4. **One shape to a stone, crate and pillar.** Dirt, wear and broken joints are painted onto the ground so they hold still. Nothing slides as he walks. A road is always clearly a road.
5. **Soft painted shade where things meet**, in flat steps, holding still. `test/shade.test.ts` fails without it.
6. **Light has a reason.** Amber lamps, teal dark, flat steps near him, glow in pixel rings. The brightest yellow belongs to fire, blows and loot.
7. **One big idea each.** Far too big, one warm hole in the dark, looking out from inside, a story told by the walls, or black water. Then plenty of small things to find, kept quieter than he is.
8. **Underground, always.** No sky, sun or horizon.
9. **It has a past.** What was it built for, who still works there, what lights it, what is it made of, and what can the Merchant sell from it?

## Characters

- **The Merchant** stands out most, always. Young, bald, small, a gymnast's muscle, big head, big sack. Darker green skin in flat pixel-edged panels, glowing amber eyes without pupils, big ears, an even grin of white pointed teeth. Red and gold are his, and no one else wears the two together.
- **His forms** keep his face, eyes, grin, ears and red and gold, so that they are still him. The Hobgoblin is tall, fat and lumbering. The Fomorelin is a hulk, twice as tall as a person.
- **People** stand like people: weight on one leg, hip out, ribs leaning the other way, one shoulder lower, head forward. Cloth hangs in thin sheets. Each has one thing that says what they do, large enough to read at game size.
- **Heights, in units.** Merchant 1.58. Hobgoblin 2.95. Fomorelin 5.2. A person 2.6, which is what everything else is measured against.
- **Panels of skin and cloth are the same size in the picture** on every body. A bigger body gets more of them, not larger ones.
- **Outlines.** One dark pixel round him and his forms, thinner on everyone else. A fine lamplit edge on the upper left only. An edge all the way round looks like a sticker.

## Creeps and bosses

1. **Start from the library of bodies** (`src/render/frames/library.ts`): a body type, a size and a weight, then layers. Forms stand on it too; only the Merchant has bones of his own. Special moves go through the same skeleton.
2. **Start from a real animal.** Bent joints, weight on the feet, one side leading.
3. **A few big masses, one skin.** Small detail only at the face, hands and joints. A hide is one colour that darkens towards the belly: `calm` in `clay.ts` holds its spots back. Cloth has a few folds of different widths, never even stripes. In plain grey and filled black nobody should be able to name the shapes it was built from.
4. **Nothing mirrored.** Something is broken, missing or grown over, and it comes from the place it lives in.
5. **Eyes** are plain dark beads or none. Light comes from what it carries.
6. **Sizes.** Small ones up to his height, big ones about 3 units, bosses 5 to 6.5. He stays at least 90 points tall on a phone in a boss fight.
7. **Moves.** It looks like scenery, then gets up. A clear pose, a very quick strike that lands when the damage does, a held pose, a slow return. A foot on the ground stays there. Heavier is slower. Heads stay level, and hands and tails arrive late. A tool worked with both hands is moved itself, and the hands are put on it (`holds` in `person.ts`, as `shovel.ts` does), so they cannot slip off or go through it.
8. **It also stands at least 25 apart in grey** from what is behind it, or 20 for a boss, who is hard to miss. It is never the same green, or red and gold, as he is.
9. **Effects** are whole bright pixels and short light on the ground. No strokes drawn on the floor, little smoke. Each skill shows its tool, the act and the result, each long enough to see.

## Speed

Measured with `npm run build`, then `node tools/speed.mjs` (add `fight menu` for only those). It runs the built game on a processor slowed four times, about a phone a few years old, and prints a row for each scene. The milliseconds wander by a third from run to run, so compare with live in the same minute (`--dir`) before blaming a change.

| What | Column | Allowed | 0.20 measured |
| --- | --- | --- | --- |
| Longest it stands still, on the road, at a boss or opening a menu | `freeze` | 700 ms | 170 to 640 ms |
| An ordinary frame | `ms` | 33 | 14 to 31 |
| Things drawn in a frame on the road | `draws` | 260 | 118 to 246 |
| Triangles in a frame on the road, in thousands | `thousand triangles` | 650 | 282 to 639 |
| The page itself, sent | first line | 1.7 MB | 1.65 MB |
| Into Gloomreach | last line | 10 s | about 7.5 s |

Gloomreach draws more than the road does (411 things, 1.5 million triangles at the gate), because the water shows it all again. It may not grow.

1. **Nobody waits for a model.** Every creep, boss, person and thing thrown is worked out by the build and fetched before it is needed: wrap its maker in `stocked` (`src/render/larder.ts`), or add it to a list that already is. `test/larder.test.ts` looks for anyone forgotten.
2. **Make it before it is wanted, a little at a time.** What takes longer than a few milliseconds is started a room or more ahead and given a few milliseconds a frame, nearest first. Never in the frame it appears.
3. **Make it once.** Something shown again and again is kept and changed, not built anew. His pictures in the menus all come from one goblin (`src/render/studio.ts`).
4. **Draw only what is in sight.** Things along a road go through `Kit` and `Pour` in `scenery.ts`, which leave out what the camera cannot see.
5. **Faster must look the same.** Compare pictures before and after. If they differ, it is a change of looks, and the rules above apply.

## Tidy code

1. **Nothing is kept in case.** Code, styles and trial switches that nobody uses go in the same change that put them out of work. `test/tidy.test.ts` fails on a function, value, type or style that is not used.
2. **One way to do each thing.** Look for the piece before writing one. Two that nearly match become one.
3. **New work has a file of its own.** The shared files (`CLAUDE.md` lists them) get a few lines.
4. **A trial ends.** When George has picked, the other versions and their buttons go.
5. **Tool pages keep working.** Whoever changes a function that a page in `tools/` uses opens that page.

## Before it is called done

With `npm run dev` running:

```
node tools/standard.mjs out work:quay road:chapel street:surgery fight:hound fight:watchman:hobgoblin
```

It leaves a picture of each and prints the grey of him and the foe (`body`) and of what is right behind them (`behind`). They should be 25 or more apart, 20 for a boss. `N=12 GAP=0.1` in front gives twelve pictures in a row, to judge movement.

- [ ] Seen moving in the running game, not only as a still.
- [ ] Seen at a bar phone (390 x 844), the closed iPhone Duo (386 x 532 in Chrome), a small phone (360 x 640) and George's Mac (1440 x 820).
- [ ] Measured: 25 or more apart in grey, 20 for a boss.
- [ ] Within the numbers under Speed, if it adds something to draw, make or fetch.
- [ ] `npm test` passes. `test/standard.test.ts` keeps pages on the shared pieces, `test/shade.test.ts` keeps the shade, `test/larder.test.ts` finds models nobody prepared, and `test/tidy.test.ts` finds what is not used.
- [ ] Anything that could not be checked, such as a real phone, is said so.

Changing a rule here needs George's yes. Changing a number needs a measurement.
