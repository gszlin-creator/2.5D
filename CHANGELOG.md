# Versions of Underdeep

What each version put in the game, newest first. The number at the top is the one the game shows, and a merge to live is published only when that number is new. How it works is in `CLAUDE.md`.

Something new to play or look at takes the next number (0.15). A repair to the version that is out adds one behind it (0.14.1).

## 0.46 · Prices he can reach · 2 Jan 2027

- The eleven things sold in Gloomreach cost what he can earn. The first three are as they were (600, 1,500, 4,000). The rest now run 9,000, 16,000, 28,000, 45,000, 70,000, 110,000, 180,000 and 300,000, where they used to climb from 35,000 to 25 million.
- Who sells what, and the order from cheapest to dearest, have not changed. The Scrying Orb of Kerash is still the dearest thing in the city.
- Left at the buttons, he can afford the next thing about every hour or two through his first twelve hours, and the orb after his first night away. Before, the last five would have taken weeks.

To try: open a shop with an old save. Gold that had nothing to be spent on should now buy several things at once, and a new game should always have a next thing in sight.
## 0.45 · Harder creeps · 2 Jan 2027

- Creeps are no longer fodder. Each has half as much health again, hits three tenths softer and pays two fifths more. A depth asks about half as many wins (3, 5, 8, then 10), so depths go by a little faster than before.
- From depth 10 every creep of a place shares one trait, said as it arrives, kept as a seal under its name, and shown as a small sign over its head where there is room:
  - Tithe Chapel, Armoured: blades and fists do a quarter less, fire a little more.
  - Drowned Undercroft, Damp: fires on it burn down twice as fast.
  - Rootvault, Slippery: shrugs off the first trap or stagger of the fight.
  - Penny Pit, Nasty: each blow it lands adds a second to the rest of one of his skills.
- Bosses are as they were. Wins already made at a depth are kept.
- Every number for this is in one place (src/sim/creeps.ts), and one switch there puts creeps back as they were.

To try: fight at depth 12 or deeper in each of the four places and see whether a creep now feels like a small fight. Watch how long one lasts with your own gear, and whether the set you push with is the one you would stay with.

## 0.44 · Forms that answer to how he fights · 2 Jan 2027

- The medal over his head fills from playing well. The Hobgoblin's fills each time he puts a state on a foe (burning, trapped, staggered, sharpened) and each time a skill cashes one in. Plain swings add only a little. The Fomorelin's fills from being hit, half as fast as before, and from every big move he blocks or breaks.
- So which form to wear depends on his four. Skills that set up and cash in suit the Hobgoblin. Skills that answer big moves suit the Fomorelin.
- The Hobgoblin is won by beating the depth 10 boss in all four Deeps, and the Fomorelin by beating the depth 20 boss in all four. A save that already has a form keeps it.
- Power counts the form he wears.
- His form, under Goblin, shows each move on the plate of its kind, with what it leaves on a foe or stops.
- The boss button says "only when turned" where nothing in his four answers a big move but his form does.
- The ribbon under his skills points once at a form he has won and never worn.
- His four and his gear stay put away while he is turned, as before.

To try: wear the Hobgoblin with skills that burn and trap, and watch the medal fill as states go on and are cashed in. Then open Goblin, His form, and swap forms to see Power change.

## 0.43.1 · Numbers that can be read · 2 Jan 2027

- When several things are said over a foe in the same breath, a hit, a burn and "Burning hotter", they keep clear of each other. They used to start apart and then drift across one another.

To try: set something alight with two fire skills on and watch the numbers over it. Each should be readable, on the Duo's outer screen too.

## 0.43 · Two ways round the Sexton · 2 Jan 2027

- Shortcut gets him out of Sized You Up. Buried to the neck, he goes down instead of up, and comes out under the Sexton.
- A Miracle cheats the tenth bell once a fight. He gets up, all ten candles are lit again, and the next tenth bell ends him, even if Miracle is ready again.
- The Sexton's hints name both, and the boss button says "Ten Bells answered" or "Sized You Up answered" when he carries the right skill.

To try: take Shortcut to the Sexton at depth 20 and let him be buried. At depth 30, take Miracle and let the bell reach ten.

## 0.42 · Twists for the thirteen · 2 Jan 2027

- Each of the thirteen skills found in the Deeps now has two twists to pick from at its third mark, and a habit at its fifth. The words are Claude's drafts, for George to rewrite.
- Some to start with:
  - Shortcut, Back Door: it answers a red move too. He waits until the blow is nearly there, so it hits bare ground. The boss button counts it as an answer to red.
  - Wake the Neighbours, Light Sleepers: a red move blocked with the lid counts as a knock.
  - Bad Mushroom, We Agreed: seeing double, his next skill goes off a second time at half strength.
  - Jackpot, Hold: a reel that lit on the last pull stays lit for the next one.
  - Miracle, Seen the Other Side: he gets up with his other three skills rested.
- Shortcut no longer breaks a red move by accident when tapped: without Back Door it only breaks violet ones, as its page says.
- The Jackpot's arm comes down to him, and he shakes it by the hand.
- With Second Reading picked, Last Rites also goes off by itself on a burning foe.
- The page for Wake the Neighbours carries the whole line.
- If the Sexton's Sized You Up misses, it no longer buries him.

To try: take a found skill to its third mark and open its page to pick a twist. Back Door against a boss with a red move, and Hold on the Jackpot, are the two that change how a fight is played.

## 0.41 · What the bosses learn further down · 2 Jan 2027

- Each boss learns a trick at depth 20, and swaps an older move for a nastier one at depth 30. No boss has more than three moves.
  - The Sexton. Depth 20, Sized You Up: it buries him to the neck and he can't swing until he blocks or breaks its next big move. Depth 30, Ten Bells: ten candles stand between them, one goes out at every toll, and on the tenth he drops dead. A stagger relights three.
  - The Undertow. Depth 20, High Tide: fires go out and traps hold twice as long, until it is staggered. Depth 30, Backwash: it throws every fire and trap on it back at him. Break it, or cash them in first.
  - The Takings. Depth 20, Repossession: it takes one of his four skills and uses it on him until it is staggered. Depth 30, Compound Interest: every hit he lands adds to a debt, paid back in one red blow. Block it, or use few big hits.
  - The Old Growth. Depth 20, Deep Roots: all his skills come back slower until it is alight. Depth 30, Thick Bark: it grows a plate each time its fire goes out, and small hits knock on the plates and bounce off. Keep it burning, or hit it heavily: a heavy hit breaks a plate away.
- The boss ribbon names the newest trick before the first try where there is room, he is told the hint as the boss appears, the boss's page under Loadouts explains it, and a note over the boss's health says how it stands during the fight.
- Nothing above depth 20 has changed, and every trick ends by itself in time, so a goblin left alone is never stuck.

To try: take a fire set to the Old Growth at depth 20 and then a set with no fire, and see whether the difference feels fair. At depth 30, watch the Sexton's candles and see whether ten tolls is too long or too short.

## 0.40 · Props, coffins and something with teeth · 2 Jan 2027

- The last five skills to find, which makes thirteen across the four Deeps.
- In the Penny Pit:
  - Shortcut, depth 10: as a violet move comes he dives down a hole and comes up under the foe. Breaks the move and staggers.
  - Load-Bearing, depth 20: he wedges a pit prop under the roof, pats it and boots it out. A slab drops on the foe, and a lump more every few seconds for the rest of the fight.
  - Jackpot, depth 30: a one-armed bandit whose arm is a real arm. A reel lights for each of burning, trapped and staggered. All three is his biggest hit, and he puts his thumb up.
- In the Undercroft:
  - Wake the Neighbours, depth 20: he hammers on a coffin lid until hands come up and hold the foe. More hands and a longer hold each time in the same fight.
  - Bigger Fish, depth 30: he rings a dinner bell, and an enormous mouth takes one bite.
- The rumours in the cabinet about these five, and what he says on finding them, are first drafts.

To try: get the foe burning, trapped and staggered at once, then let Jackpot go. Say whether you can tell from the reels what he was missing when it pays less.

## 0.39 · What the Tithe Chapel gives out · 2 Jan 2027

- Three skills to find in the Tithe Chapel. Each is his the first time he gets that deep:
  - Last Rites, depth 10: he opens a holy book far too big for him, reads one line and drops it on the foe's head. Much harder if the foe is trapped.
  - Collection Plate, depth 20: he holds out the plate for five seconds and every hit knocks a coin onto it. Then he hits the foe with the plate, harder for every coin.
  - Miracle, depth 30: the first time he falls he lies there a moment while nothing moves. Then a shaft of light comes down and he gets up, with a halo on a bent wire and bent wings. It then rests for a minute and a half. It only has to be in his four.
- The rumours in the cabinet about these three, and what he says on finding them, are first drafts.

To try: put Miracle in his four and send him somewhere too deep for him. Say whether the moment on the floor is long enough to worry you.

## 0.38 · What grows in the Rootvault · 2 Jan 2027

- Five skills to find in the Rootvault. Each is his the first time he gets that deep:
  - Mild Pepper, depth 3: he eats it, and spits one quick fireball that sets the foe burning.
  - Kindling, depth 5: one more log on a fire that is already going, so it burns longer and hotter.
  - Bad Mushroom, depth 10: heals him, and for five seconds he sees double. So does the foe: there are two of him when he swings.
  - Gone to Seed, depth 20: plants a seed in the foe and waters it. It grows as he lands blows and heals him a little each time, then opens into a great ugly flower and bursts. He bows.
  - Dead Ringer, depth 30: a scarecrow in his coat and ears takes the foe's next two big blows for him.
- Tantrum is now found in the Undercroft, at depth 10. Anyone who has it keeps it.
- The rumours in the cabinet about these five, and what he says on finding them, are first drafts.

To try: reach depth 5 in the Rootvault, put Mild Pepper and Kindling in his four and keep one fire going through a whole boss. Say whether you can see it getting hotter.

## 0.37 · His oddities, on his sack and in his hand · 2 Jan 2027

- The two oddities he has packed hang on the outside of his sack, in fights, at work, in Gloomreach and in the menus. All nine have a shape of their own.
- Skills that come from his gear no longer borrow another skill's picture:
  - Scrying Orb: he holds it up to his eye, then out at the foe.
  - Chapel Candle: he lights the candle and throws that, not a bottle.
  - Cracked Bell: he rings it over his head, where he used to pump the bellows.
  - Jotunn Club: he swings the club itself, and the foe is struck with ice, where he used to drop an anchor.
  - Penny Knuckles: six punches you can count, where he used to headbutt.
  - Nearly a Knight: a run and a hug.
  - Alchemist's Set: a long look through the goggles, where he used to sharpen his weapon.
- Only looks and sounds change. What each skill does is the same.

To try: in the Sack, pack the Cracked Bell and the Chapel Candle, then watch him from behind in a fight until each goes off. Say whether you can tell what is hanging on his sack at a glance.

## 0.36 · What the Penny Pit is owed · 2 Jan 2027

- Three new creeps, which gives the Pit its six, and every Deep has six and a boss for its first 30 depths:
  - Petty Cash, from depth 3: a fat purse that hops. The clasp is its mouth and the tongue is a long receipt. Weak and quick, every bite is harder than the last, and it pays about double.
  - Final Notice, from depth 12: a debt collector with a sealed envelope for a face. Violet, Interest: he stamps and stamps, takes the goblin's health and keeps it. Break it.
  - Temporary Support, from depth 20: big, a mine frame that got up and left with the one piece of roof it was told to look after. Red, Not My Job: it lets go of the roof. Block it.
- Loose Ceiling now turns up from depth 6.
- Final Notice and Temporary Support leave bits for Souvenir: the small print holds a foe, a bit of ceiling staggers.

To try: set the Penny Pit to Stay at depth 20 or deeper, or as deep as you have been there, and watch one of each. Say whether Petty Cash reads as a purse at a glance.

## 0.35 · Two more for the Undercroft · 2 Jan 2027

- Two new creeps, which gives the Undercroft its six:
  - Long Soak, from depth 12: a drowned man who never got out. The most health of any ordinary creep, and the slowest. Red, he throws up his arms and lets go: Belly Flop. Block it.
  - Burial at Sea, from depth 20: big, a coffin walking home on other people's arms, with a shroud for a sail. The lid turns half of every blow until it is staggered, then it falls open, whoever is inside sits up, and everything lands. Red, it drops itself on him.
- Each leaves its own bit for Souvenir: his chain holds a foe, and the lid burns.

To try: set the Undercroft to Stay at depth 20 or deeper, or as deep as you have been there, and watch one of each. Say whether you can tell at a glance when the lid is shut and when it is open.

## 0.34 · The Tithe Chapel's congregation · 2 Jan 2027

- Three new creeps, which gives the Chapel its six:
  - Back Pew, from depth 6: he sat through so many sermons that the pew came up with him. Red, he turns round, backs up, and sits on the goblin. Block it.
  - Evensong, from depth 12: a small chorister with a bowl haircut and one endless note. Violet, the jaw drops and the note comes out. Break it.
  - Grotesque, from depth 20: big, and not a gargoyle. Blades do about half to it, skills and fire do more. Red, it takes off on one wing and comes down where he is standing.
- Each leaves its own bit for Souvenir: a hymn book and a lump of roof stagger, a high note brings his other skills back sooner.

To try: set the Tithe Chapel to Stay at depth 20 or deeper, or as deep as you have been there, and watch one of each. Say which reads least well at a glance, and whether Back Pew sitting down is as funny as it should be.

## 0.33 · The last four agreed skills, and skills learnt by doing · 2 Jan 2027

- Pass It On is a habit in the Arsonist drawer, one point, after Long Fuse: a foe that dies burning hands its fire to the next one, while that drawer is open.
- Also On Fire (Arsonist, from setting a hundred foes alight): he burns for 10 seconds and slowly loses health. His swings burn, and whatever hits him catches fire.
- Put It Out (Arsonist, from gathering twenty times at Tallow Quay): smothers the flames. The smoke makes the foe's next two attacks miss.
- Everything Burns (Arsonist, from winning with the rat, the glue and a fire all going): lights the rat, the glue, the kettle and the nails.
- Skills are found and habits are bought. The eight skills points used to buy now each ask for a deed, written on the card: Pocket Sand, Lean On It, Last Straw, Timber, Round and Round, Standing Very Still, Tripwire and Glue Pot.
- Any of those eight he has bought already stays his, and the points come back to spend on habits.

To try: open your own save and see that every skill is still there, with points to spend. Then buy Pass It On, keep the Arsonist drawer open, finish a burning creep, and watch the next one arrive burning. Use Put It Out on a burning boss and count the misses.

## 0.32 · Eight more skills: bottles, contraptions and charges · 2 Jan 2027

- Glue Pot (Alchemy, bought with points): holds the foe for 4 seconds. The next hit sticks, and lands a second time when the glue gives.
- Bad Eggs (Alchemy, from beating The Canary twenty times): a big move takes twice as long to wind up through the smell. On a burning foe they go off.
- Wrong Bottle (Alchemy, from throwing three kinds in one fight): throws any bottle there is, then another a second later, even ones he cannot make yet.
- Swig (Alchemy, from throwing fifty bottles): drinks whatever he threw last. Fire is breathed, glue means nothing can knock him about, eggs are a burp that staggers.
- Kettle (Tinkering, from cooking ten suppers): boils behind him, from one foe to the next, and the longer it is left the bigger the bang. Twice as fast if the foe is on fire.
- Loose Screw (Tinkering, from having two contraptions out at once): kicks whatever he has built, and it all goes off together.
- Run-Up (Bare-knuckle, found at Penny Pit 5): hits harder the longer the foe has been trapped or staggered.
- Next, Please (Bare-knuckle, from finishing ten foes with Headbutt): a finishing charge knocks the body down the road into the next foe, which starts hurt and staggered.
- Each has its two twists at the third mark and a habit at the fifth. His own movements for them are borrowed from other skills.
- Only the four Arsonist skills are still to come from the list agreed on 31 December.

To try: throw Glue Pot and follow it with Headbutt, and watch for the second hit when the glue gives. Put Lit Bottle and Bad Eggs together. Finish a creep with Next, Please and say whether you can follow where the body goes. Leave the Kettle to boil in a boss fight and say whether you can tell when it is ready.

## 0.31 · The Rootvault has creeps of its own · 2 Jan 2027

- Five new creeps, built from the sketches, each on a body from the library:
  - Button, from the first depth: a small mushroom in a large tantrum. Harmless to begin with, and hits harder the longer it goes on.
  - Side Salad, from depth 3: a flytrap served in its own bowl. It heals by half of what it bites.
  - Straw Man, from depth 6: blades do about half to him, and fire and other skills do more. His crow sits on his hat and leaves whenever anything happens.
  - Ripe, from depth 12: a blue cheese that eats with the gap somebody left. Slow and hard to get through. Beating it heals him.
  - Dragon Fruit, from depth 20: big. Red, it spins right round and brings its tail across him. Violet, it spits its pips at him until he breaks it.
- Loose Ceiling and The Canary have gone home to the Penny Pit, so no creep lives in two Deeps.
- Foes lists creeps that only turn up further down.
- Breaking Dragon Fruit's violet move leaves a scorched scale for Souvenir, the kind that burns.

To try: set the Rootvault to Stay at depth 20 or deeper, or as deep as you have been there, and watch one of each. Say which reads least well at a glance, and whether Dragon Fruit's spin is too much or not enough.

## 0.30 · Places and Foes have pictures · 2 Jan 2027

- Every place he fights in has a picture on its card in Places, taken from the place itself the first time he fights there after this version, and again each visit. A new place gets one with no work.
- Every foe and boss he has beaten has its portrait in Foes, drawn from its own model. Those he has not met stay dark.
- The portraits are fetched the first time Foes is opened, so the game itself is no heavier.
- Repair, menus on the Mac: a page no longer shows through between the four tabs as it scrolls under them, the gold frame of a skill at its tenth mark no longer covers the skill's name, and a drawer's "new" or "Ready" tag no longer sits on the line beside it.
- In Places, the four he fights in are headed "The Deeps".

To try: fight in each place for a few seconds, then open Places. Look at Roads for the pictures and Foes for the portraits, on the Mac and on the Duo's outer screen. On the Mac, scroll any menu page and watch the tabs at the bottom.

## 0.29 · What he wears is what you see · 2 Jan 2027

- All six sets of clothes show on him, hat and all, in fights, at work, in Gloomreach, in his portrait and in the Sack: the Merchant's red tailcoat and top hat, the Watchman's blue coat and helmet, Nearly a Knight's bucket, breastplate and nails, the Cook's apron and tall hat, the Alchemist's violet robe and goggles, and Nothing Much, which is a leaf.
- All ten weapons show in his hands. The Jotunn Fingernail Club is a fingernail at last, Penny Knuckles are on both fists, and so are the Grubby Wraps.
- The gold shoulders, breastplate, fur and crown he earns by levelling belong to the Merchant's set, and come off when he puts on another. The sack, the lantern and the gold on his arms stay.
- The pictures of the sets in the Sack match what he wears.
- His bigger forms keep their own look.

To try: open the Sack, put on a different set and hold a different weapon, then close it and watch him fight.

## 0.28 · Five new skills · 2 Jan 2027

- Rusty Nail (Armed, his from the start): a quick jab that leaves a nail in the foe, up to five. Headbutt, Timber, Low Blow, Last Straw and Souvenir drive them all in at once.
- Low Blow (Armed, taught by hitting foes ten times as they wind up a big move): lands three times as hard on a foe winding up, red or violet, and does not stop the move. It starts on the rule that waits for a big move.
- Souvenir (Armed, taught by blocking ten big moves): after a block he snaps a bit off the foe and hits it with it. The bit is one of four kinds. Heavy staggers, hooked traps, dry sets alight, shiny brings his other skills back sooner.
- Last Straw (Armed): breaks his weapon over the foe for one very big hit and sets off the weapon's own skill. For 8 seconds his swings are feeble and his Scrapping skills rest twice as fast.
- The four Armed ones need a one-handed weapon in his hand, so they do nothing beside the Sexton's Spade.
- Wind-Up Rat (Tinkering, his from the start): a clockwork rat that bites once a second. Every other skill he uses winds it further.
- Each of the five has its two twists at the third mark and a habit at the fifth.
- The rat sits at the foe's foot with its key turning, the nails stand in the foe until something drives them in, and the bit he snaps off flies to his hand and back. His own movements for the five are still borrowed from other skills.
- No skill already in the game has changed. With more skills to pick from, the share of hands of four that get through depth 10 is about 2 in 100 where the check asked for 3, and 19 in 100 at depth 5. The check now asks for 2.

To try: put Rusty Nail and Headbutt in his four and watch the number when Headbutt lands on five nails. Fight the Sexton with Pot Lid, Low Blow and Souvenir, and say whether you can tell when Low Blow lands on the wind-up and what the spade edge did. Use Last Straw with the Sock of Pennies and see if the feeble 8 seconds feel like a fair price.

## 0.27.1 · Each creep lives in one Deep · 2 Jan 2027

- Blocked Drain and Leading Light stay in the Undercroft, Holy Water stays in the Tithe Chapel, and Old Bones now lives only in the Rootvault.
- Loose Ceiling and The Canary, who belong to the Penny Pit, are still visiting the Rootvault. They go home when its own new creeps move in.
- Doctor Marrow's first errand asks for ten Last Bells, since Old Bones is no longer near by when he asks. Anything already counted towards it still counts.
- The Bag of Skulls still comes from Old Bones, so it is now found in the Rootvault.

To try: go a few depths down in each place. Say if any creep still feels as if it wandered in from somewhere else, and whether the Chapel is quicker or duller without Old Bones.

## 0.27 · The game says what to do next · 2 Jan 2027

- The ribbon under his skills used to speak only after a loss. Now it also says, one thing at a time: points he could spend, a weapon he can mend now, an oddity he owns with room in his sack for it, and notes enough to better a slot. Pressing it goes to the place.
- The page that greets you after time away ends with the same line.
- An oddity he finds or buys goes straight into an empty place in his sack. It still shows as new.
- The boss's ribbon says which big moves it has, red or violet, and whether his four answer each as he stands, before the first try.

To try: open a save that has been left a while and do only what the ribbon says. See whether it nags, and whether "Violet unanswered" on the boss ribbon is clear enough to act on.

## 0.26 · Menus get the whole screen where it is short · 2 Jan 2027

- On a closed Duo or a small phone, an open menu now covers his health and gold as well, right to the top. The way back to the fight is still the left corner of the strip. On a closed Duo in Chrome the page itself goes from 206 points of 532 to 355.
- There, his four rest as one row of medals with his power beside them. The moment he is placing a skill or has changed one, the belt opens out again with the names, "was Headbutt" and Undo.
- There, a drawer or any page below the first leaves out the painting, since the ribbon in the strip already names it. Its line stays.
- Repair, Duo's outer screen opened from the home screen: his skills no longer run under the Goblin tab, the strip across a menu no longer lies over itself (the way back to the fight is the gold arrow alone there), drawers go one to a row so no name is cut, and a skill's name is called out over the spare gear, not under it.
- Tall phones and the Mac look as they did.

To try: on the closed Duo, look at the fight, then open Goblin, then a drawer, and swap a skill. Say where anything still lies over anything else. See whether one row of medals is enough to know his four by, and whether you miss his health while in a menu.

## 0.25 · The fight shows what his four are doing · 2 Jan 2027

- A resting skill keeps its picture. The shade lifts off it as it readies, and the seconds stand small at its corner, where a big number used to cover it.
- Each skill in the fight sits on the same plate as in the cabinet: a square sets something up, a diamond cashes it in, a shield answers a big move, an octagon keeps him going.
- Under the foe's health the states it is in are named for as long as they last: Burning, Trapped, Staggered, Sharpened. They are the same gold seals as in the cabinet.
- A skill wears a gold ring while the foe is in a state it cashes in on, so Headbutt lights up when the foe staggers and Patched Bellows when it burns.
- An ordinary foe's name is small now. The great lettering is for a boss as it steps in, and after a few seconds its name settles too, so nothing lies across the two of them on a short screen.
- Put right: in the Sack, under Still out there, a thing won from a foe is listed under one place only, so the counts are true. Under Foes, a foe that has given up its thing says so and stops counting.
- No rule, number or skill has changed.

To try: watch a boss fight without opening a menu and say which skill he is waiting on and why. Look for the gold ring on Headbutt the moment "Staggered" appears under the foe's health. On the closed Duo, check that the foe's name no longer covers him or the foe.

## 0.24 · A belt, two levels, and skills that grow · 1 Jan 2027

- His four skills are now on a belt along the bottom of every Goblin page, with their names, his power and what he carries. Swap from either end: press a skill and then a slot, or a slot and then a skill. A changed slot says what it held when you came in, and one Undo puts everything back.
- The cabinet is two levels deep and no more: the cabinet, then a drawer. The drawer's name hangs as a ribbon beside the way back. A skill opens where it lies and says everything about itself there.
- "Goes with" pages are gone. Skills wear seals instead: leaves burning, wants staggered, stops red. A seal is gold when something on his belt answers it. Pressing one gathers everything that shares it on the page you are on, and Done puts the page back.
- Every skill is one of four kinds, and the plate behind its medal shows which: a square sets something up, a diamond cashes it in, a shield answers a big move, an octagon keeps him going.
- Each folder has a shelf of skills and a shelf of habits (what were called passives).
- He keeps two drawers open. Habits only work in an open drawer. Skills work whatever drawer they came from. Old saves start with the two drawers he put the most points in.
- A skill grows on its own card. Mark 3 is its twist, mark 5 teaches it a habit of its own, mark 10 gilds its medal. The nine habits that only bettered one skill (Not Fair, Bad Mood and the rest) are now that skill's fifth mark, so the point spent on each comes back.
- Patched Bellows, Quick Stitches, Jaw Trap and Tantrum are no longer taught by levels. They are found at a depth: Chapel 3, Undercroft 3, Penny Pit 3 and Rootvault 10. Anyone who had them by level keeps them.
- What is still to be found shows as a sealed card in its folder: only where it is, and a rumour. Pin one and it sits on the first page of the cabinet. The rumours are drafts for George to rewrite.
- Not in yet: new skills for depths 20 and 30 (to be written with George), and the gold frame in the fight itself.

To try: open Goblin and press one of his four on the belt, then put something else there and look for "was" and Undo. Open a drawer, press a skill, press one of its seals. Shut a drawer and watch its habits go to sleep. On the closed Duo, check the belt still shows names and a row of drawers is in sight.
## 0.23.1 · Quicker to open, fewer stops · 1 Jan 2027

- The game opens sooner the first time, and Gloomreach a little sooner too. The colours and lights of everything are made ready side by side while the loading page is up, where they used to be made one after another.
- The short stops in the first minute of play are gone or far smaller. They came when something was drawn for the first time, and when the job places were made ready behind the scenes.
- A skill's name on its ribbon no longer slows a fight down each time it unrolls.
- It looks and plays the same.

To try: open the game in a private window, where nothing is remembered from before, and see how long the green page stays. Then watch a few fights and look for stutters as the ribbons come in.

## 0.23 · Depth in every place · 1 Jan 2027

- The Tithe Chapel, Drowned Undercroft, Penny Pit and Rootvault are now four equal places, each with a depth of its own that never ends. Winning fights takes him deeper. Every depth is tougher and pays better.
- Each place's boss waits at depth 5, at 10, and at every ten after. He has to beat it to go further, and losing to it still costs nothing. The first win over a place's boss opens the next place.
- Places has one switch for each place. Push goes deeper. Stay repeats any depth he has reached, all night if you like.
- If an ordinary foe beats him while he pushes, he goes up one depth and stays there. A ribbon offers to push on.
- New neighbours turn up at depth 12 and depth 25, from the foes there are today. No new creeps yet.
- Your save keeps everything. Each place starts at the depth of the deepest room you had reached there.
- The Hobgoblin is now won by beating all four bosses, and the Fomorelin by beating all four at depth 30. A form you have is yours to keep.

To try: open Places, send him somewhere he has not been for a while, and push until its boss is ready. Then set another place to Stay at a depth you pick, and leave him there overnight.

## 0.22.3 · Six small repairs · 1 Jan 2027

- A new skill goes into an empty slot by itself, and the game says so. It never moves one you chose.
- The second step of a skill slot now helps against bosses too: the first rest in every fight is half as long. The Eel Omelette does more: after its first use in a fight, each skill is ready again at once.
- The bars beside Power now mean something. A full bar is enough for the boss ahead, so they drop when a new boss is waiting and fill as he gets stronger.
- The "Still alive" page lists the skills he learnt while you were away.
- The line about his new looks no longer sounds as if he had put on his oddities, and an empty oddity place no longer shows a boot.

To try: take a skill out of one slot, play until he learns a new one, and see it go in by itself. Then open Goblin, Loadouts, and look at the bars beside Power.

## 0.22.2 · Eggs in the nest · 1 Jan 2027

- In the Loft the canary's eggs sit inside the nest, where they used to poke out through the front of it. The egg he digs for comes up through a hollow in the straw, and no longer shows through the beam first.

To try: Jobs, Gather, The Loft, and look at the three eggs under the canary, then at the one he digs out.

## 0.22.1 · The Sexton's shovel · 1 Jan 2027

- The Sexton holds his shovel in both hands, and they stay closed round the handle through the whole swing. Before, the handle went through his palm and his other hand did nothing.
- He swings it properly: up over his head, then down hard. His big "Dig" blow now bites into the ground. Between blows he leans on it with both hands.
- His sleeves hang down when he lifts his arms, his leg no longer shows through the robe, and he picks the shovel up with him when he rises.
- How hard and how often he hits has not changed.

To try: challenge the Sexton and watch his hands on an ordinary blow, then wait for the ring on the ground and the big one.

## 0.22 · A new Hobgoblin · 1 Jan 2027

- The Hobgoblin has a new body: narrow bare shoulders, strong arms, a belly in rolls, huge thighs and broad bare feet with claws. He gets wider all the way down.
- He stands with his weight over his feet, and brings the cleaver straight up before a heavy chop.
- His four skills and how hard he hits have not changed.

To try: open Goblin, choose the Hobgoblin under His form, and tap the medal when it is full. Watch the chop, the belly, the stamp and the sit.

## 0.21 · Three ways to gather · 1 Jan 2027

- He no longer fishes for everything. On the Top Shelf he forages: down on his knees in the moss with both hands, sniffing things and throwing them away, until a mushroom comes up. In the Loft he roots an egg out of the edge of the nest the same way, so "Egg fishing" is now "Pinching eggs". Tallow Quay is still fishing.
- Cooking is redone. He stirs the pot with one long ladle and a hand on the rim, and now and then stops to taste it and think about it. Nothing goes through the pot or through him.
- The name of a job no longer gets cut off or runs into the line under it.
- When you come back, the page says what he was really doing, not "Fishing" for everywhere he gathers.
- Hunting with a bow is made and waiting for somewhere to hunt.

To try: Jobs, Gather, Top Shelf, and watch one whole haul. Then The Loft, then cook a supper and wait for him to taste it.

## 0.20.3 · Bosses step in without a hitch · 1 Jan 2027

- The game no longer stops for the best part of a second on an older phone as a boss arrives. His body is put together bit by bit while he is still a few rooms off.

To try: fight any boss, and watch the moment he steps in.

## 0.20.2 · A quicker start · 1 Jan 2027

- The game opens about half a second sooner on an older phone. His portraits are painted while the page is turning, instead of before it.

To try: close the game and open it again, and check his portrait is there, top left, once the page has turned.

## 0.20.1 · What the critiques left alone · 1 Jan 2027

- The Takings is covered in coins again. They had turned into a tangle of rings.
- Blocked Drain has one skin colour that darkens underneath, in place of spots all over.
- The Sexton's robe hangs in a few heavy folds instead of even stripes.
- The Old Growth has lighter bark, and every boss has a quieter room behind it, so they all stand out.
- The Hobgoblin and the Fomorelin get a quieter room behind them too. The Fomorelin was hard to pick out in Penny Pit.
- The pink glow far off in Penny Pit is gone. What is left is small and amber.

To try: start a boss fight in Penny Pit, then walk the road there and look past him.

## 0.20 · Once upon a time · 1 Jan 2027

- The game opens on a storybook page instead of a blank one: he walks past crooked houses with his sack while seven lamps are lit, one by one, and then the page turns to the road.
- Going into Gloomreach has its own page, by night, which turns in and turns away again.
- The wait for Gloomreach is shorter by a third again.

To try: close the game and open it again, then go to Places and into Gloomreach.

## 0.19 · One search · 1 Jan 2027

- There is one search. The glass in the top right corner of all four menus finds skills, things, foes and places together, and pressing one takes you to it. The two old Finds, under Goblin and Sack, are gone.
- Repair has a collection of its own. Every weapon that comes home broken has something inside it that its last owner left there, and mending it gets it out. There are six so far. The weapons themselves are only in the Sack.
- On the closed Duo the Goblin page shows two rows of drawers at once, not one. Opened from the home screen, the pages inside Jobs now use the whole width.

To try: press the glass and type "hook" or "burn", then open Jobs, Repair, Collection. Mend something if there is anything broken.

## 0.18 · A bigger Fomorelin · 1 Jan 2027

- The Fomorelin has a new body, built on the same skeletons as the creeps. He is broader and heavier, and he walks with his feet planted, one and then the other.
- A foe he lifts stays in his hands all the way down.
- Both of his shapes, the Hobgoblin and the Fomorelin, are made before you need them, so turning into one no longer stops the game on a phone.
- The Hobgoblin looks as he did. His new body is still being worked on.

To try: choose the Fomorelin under His form, start a fight, tap the medal when it is full, and watch him walk, punch, and lift a foe over his head.

## 0.17 · No more freezing · 1 Jan 2027

- The game no longer stands still when a new creep or boss turns up. On an older phone that could last two to six seconds, in the middle of a fight.
- Going into Gloomreach takes less than half as long.
- Menus open sooner the first time.
- The road draws only what you can see, so a phone has less to do.
- Choosing a twist sounds like writing again, and buying in Gloomreach sounds like coins.
- Code and styles that nothing used are gone. Nothing should look different.

To try: start the game afresh and fight through a room or two up to a boss, then open all four menus and go into Gloomreach. Tell me about any moment where it still hangs.

## 0.16 · A place for everything · 1 Jan 2027

- The storybook is on every menu: each page opens with a painted picture, its name on a ribbon, and him in his moon or a medal in a turning sun. Pages inside menus have the wheel, stars and vines behind them too.
- Every page has the same top at the same height: the way back in the left corner, then the picture. Scroll down and the strip says the page's name instead.
- Everything is filed once. His gear is only in the Sack. The foes he has met moved from Jobs to Places, beside the roads he meets them on.
- Jobs shows his grub and scrap at the top.
- A boss's page has a button that starts the fight when that boss is waiting.
- The message after being away is made of the same pieces.

To try: open all four menus one after another, go into a drawer, a weapon and a job, and look for Foes under Places.

## 0.15 · One storybook · 1 Jan 2027

- Every menu is now built from one set of pieces: Goblin, Sack, Jobs, Places, every page inside them, the shops and talk in Gloomreach, and the volume.
- Menus unroll when they open. Going into something zooms in, and going back zooms out, the same way everywhere.
- On phones, every job's page starts higher and shows more.
- He and his foes stand out from what is behind them in every place, most of all in the job rooms and boss fights.
- The version number is at the foot of the volume slip.

To try: open Goblin, Sack, Jobs and Places one after another and go a page deeper in each, then watch him fish, mend something at the bench and fight a boss.

## 0.14 · One source for everything · 1 Jan 2027

- Every item comes from one place only: a shop, a region's foes, a boss or a job.
- Eight new skills, for two-handed weapons and fists.
- The Hobgoblin and the Fomorelin are won from the bosses of rooms 20 and 60.
- Skill slots improve in three steps, paid in study notes.
- After a lost boss fight, the ribbon offers what was missing.
- Doctor Marrow in Gloomreach has the first errand.

Merged as `fd8350d` (pull request 52).

## 0.13 · Soft shade · 1 Jan 2027

- Painted shade where things meet the ground, the walls and each other, in every place.

Merged as `20b6edc` (51).

## 0.12 · One game again · 31 Dec 2026

- The filing cabinet, the gear row, deeper jobs, both forms and the walk through Gloomreach, joined into one version.

Merged as `224b46d` (41, 45, 49, 50).

## 0.11 · Paid in Full · 31 Dec 2026

- Every won fight ends with something out of the sack: No Refunds for a creep, Paid in Full for a boss.

Merged as `005d38b` (48).

## 0.10 · Music, and a choice of where to fight · 31 Dec 2026

- An orchestral score and sound effects.
- He can go back to fight in any place whose boss has fallen, and progress is paced so that it never stops.
- Roofed roads, a red coat, blows that land, seven better creeps, and gear upgrades that show on him.
- The Takings and The Old Growth have tricks of their own.

Merged between `fe8d0db` and `38d2666` (37 to 40, 42, 46).

## 0.9 · The storybook look · 31 Dec 2026

- The storybook interface, after a few hours of a one-colour one.
- Clear distance instead of fog, and a messy road that holds still.
- His even, toothy smile.

Merged between `4ceb750` and `46f8b6b` (31, 33 to 36).

## 0.8 · Clearer fights · 30 Dec 2026

- A colour for each effect, fighters that stand out from the ground, clearer backgrounds.
- His new face.

Merged between `a15be73` and `9b1aa67` (21 to 30, 32).

## 0.7 · After the first two playtests · 30 Dec 2026

- Haze back, a new tinkering room, gothic pixel numbers.
- Creeps that no longer stutter, bigger flat panels on the goblin, a prettier cleaver.

Merged between `7d56c08` and `3f6bc31` (13 to 20).

## 0.6 · The finished prototype · 30 Dec 2026

- The new goblin, fifteen creeps on shared skeletons, the whole game through the pixel lens, combat numbers and the Sack.

Merged between `ec4a023` and `0b01f96` (4, 7, 9 to 12).

## 0.5 · Skills you can read · 30 Dec 2026

- Slower, clearer skills, six reworked foes, and pixel sparks and paint.

Merged between `80811c1` and `1c16e68` (3, 5, 6, 8).

## 0.4 · The new underground · 30 Dec 2026

- Rebuilt scenery, new foes and effects, a looser Merchant, a boss button with a place of its own, and layouts for the Duo.

Merged between `7cd8bfa` and `7a9d522` (1, 2).

## 0.3 · Four jobs · 30 Dec 2026

- Fight, forage, dig and tinker. Skills improve with use and earn a twist. One list of skills, no relics.

Made between `5791084` and `4459bd1`.

## 0.2 · Underdeep · 30 Dec 2026

- The name, the Merchant, and a road that goes underground region by region.

Made between `c15f614` and `d3bbdd2`.

## 0.1 · Lantern Road · 30 Dec 2026

- The first playable slice.

Made as `0f76727`.
