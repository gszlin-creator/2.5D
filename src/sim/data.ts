import { wins } from './creeps';
/** Static game data. No DOM and no three.js in src/sim, so a server can run the same code. */

export type SkillId = 'bonk' | 'kindle' | 'guard' | 'gale' | 'snack' | 'sand' | 'frost' | 'frenzy'
  | 'coals' | 'skulls' | 'sharpen' | 'bite' | 'anchor' | 'rummage' | 'grave' | 'reel' | 'change'
  | 'lean' | 'timber' | 'spin' | 'stuck' | 'slaps' | 'still' | 'drink' | 'wire'
  | 'pepper' | 'log' | 'hole' | 'rites' | 'shroom' | 'knock' | 'prop' | 'seed' | 'plate' | 'ringer' | 'miracle' | 'bigger' | 'jackpot'
  | 'nail' | 'low' | 'keep' | 'straw' | 'rat' | 'glue' | 'eggs' | 'wrong' | 'swig' | 'kettle' | 'screw' | 'run' | 'next' | 'alight' | 'douse' | 'blaze';

/** When the Merchant may use a skill on his own. Every skill rests on its own clock. */
export type Rule = 'ready' | 'counter' | 'burning' | 'stagger' | 'trapped' | 'hurt';
export const RULES: Record<Rule, string> = {
  ready: 'As soon as ready',
  counter: 'When the foe casts',
  burning: 'While the foe burns',
  stagger: 'While the foe staggers',
  trapped: 'While the foe is trapped',
  hurt: 'Below half health',
};

export interface Skill {
  id: SkillId;
  name: string;
  /** Level at which he learns it, or the foe that teaches it by losing, and what he says about that. */
  unlock: number;
  from?: FoeId;
  /** How many wins over that foe it takes. One, if not said. */
  wins?: number;
  said?: string;
  /** It comes with a weapon, and is his only while he holds it. */
  arm?: WeaponId;
  /** The card in the cabinet that teaches it, for a point. `unlock` is then only when it used to come by itself. */
  card?: string;
  /** It is his once he has done this. */
  deed?: string;
  /** It is found in a place, on reaching this depth, or at a landing on beating the boss there. `was` is the level that used to bring it, for saves from then. */
  at?: { place: RegionId; depth: number };
  was?: number;
  /** What is said about it before it is his. It never names the skill or says what it does. Drafts. */
  rumour?: string;
  /** Seconds. */
  cd: number;
  cast: number;
  power: 'blade' | 'lantern' | 'none';
  /** Everything he does is one of these. */
  kind: 'Brawling' | 'Armed' | 'Tinkering' | 'Throwing';
  rules: Rule[];
  text: string;
  /** What the Merchant has to say about it. Never carries a rule. */
  quip: string;
}

export const SKILLS: Record<SkillId, Skill> = {
  bonk: { id: 'bonk', name: 'Headbutt', unlock: 1, cd: 7, cast: 0.8, power: 'blade', kind: 'Brawling', rules: ['ready', 'stagger'], text: 'A run-up and a forehead. Hits twice as hard on a staggered foe.', quip: 'Mine is thicker. We checked.' },
  kindle: { id: 'kindle', name: 'Lit Bottle', unlock: 1, cd: 9, cast: 0.4, power: 'lantern', kind: 'Throwing', rules: ['ready', 'stagger'], text: 'Throws burning lamp oil. The foe burns for 6 seconds.', quip: 'Waste of a good bottle.' },
  guard: { id: 'guard', name: 'Pot Lid', unlock: 2, cd: 8, cast: 0, power: 'none', kind: 'Brawling', rules: ['counter', 'ready'], text: 'Blocks for a moment. Block a red cast to stagger the foe.', quip: 'Dented by experts.' },
  gale: { id: 'gale', name: 'Patched Bellows', unlock: 0, was: 3, at: { place: 'chapel', depth: 3 }, rumour: 'The organ has not played in years. Something in there still pumps.', said: 'It wheezes. So do I.', cd: 10, cast: 0.4, power: 'lantern', kind: 'Tinkering', rules: ['burning', 'ready', 'stagger'], text: 'Pumps the flames. Bursts any burn into one big flare.', quip: 'Fire is shy. Encourage it.' },
  snack: { id: 'snack', name: 'Quick Stitches', unlock: 0, was: 4, at: { place: 'undercroft', depth: 3 }, rumour: 'A surgeon went down with the ferry. They say his bag still floats about, sewn shut.', said: 'Good thread. Shame about the surgeon.', cd: 17, cast: 0.6, power: 'none', kind: 'Tinkering', rules: ['hurt', 'ready'], text: 'Heals a fifth of your health.', quip: 'Most of me is original.' },
  sand: { id: 'sand', name: 'Pocket Sand', unlock: 5, card: 'pocket-sand', said: 'The good sand. From the quay.', cd: 11, cast: 0, power: 'blade', kind: 'Throwing', rules: ['counter', 'ready'], text: 'Breaks a violet cast and staggers the foe. Its next hit does 60% less.', quip: 'Locally sourced.' },
  frost: { id: 'frost', name: 'Jaw Trap', unlock: 0, was: 10, at: { place: 'pit', depth: 3 }, rumour: 'The toll men left something in the dark for whoever did not pay.', said: 'It nearly had me. Now it has a job.', cd: 14, cast: 0.6, power: 'lantern', kind: 'Throwing', rules: ['ready', 'counter', 'stagger'], text: 'Traps the foe for 5 seconds. Everything it does is 40% slower.', quip: 'Came with a foot. Kept the foot.' },
  frenzy: { id: 'frenzy', name: 'Tantrum', unlock: 0, was: 16, at: { place: 'undercroft', depth: 10 }, rumour: 'Something down in the wet has been screaming at the tide for years. The tide has started to listen.', said: 'The water would not move. I made my point anyway.', cd: 20, cast: 0.3, power: 'none', kind: 'Brawling', rules: ['ready', 'stagger', 'burning'], text: 'Swing, cast and recover 40% faster for 6 seconds.', quip: 'Unbecoming, they said. Then they ran.' },

  // Learnt by beating a foe. Each one is there for what it does to the others, never as a bigger version of them.
  coals: { id: 'coals', name: 'Hot Coals', unlock: 0, from: 'cutpurse', wins: 8, rumour: 'Candle Ends never burn down. Somebody should ask them how.', said: 'It was not using all of them.', cd: 13, cast: 0.5, power: 'lantern', kind: 'Throwing', rules: ['burning', 'ready', 'stagger'], text: 'Doubles a burn that is already going and starts its time again. Does little on its own.', quip: 'Best served on something already on fire.' },
  skulls: { id: 'skulls', name: 'Skull Toss', unlock: 0, from: 'knucklebone', wins: 40, said: 'It had spares.', cd: 11, cast: 0.6, power: 'blade', kind: 'Throwing', rules: ['trapped', 'ready', 'stagger'], text: 'Throws three skulls. Hits twice as hard on a trapped foe.', quip: 'Previous owners unlikely to contest it.' },
  sharpen: { id: 'sharpen', name: 'Sharpen', unlock: 0, from: 'watchman', rumour: 'His spade has never needed a second go.', said: 'Very sharp, for a spade.', cd: 12, cast: 0.7, power: 'none', kind: 'Tinkering', rules: ['ready', 'stagger', 'burning', 'trapped'], text: 'The next skill that does damage hits twice as hard.', quip: 'I also do headbutts.' },
  bite: { id: 'bite', name: 'Bite', unlock: 0, from: 'leechling', wins: 120, rumour: 'Leechlings never go hungry. Watch one eat, from a distance.', said: 'Learnt from a professional.', cd: 12, cast: 0.4, power: 'blade', kind: 'Brawling', rules: ['ready', 'burning', 'hurt', 'stagger'], text: 'Heals half the damage it does. Heals twice as much from a burning foe.', quip: 'Better cooked.' },
  anchor: { id: 'anchor', name: 'Throw Anchor', unlock: 0, from: 'crab', wins: 300, said: 'Heavy. Good.', cd: 17, cast: 0.8, power: 'blade', kind: 'Throwing', rules: ['ready', 'stagger'], text: 'Goes straight through shells and holds back the foe’s next big move by 4 seconds.', quip: 'The boat was not using it.' },
  rummage: { id: 'rummage', name: 'Rummage', unlock: 0, from: 'ferryman', rumour: 'It swallows whatever tries to cross, and all of it is still in there.', said: 'You should see what it had swallowed.', cd: 16, cast: 0.8, power: 'none', kind: 'Tinkering', rules: ['ready', 'stagger', 'hurt'], text: 'Turns out the sack. Your other skills are ready 6 seconds sooner.', quip: 'It is all in there. That is the problem.' },

  // Each belongs to a weapon and is his only while he holds it.
  grave: { id: 'grave', name: 'Shallow Grave', unlock: 0, arm: 'spade', cd: 16, cast: 0.7, power: 'blade', kind: 'Tinkering', rules: ['ready', 'stagger', 'trapped'], text: 'Digs a hole under the foe. The next Heavy Throw hits twice as hard.', quip: 'Measured by eye.' },
  reel: { id: 'reel', name: 'Reel In', unlock: 0, arm: 'hook', cd: 15, cast: 0.5, power: 'blade', kind: 'Brawling', rules: ['ready', 'burning', 'trapped'], text: 'Hits, and drags the foe’s next big move forward to right now. He waits until your answer to it is rested.', quip: 'I would like to get this over with.' },
  change: { id: 'change', name: 'Loose Change', unlock: 0, arm: 'sock', cd: 12, cast: 0.4, power: 'blade', kind: 'Brawling', rules: ['ready', 'stagger'], text: 'Hits harder for every swing since the last time, up to six, and always counts three more than he made.', quip: 'It adds up.' },

  // For two-handed weapons. The weapon swings the goblin.
  lean: { id: 'lean', name: 'Lean On It', unlock: 0, card: 'lean-on-it', said: 'It is a shield if I stand behind it.', cd: 9, cast: 0, power: 'none', kind: 'Armed', rules: ['counter', 'ready'], text: 'Blocks for a moment, a red cast included. His next swing hits four times as hard.', quip: 'I am not hiding. I am resting.' },
  timber: { id: 'timber', name: 'Timber', unlock: 0, card: 'timber', said: 'Up is easy. Down does itself.', cd: 12, cast: 1.5, power: 'blade', kind: 'Armed', rules: ['ready', 'stagger', 'trapped'], text: 'A slow, enormous overhead blow. On a trapped or staggered foe it lands at once.', quip: 'Mind your everything.' },
  spin: { id: 'spin', name: 'Round and Round', unlock: 0, card: 'round-and-round', said: 'It wanted to go round. I went with it.', cd: 14, cast: 1, power: 'blade', kind: 'Armed', rules: ['ready', 'stagger', 'trapped'], text: 'Spins, and every turn hits harder. Then he is dizzy for 2 seconds.', quip: 'I would like to get off.' },
  stuck: { id: 'stuck', name: 'It’s Stuck', unlock: 0, deed: 'Hit a foe in a shell ten times', said: 'It went in. It did not come out.', cd: 18, cast: 0.5, power: 'blade', kind: 'Armed', rules: ['ready', 'stagger', 'trapped'], text: 'Leaves his weapon in the foe for 6 seconds. No swings, but his other skills hit half as hard again. Then he wrenches it out.', quip: 'It was like that when I got here.' },

  // For fists, or for anyone having a bad night.
  slaps: { id: 'slaps', name: 'The Five Slaps', unlock: 0, deed: 'Doctor Marrow’s manual', said: 'Page six is still missing.', cd: 1.8, cast: 0.2, power: 'blade', kind: 'Brawling', rules: ['ready', 'stagger', 'trapped'], text: 'Each use is the next slap in the set, and the fifth is enormous. A big move from the foe starts him over.', quip: 'Page six is missing.' },
  still: { id: 'still', name: 'Standing Very Still', unlock: 0, card: 'standing-very-still', said: 'Nothing happened. Perfectly.', cd: 16, cast: 3, power: 'none', kind: 'Brawling', rules: ['ready', 'stagger', 'trapped'], text: 'Does nothing for 3 seconds. The next skill then happens twice, unless it is a block.', quip: 'This is the difficult part.' },
  drink: { id: 'drink', name: 'Hold My Drink', unlock: 0, deed: 'Won a fight on his last tenth of health', said: 'I had him where he wanted me.', cd: 12, cast: 0, power: 'none', kind: 'Brawling', rules: ['counter', 'ready'], text: 'Takes the next hit in full, then pays back double what it cost him.', quip: 'Careful. It is nearly full.' },
  wire: { id: 'wire', name: 'Tripwire', unlock: 0, card: 'tripwire', said: 'The string was good for something.', cd: 24, cast: 0.5, power: 'none', kind: 'Tinkering', rules: ['ready'], text: 'Set in advance. When the foe starts a big move, it stops the move and staggers.', quip: 'Watch your step. Or do not.' },

  // Agreed with George on 31 December. What each does is in agreed.ts; the seconds are set against the balance tests.
  nail: { id: 'nail', name: 'Rusty Nail', unlock: 1, cd: 3, cast: 0.2, power: 'blade', kind: 'Armed', rules: ['ready', 'stagger'], text: 'A quick weak jab that leaves a nail in, up to five. The next Headbutt or heavy hit drives them all in.', quip: 'Free with every plank.' },
  low: { id: 'low', name: 'Low Blow', unlock: 0, deed: 'Hit foes ten times as they wound up a big move', said: 'It was busy. I was not.', cd: 9, cast: 0.3, power: 'blade', kind: 'Armed', rules: ['counter', 'ready'], text: 'Three times as hard while the foe is winding up a big move. It does not stop the move.', quip: 'It was left unattended.' },
  keep: { id: 'keep', name: 'Souvenir', unlock: 0, deed: 'Blocked ten big moves', said: 'A bit came off. I kept it.', cd: 6, cast: 0.4, power: 'blade', kind: 'Armed', rules: ['ready'], text: 'After a blocked big move, snaps a bit off the foe and hits it with that. What happens depends on the bit.', quip: 'Something to remember you by.' },
  straw: { id: 'straw', name: 'Last Straw', unlock: 0, card: 'last-straw', said: 'It was going to break anyway. I chose when.', cd: 30, cast: 0.6, power: 'blade', kind: 'Armed', rules: ['ready', 'stagger', 'trapped'], text: 'Breaks his weapon over the foe for a huge hit, and sets off the weapon’s own skill. For 8 seconds Scrapping skills recover twice as fast and his swings are feeble.', quip: 'It was nearly broken anyway.' },
  rat: { id: 'rat', name: 'Wind-Up Rat', unlock: 1, cd: 16, cast: 0.4, power: 'lantern', kind: 'Tinkering', rules: ['ready'], text: 'Gnaws at the foe until it winds down. Every other skill he uses winds it up again.', quip: 'I did not build in the biting.' },
  glue: { id: 'glue', name: 'Glue Pot', unlock: 0, card: 'glue-pot', said: 'It set in the pot. Then on me. Then on them.', cd: 14, cast: 0.4, power: 'lantern', kind: 'Throwing', rules: ['ready', 'stagger', 'burning'], text: 'Holds the foe. The next hit sticks, and lands again when the glue gives.', quip: 'Do not touch your face.' },
  eggs: { id: 'eggs', name: 'Bad Eggs', unlock: 0, from: 'crow', wins: 20, rumour: 'The Canary sits on something, and it is not singing about it.', said: 'It was not going to hatch them.', cd: 12, cast: 0.4, power: 'lantern', kind: 'Throwing', rules: ['burning', 'counter', 'ready'], text: 'Slows the wind-up of a big move. On a burning foe they go off.', quip: 'Laid some time ago.' },
  wrong: { id: 'wrong', name: 'Wrong Bottle', unlock: 0, deed: 'Threw three kinds in one fight', said: 'I stopped reading them. It is quicker.', cd: 13, cast: 0.4, power: 'lantern', kind: 'Throwing', rules: ['ready', 'stagger', 'burning'], text: 'Throws whatever comes to hand, then something else a second later. It could be any bottle there is, even one he cannot make yet.', quip: 'They all had labels once.' },
  kettle: { id: 'kettle', name: 'Kettle', unlock: 0, deed: 'Cooked ten suppers', said: 'It boils. I wait. That is the whole recipe.', cd: 5, cast: 0.5, power: 'lantern', kind: 'Tinkering', rules: ['ready', 'burning'], text: 'Left to boil, and the longer it is left the bigger the bang. It boils twice as fast if the foe is on fire.', quip: 'Nearly ready.' },
  screw: { id: 'screw', name: 'Loose Screw', unlock: 0, deed: 'Had two contraptions out at once', said: 'Two things ticking. I kicked one to see.', cd: 15, cast: 0.4, power: 'lantern', kind: 'Tinkering', rules: ['ready', 'stagger'], text: 'Kicks whatever he has built, and it goes off all at once.', quip: 'It needed a firm hand.' },
  run: { id: 'run', name: 'Run-Up', unlock: 0, at: { place: 'pit', depth: 5 }, rumour: 'Somebody paced out the long gallery, again and again, and always from further back.', said: 'The gallery is long. So I used all of it.', cd: 10, cast: 0.6, power: 'blade', kind: 'Brawling', rules: ['trapped', 'stagger', 'ready'], text: 'Hits harder the longer the foe has been trapped or staggered.', quip: 'Bit further. Bit further.' },
  next: { id: 'next', name: 'Next, Please', unlock: 0, deed: 'Finished ten foes with Headbutt', said: 'The tenth one landed on the eleventh.', cd: 8, cast: 0.5, power: 'blade', kind: 'Brawling', rules: ['ready'], text: 'A finishing charge knocks the body into the next foe, which starts hurt and staggered.', quip: 'Form a queue.' },
  alight: { id: 'alight', name: 'Also On Fire', unlock: 0, deed: 'Set a hundred foes alight', said: 'A hundred of them. It was bound to be my turn.', cd: 22, cast: 0.3, power: 'lantern', kind: 'Throwing', rules: ['ready', 'stagger', 'burning'], text: 'He burns for 10 seconds, and slowly loses health. His swings burn too, and whatever hits him catches fire.', quip: 'This was planned.' },
  douse: { id: 'douse', name: 'Put It Out', unlock: 0, deed: 'Gathered twenty times at Tallow Quay', said: 'Twenty buckets of river. One had a use.', cd: 16, cast: 0.4, power: 'none', kind: 'Throwing', rules: ['counter', 'burning', 'hurt'], text: 'Smothers the flames on the foe. The smoke makes its next two attacks miss.', quip: 'I can explain.' },
  pepper: { id: 'pepper', name: 'Mild Pepper', unlock: 0, at: { place: 'rootvault', depth: 3 }, rumour: 'Something small and red grows where the roots run warm. Nothing down there will eat it.', said: 'It said mild. On a label. I wrote the label.', cd: 4, cast: 0.3, power: 'lantern', kind: 'Throwing', rules: ['ready', 'stagger'], text: 'Eats a pepper and spits one quick fireball. The foe burns for 4 seconds.', quip: 'Who said that was mild?' },
  log: { id: 'log', name: 'Kindling', unlock: 0, at: { place: 'rootvault', depth: 5 }, rumour: 'The roots are afraid of one thing, and somebody has been stacking it neatly.', said: 'A fire is only ever one log short.', cd: 3, cast: 0.3, power: 'none', kind: 'Throwing', rules: ['burning'], text: 'Feeds a burn that is going: 3 seconds longer and a quarter hotter, up to three times as hot.', quip: 'Just one more log.' },
  hole: { id: 'hole', name: 'Shortcut', unlock: 0, at: { place: 'pit', depth: 10 }, rumour: 'The miners dug more ways out than ways in. Not all of them are on the plan.', said: 'It was not on the plan. Nor was I.', cd: 14, cast: 0.2, power: 'blade', kind: 'Tinkering', rules: ['counter', 'ready'], text: 'Dives down a hole as a violet move comes, and comes up under the foe. Breaks the move and staggers.', quip: 'Goblin, uh, finds a way.' },
  rites: { id: 'rites', name: 'Last Rites', unlock: 0, at: { place: 'chapel', depth: 10 }, rumour: 'There is a book in the chapel too heavy to steal. That has not stopped anybody trying.', said: 'I read one line. It was enough for both of us.', cd: 12, cast: 1, power: 'blade', kind: 'Brawling', rules: ['trapped', 'ready', 'stagger'], text: 'Reads one line from a huge holy book and drops it on the foe. Hits two and a half times as hard on a trapped foe.', quip: 'Do you see the light?' },
  shroom: { id: 'shroom', name: 'Bad Mushroom', unlock: 0, at: { place: 'rootvault', depth: 10 }, rumour: 'One of the caps down there glows. The ones who ate it came back talking to somebody.', said: 'There were two of me. We agreed on most things.', cd: 25, cast: 0.6, power: 'none', kind: 'Tinkering', rules: ['hurt', 'ready'], text: 'Heals three tenths of his health. For 5 seconds he sees double, and so does the foe: every swing lands twice.', quip: 'This is a bad trip. For you.' },
  knock: { id: 'knock', name: 'Wake the Neighbours', unlock: 0, at: { place: 'undercroft', depth: 20 }, rumour: 'Knock on a lid down in the crypt and something knocks back.', said: 'They were in. They are always in.', cd: 12, cast: 0.7, power: 'none', kind: 'Tinkering', rules: ['ready', 'counter', 'stagger'], text: 'Hammers on a coffin lid, and hands come up and hold the foe for 3 seconds. Each knock in the same fight brings more hands and a longer hold.', quip: 'We have been trying to reach you.' },
  prop: { id: 'prop', name: 'Load-Bearing', unlock: 0, at: { place: 'pit', depth: 20 }, rumour: 'One prop in the deep gallery holds up more than it should. Everyone walks round it.', said: 'It was holding something up. Now it is not.', cd: 30, cast: 1, power: 'blade', kind: 'Tinkering', rules: ['ready', 'stagger'], text: 'Wedges a pit prop under the roof and boots it out. A slab drops on the foe, and a lump more every 4 seconds for the rest of the fight.', quip: 'Well, there’s your problem.' },
  seed: { id: 'seed', name: 'Gone to Seed', unlock: 0, at: { place: 'rootvault', depth: 20 }, rumour: 'The old tree drops one seed a year. Whatever it lands on does not stay the same shape.', said: 'I watered it. That is all I did.', cd: 20, cast: 0.8, power: 'none', kind: 'Tinkering', rules: ['ready', 'stagger'], text: 'Plants a seed in the foe. Every third hit it grows and heals him a little, and at full size it bursts for a huge hit.', quip: 'Talk to it. It helps.' },
  plate: { id: 'plate', name: 'Collection Plate', unlock: 0, at: { place: 'chapel', depth: 20 }, rumour: 'The plate still goes round in the chapel. Nobody is holding it.', said: 'Everybody gave. Some of them twice.', cd: 20, cast: 0.3, power: 'blade', kind: 'Brawling', rules: ['ready', 'stagger'], text: 'Holds out the plate for 5 seconds. Every hit knocks a coin onto it, then he hits with the plate, harder for every coin.', quip: 'Donations are welcome.' },
  ringer: { id: 'ringer', name: 'Dead Ringer', unlock: 0, at: { place: 'rootvault', depth: 30 }, rumour: 'There is a scarecrow in the deep roots. Nobody remembers it wearing that.', said: 'He looked just like me. Poor man.', cd: 40, cast: 0.6, power: 'none', kind: 'Tinkering', rules: ['ready', 'counter'], text: 'Stands up a scarecrow dressed as him. It takes the foe’s next two big blows.', quip: 'It’s what he would have wanted.' },
  miracle: { id: 'miracle', name: 'Miracle', unlock: 0, at: { place: 'chapel', depth: 30 }, rumour: 'They say nobody buried under the high altar stays down. Nobody has checked twice.', said: 'I was gone. It was dull. I came back.', cd: 1, cast: 0.1, power: 'none', kind: 'Brawling', rules: ['ready'], text: 'The first time he falls, he gets up again on two fifths of his health. Then it rests for a minute and a half. Always on while it is in his four.', quip: 'I got bored.' },
  bigger: { id: 'bigger', name: 'Bigger Fish', unlock: 0, at: { place: 'undercroft', depth: 30 }, rumour: 'Ring the dinner bell by the deep water and something comes. It is never late.', said: 'I rang. It came. We do not talk about it.', cd: 45, cast: 1.5, power: 'blade', kind: 'Tinkering', rules: ['ready', 'stagger'], text: 'Rings a dinner bell. An enormous mouth leans in out of the water and takes one bite.', quip: 'There’s always a bigger one.' },
  jackpot: { id: 'jackpot', name: 'Jackpot', unlock: 0, at: { place: 'pit', depth: 30 }, rumour: 'There is a machine at the bottom of the pit that paid out once. The arm on it is not the one it came with.', said: 'Three in a row. I have never been so afraid.', cd: 16, cast: 0.8, power: 'blade', kind: 'Tinkering', rules: ['ready', 'burning', 'trapped', 'stagger'], text: 'Pulls the lever. A reel lights for each of burning, trapped and staggered: one is a decent hit, two a big one, three his biggest. No luck in it.', quip: 'The house always wins. I am the house.' },
  blaze: { id: 'blaze', name: 'Everything Burns', unlock: 0, deed: 'Won with the rat, the glue and a fire all going', said: 'All of it, at once. I only meant the fire.', cd: 20, cast: 0.6, power: 'lantern', kind: 'Throwing', rules: ['ready', 'burning', 'stagger'], text: 'Lights whatever is about: the rat, the glue, the kettle, the nails.', quip: 'Well. That was everything.' },
  swig: { id: 'swig', name: 'Swig', unlock: 0, deed: 'Threw fifty bottles', said: 'Fifty thrown. One for me.', cd: 16, cast: 0.5, power: 'lantern', kind: 'Throwing', rules: ['ready', 'counter', 'hurt'], text: 'Drinks whatever he threw last. Fire: he breathes it. Glue: nothing can knock him about. Eggs: a burp that staggers.', quip: 'Waste not.' },
};
/** What each of his ready answers stops: a red cast by blocking it, a violet one by breaking it. */
/** Written and tested, but not drawn yet. Nothing finds one of these, and no rumour speaks of it, until its name comes off this list. */
export const LATER: SkillId[] = [];
for (const k of LATER) { SKILLS[k].at = { ...SKILLS[k].at!, depth: 999 }; delete SKILLS[k].rumour; }
export const STOPS_A: Partial<Record<SkillId, 'heavy' | 'channel'>> = { guard: 'heavy', lean: 'heavy', sand: 'channel', hole: 'channel' };
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

/** What every won fight ends with. Only for show. */
export const FLOURISH = 'Paid in Full';
/** And what he says over a creep. */
export const SENDOFF = 'No Refunds';

/** Use it and it gets better. Uses needed for each tally mark: the first takes minutes, the last takes weeks. */
export const MARKS = [20, 45, 100, 220, 480, 1000, 2200, 4800, 10500, 23000];
export const markOf = (uses: number) => { let n = 0; for (const m of MARKS) if (uses >= m) n++; return n; };
/** Every mark takes this share off a skill's rest. */
export const MARK_REST = 0.02;
/** The mark at which a skill offers its two twists. Only one works at a time, and changing it is free. */
export const TWIST_AT = 3;

/** Each twist changes what a skill does for the others. Plain bigger numbers do not belong here. */
export const TWISTS: Partial<Record<SkillId, [{ name: string; text: string }, { name: string; text: string }]>> = {
  nail: [{ name: 'Bent Ones', text: 'A blocked big move drives the nails in too.' }, { name: 'Tetanus', text: 'Every nail in makes the foe swing a little slower.' }],
  low: [{ name: 'Winded', text: 'The big move that follows does 60% less.' }, { name: 'While You’re Busy', text: 'Landing it on a wind-up takes 3 seconds off his other skills’ rest.' }],
  keep: [{ name: 'Matching Pair', text: 'Snaps off two bits.' }, { name: 'Gift Shop', text: 'Interrupting a violet move earns a souvenir too.' }],
  straw: [{ name: 'The Good Half', text: 'His swings are not feeble afterwards.' }, { name: 'Splinters Everywhere', text: 'The break staggers the foe.' }],
  pepper: [{ name: 'Seeds In', text: 'Spat at a trapped foe, the burn lasts as long as the trap does.' }, { name: 'Hot Breath', text: 'His next blow after it starts the burn’s time again.' }],
  log: [{ name: 'Green Wood', text: 'A fed fire smokes, and the foe’s next attack misses.' }, { name: 'Stacked Neatly', text: 'At three times as hot, his next fire skill rests half as long.' }],
  hole: [{ name: 'Back Door', text: 'Works on a red move too. He comes up behind it and the blow misses, with no stagger.' }, { name: 'Dug It Earlier', text: 'Coming up leaves the foe trapped in the hole for 3 seconds.' }],
  rites: [{ name: 'Second Reading', text: 'A burning foe counts as trapped for it.' }, { name: 'Amen', text: 'A trapped foe it lands on stays trapped 2 seconds longer.' }],
  shroom: [{ name: 'We Agreed', text: 'While he sees double, the next skill that hurts goes off a second time at half strength.' }, { name: 'Your Half', text: 'Every other swing of the foe’s lands on his double, not on him, and the mushroom heals half as much.' }],
  knock: [{ name: 'They Have Complaints', text: 'When the hands let go, each one hits the foe once.' }, { name: 'Light Sleepers', text: 'A blocked red move counts as a knock.' }],
  prop: [{ name: 'Structural', text: 'Each lump pins the foe for half a second, which counts as trapped.' }, { name: 'Dust Everywhere', text: 'A lump that lands on a burning foe adds a second to the fire.' }],
  seed: [{ name: 'Ash Is Good for It', text: 'Every second the foe burns counts as a hit for the seed.' }, { name: 'Creeper', text: 'At half size it traps the foe for 2 seconds.' }],
  plate: [{ name: 'Second Collection', text: 'The foe’s hits on him put coins on the plate too.' }, { name: 'Gift Aid', text: 'A plate with eight coins or more staggers the foe.' }],
  ringer: [{ name: 'Prickly', text: 'A big blow it takes staggers the foe for a second.' }, { name: 'Good Likeness', text: 'While it stands, every other ordinary swing of the foe’s goes to it.' }],
  miracle: [{ name: 'Seen the Other Side', text: 'He gets up with his other three skills rested.' }, { name: 'Witnesses', text: 'Getting up staggers the foe.' }],
  bigger: [{ name: 'Plays With Its Food', text: 'The mouth holds the foe in its teeth for 3 seconds, which counts as trapped.' }, { name: 'Leftovers', text: 'If the bite finishes the foe, the bell is ready for the next one.' }],
  jackpot: [{ name: 'Hold', text: 'A reel that lit on the last pull stays lit for the next one.' }, { name: 'Pays Out', text: 'Three in a row takes 5 seconds off his other three skills’ rest.' }],
  rat: [{ name: 'Sharp Little Teeth', text: 'Gnawing at a trapped foe holds the trap shut.' }, { name: 'Over-wound', text: 'Wound past full it springs, bites once very hard, and starts again.' }],
  bonk: [{ name: 'Second Opinion', text: 'After hitting a staggered foe, it is ready again in 2 seconds.' }, { name: 'Ringing Ears', text: 'The foe’s next hit does 60% less.' }],
  kindle: [{ name: 'Good Oil', text: 'Burns for 10 seconds, not 6.' }, { name: 'Cooped Up', text: 'Burns twice as hot on a trapped foe.' }],
  guard: [{ name: 'Spiked Lid', text: 'Whatever it blocks gets hurt.' }, { name: 'Quick Wrists', text: 'A block takes 3 seconds off your other skills’ rest.' }],
  gale: [{ name: 'Slow Pump', text: 'The flare is a third smaller, but the fire keeps burning.' }, { name: 'Backdraught', text: 'A flare makes his gear ready 5 seconds sooner.' }],
  snack: [{ name: 'Double Thread', text: 'Heals half as much again below half health.' }, { name: 'Padding', text: 'The foe’s next hit does 60% less.' }],
  sand: [{ name: 'Coarse Grit', text: 'Softens three hits, not one.' }, { name: 'Glitter', text: 'Breaking a cast makes his gear ready 10 seconds sooner.' }],
  frost: [{ name: 'Strong Spring', text: 'Holds for 8 seconds, not 5.' }, { name: 'Ball and Chain', text: 'Holds back the next big move by 2 seconds.' }],
  glue: [{ name: 'Two Coats', text: 'The next two hits stick.' }, { name: 'Flammable', text: 'Glue on a burning foe keeps the fire going until it gives.' }],
  eggs: [{ name: 'Whole Dozen', text: 'Going off staggers the foe.' }, { name: 'Lingering', text: 'The smell softens the foe’s next hit by 60%.' }],
  wrong: [{ name: 'Third Opinion', text: 'A third bottle follows a second later.' }, { name: 'Label Maker', text: 'The first bottle is always the kind he threw last.' }],
  swig: [{ name: 'Second Glass', text: 'What it does is half as strong again.' }, { name: 'Chaser', text: 'Also heals a tenth of his health.' }],
  run: [{ name: 'Mind Out', text: 'A full run-up keeps the foe staggered a second longer.' }, { name: 'Long Corridor', text: 'Time spent burning counts too, at half.' }],
  next: [{ name: 'No Pushing', text: 'The next foe starts trapped as well.' }, { name: 'Orderly Queue', text: 'A finish makes Headbutt ready at once.' }],
  kettle: [{ name: 'Whistle', text: 'Once full it goes off by itself on the foe’s next big move, and stops it.' }, { name: 'Scalding', text: 'The bang sets the foe alight.' }],
  screw: [{ name: 'Percussive Maintenance', text: 'What it sets off can be built again 5 seconds sooner.' }, { name: 'Steel Toecap', text: 'With nothing built, the kick lands on the foe and staggers it.' }],
  alight: [{ name: 'Used to It', text: 'Below half health his own fire stops hurting him.' }, { name: 'Warm Hands', text: 'While alight his skills rest a fifth less.' }],
  douse: [{ name: 'Embers', text: 'The fire comes back at half strength when the smoke clears.' }, { name: 'Pat Himself Down', text: 'Also puts him out, and heals what his own fire took.' }],
  blaze: [{ name: 'Him Too', text: 'He catches as well, as in Also On Fire, for 6 seconds.' }, { name: 'Controlled Burn', text: 'Each thing alight takes 2 seconds off his other skills’ rest.' }],
  frenzy: [{ name: 'Long Grudge', text: 'Lasts 9 seconds, not 6.' }, { name: 'Flailing', text: 'Swings hit 60% harder while it lasts.' }],
  coals: [{ name: 'Firelighter', text: 'Starts a burn if there is none to double.' }, { name: 'Hot Handles', text: 'Takes 5 seconds off the rest of Patched Bellows and Bite.' }],
  skulls: [{ name: 'Loose Jaws', text: 'Also hits twice as hard on a staggered foe.' }, { name: 'Good Grip', text: 'Keeps a trapped foe trapped for 3 more seconds.' }],
  sharpen: [{ name: 'Both Edges', text: 'Covers two damaging skills, each hitting 70% harder.' }, { name: 'And the Cleaver', text: 'Your next four swings hit twice as hard too.' }],
  bite: [{ name: 'Tenderised', text: 'A staggered foe counts as cooked.' }, { name: 'Lamp Oil Finish', text: 'Used above 90% health, it makes his gear ready 6 seconds sooner.' }],
  anchor: [{ name: 'Snagged', text: 'Also traps the foe for 4 seconds.' }, { name: 'Long Chain', text: 'Holds back the next big move by 7 seconds, not 4.' }],
  rummage: [{ name: 'Found It', text: 'The skill with the longest left to rest is ready at once.' }, { name: 'Spare Whetstone', text: 'The next skill that does damage hits twice as hard.' }],
  grave: [{ name: 'Overtime', text: 'Digging fills a quarter of the lantern.' }, { name: 'Mind the Step', text: 'Also traps the foe for 3 seconds.' }],
  reel: [{ name: 'Tight Line', text: 'The foe’s next hit does 60% less.' }, { name: 'Good Catch', text: 'Dragging a big move forward fills a quarter of the lantern.' }],
  change: [{ name: 'Second Sock', text: 'Counts up to twelve swings, not six.' }, { name: 'Keep the Change', text: 'Every swing it counts also fills the lantern a little.' }],
  lean: [{ name: 'Long Handle', text: 'The swing after it staggers the foe for a second.' }, { name: 'Forty Winks', text: 'A block heals a twentieth of his health.' }],
  timber: [{ name: 'Ringed First', text: 'Keeps a trapped foe trapped for 3 more seconds.' }, { name: 'Splitting It', text: 'The next skill that does damage hits twice as hard.' }],
  spin: [{ name: 'Good Ears', text: 'He is not dizzy afterwards.' }, { name: 'Carried Away', text: 'One more turn, and the hardest of them.' }],
  stuck: [{ name: 'Barbed', text: 'The foe bleeds for as long as it is in.' }, { name: 'Both Feet', text: 'Wrenching it out staggers the foe.' }],
  slaps: [{ name: 'Good Memory', text: 'A big move no longer starts him over.' }, { name: 'Backhand', text: 'The fifth slap staggers the foe.' }],
  still: [{ name: 'Deep Calm', text: 'Standing still heals a tenth of his health.' }, { name: 'Shortened Version', text: 'It takes 2 seconds, not 3.' }],
  drink: [{ name: 'Same Again', text: 'Pays back three times what it cost.' }, { name: 'Liquid Courage', text: 'The hit cannot finish him.' }],
  wire: [{ name: 'Double Knot', text: 'The foe stays down for 2 seconds longer.' }, { name: 'Tin Cans', text: 'His other skills are ready 4 seconds sooner when it goes off.' }],
};

/** Who goes first when several are ready at the same moment: counters, healing, set-ups, then whatever pays them off.
    He knows this himself. In simulated fights the order almost never changed who won, so the player is not asked. */
export const FIRST: SkillId[] = ['guard', 'lean', 'sand', 'drink', 'wire', 'snack', 'reel', 'frost', 'glue', 'kindle', 'eggs', 'coals', 'frenzy', 'grave', 'still', 'sharpen', 'stuck', 'gale', 'skulls', 'change', 'timber', 'bonk', 'anchor', 'slaps', 'bite', 'spin', 'rummage', 'rat', 'nail', 'keep', 'low', 'straw', 'wrong', 'swig', 'run', 'next', 'kettle', 'screw', 'alight', 'douse', 'blaze', 'hole', 'ringer', 'shroom', 'knock', 'pepper', 'log', 'seed', 'plate', 'prop', 'rites', 'jackpot', 'bigger', 'miracle'];

/** Levels at which each skill slot opens. */
export const SLOT_LEVELS = [1, 1, 1, 1];

export const TICK = 0.1;
export const RAGE_AFTER = 50;
/** Wins that take him a depth further: five for the first five depths, then five more for every five after, up to twenty. */
export const killsFor = (depth: number) => wins(depth);
export const OFFLINE_CAP_S = 8 * 60 * 60;

export type FoeId = 'cutpurse' | 'spindle' | 'phial' | 'knucklebone' | 'watchman' | 'leechling' | 'hound' | 'crab' | 'wisp' | 'ferryman'
  | 'cairn' | 'crow' | 'cap' | 'toad' | 'moth' | 'button' | 'salad' | 'strawman' | 'cheese' | 'dragonfruit' | 'pew' | 'evensong' | 'grotesque' | 'soak' | 'coffin' | 'purse' | 'notice' | 'prop';

/** heavy: one huge blow, block it. channel: hurts and heals until broken, interrupt it. */
export interface Cast { name: string; kind: 'heavy' | 'channel'; time: number; first: number; every: number; mult: number; /** The depths it has this move at, and what else the move does: src/sim/tricks.ts. */ from?: number; until?: number; trick?: 'sized' | 'tide' | 'repo' | 'roots' | 'backwash' | 'interest' }
export interface Foe {
  id: FoeId; name: string; hp: number; dmg: number; swing: number; reward: number; casts: Cast[]; boss?: boolean;
  /** Share of each hit it drinks back. */
  drink?: number;
  /** Each hit in a row lands this much harder, up to three in. */
  ramp?: number;
  /** Damage it takes from blade skills and swings, and from the lantern. */
  shell?: [number, number];
  /** Covered in something that turns blows: the share of each hit it takes until it staggers. Then it lies open, and for longer than others do. */
  hoard?: number;
  /** Share of its health it grows back every second that it is not on fire. */
  regrow?: number;
  /** What to say about that while it holds, and while the player has the better of it. */
  trick?: [string, string];
  /** Share of health the Merchant gets back for beating it. */
  mend?: number;
}

export const FOES: Record<FoeId, Foe> = {
  // The Tithe Chapel
  cutpurse: { id: 'cutpurse', name: 'Candle End', hp: 1, dmg: 1, swing: 1.8, reward: 1, casts: [] },
  spindle: { id: 'spindle', name: 'Last Bell', hp: 1.3, dmg: 1, swing: 2, reward: 1.3, casts: [{ name: 'Toll', kind: 'heavy', time: 1.4, first: 3, every: 8, mult: 2.4 }] },
  phial: { id: 'phial', name: 'Holy Water', hp: 1.5, dmg: 0.9, swing: 2.2, reward: 1.3, casts: [], mend: 0.25 },
  knucklebone: { id: 'knucklebone', name: 'Old Bones', hp: 1.9, dmg: 1.1, swing: 2.4, reward: 1.7, casts: [{ name: 'Charge', kind: 'heavy', time: 1.6, first: 4, every: 8, mult: 2.6 }] },
  pew: { id: 'pew', name: 'Back Pew', hp: 1.7, dmg: 1.1, swing: 2.4, reward: 1.6, casts: [{ name: 'Please Be Seated', kind: 'heavy', time: 1.5, first: 4, every: 8, mult: 2.6 }] },
  evensong: { id: 'evensong', name: 'Evensong', hp: 1.3, dmg: 0.8, swing: 1.6, reward: 1.5, casts: [{ name: 'One More Verse', kind: 'channel', time: 2.3, first: 4, every: 10, mult: 2.2 }] },
  grotesque: { id: 'grotesque', name: 'Grotesque', hp: 1.8, dmg: 1.2, swing: 2.5, reward: 2.1, casts: [{ name: 'Coming Down', kind: 'heavy', time: 1.7, first: 4, every: 9, mult: 2.6 }], shell: [0.55, 1.3] },
  soak: { id: 'soak', name: 'Long Soak', hp: 2.6, dmg: 1.2, swing: 3, reward: 2, casts: [{ name: 'Belly Flop', kind: 'heavy', time: 1.7, first: 4, every: 9, mult: 2.5 }] },
  coffin: { id: 'coffin', name: 'Burial at Sea', hp: 1.3, dmg: 1.2, swing: 2.5, reward: 2.2, casts: [{ name: 'All Hands', kind: 'heavy', time: 1.6, first: 3.5, every: 8, mult: 2.5 }], hoard: 0.5 },
  purse: { id: 'purse', name: 'Petty Cash', hp: 0.95, dmg: 0.6, swing: 1.2, reward: 2.4, casts: [], ramp: 0.35 },
  notice: { id: 'notice', name: 'Final Notice', hp: 1.6, dmg: 1, swing: 2.1, reward: 1.8, casts: [{ name: 'Interest', kind: 'channel', time: 2.5, first: 4, every: 9, mult: 2.4 }] },
  prop: { id: 'prop', name: 'Temporary Support', hp: 2.4, dmg: 1.2, swing: 2.9, reward: 2.2, casts: [{ name: 'Not My Job', kind: 'heavy', time: 1.7, first: 4, every: 9, mult: 2.6 }] },
  watchman: { id: 'watchman', name: 'The Sexton', hp: 12, dmg: 1.25, swing: 2.2, reward: 14, boss: true, casts: [
    { name: 'Dig', kind: 'heavy', time: 1.8, first: 5, every: 9.5, mult: 5 },
    { name: 'Sized You Up', kind: 'heavy', time: 1.6, first: 9, every: 19, mult: 1.5, from: 20, until: 30, trick: 'sized' }] },
  // The Drowned Undercroft
  leechling: { id: 'leechling', name: 'Blocked Drain', hp: 1.1, dmg: 0.9, swing: 1.4, reward: 1.2, casts: [], drink: 0.5 },
  hound: { id: 'hound', name: 'Wet Dog', hp: 1.2, dmg: 0.6, swing: 1.1, reward: 1.3, casts: [], ramp: 0.35 },
  crab: { id: 'crab', name: 'Salvage', hp: 1.4, dmg: 1, swing: 2.4, reward: 1.7, casts: [{ name: 'Haul In', kind: 'heavy', time: 1.5, first: 4, every: 9, mult: 2.4 }], shell: [0.55, 1.3] },
  wisp: { id: 'wisp', name: 'Leading Light', hp: 1.1, dmg: 0.7, swing: 1.3, reward: 1.4, casts: [{ name: 'This Way', kind: 'channel', time: 2.2, first: 4, every: 10, mult: 2.2 }] },
  ferryman: { id: 'ferryman', name: 'The Undertow', hp: 13, dmg: 1.1, swing: 1.8, reward: 16, boss: true, casts: [
    { name: 'Pull Under', kind: 'channel', time: 4, first: 5, every: 12.5, mult: 6, until: 30 },
    { name: 'High Water', kind: 'heavy', time: 1.8, first: 12, every: 19, mult: 3.4 },
    { name: 'High Tide', kind: 'channel', time: 2.5, first: 8.5, every: 21, mult: 1.2, from: 20, trick: 'tide' },
    { name: 'Backwash', kind: 'channel', time: 3, first: 5, every: 12.5, mult: 4.5, from: 30, trick: 'backwash' }] },
  // The Rootvault
  button: { id: 'button', name: 'Button', hp: 0.95, dmg: 0.55, swing: 1.2, reward: 1.1, casts: [], ramp: 0.35 },
  salad: { id: 'salad', name: 'Side Salad', hp: 1.2, dmg: 0.9, swing: 1.6, reward: 1.3, casts: [], drink: 0.5 },
  strawman: { id: 'strawman', name: 'Straw Man', hp: 1.5, dmg: 1, swing: 2, reward: 1.6, casts: [], shell: [0.55, 1.4] },
  cheese: { id: 'cheese', name: 'Ripe', hp: 2.3, dmg: 0.8, swing: 2.6, reward: 1.9, casts: [], mend: 0.25 },
  dragonfruit: { id: 'dragonfruit', name: 'Dragon Fruit', hp: 2, dmg: 1.1, swing: 2.2, reward: 2.2, casts: [
    { name: 'Tail End', kind: 'heavy', time: 1.6, first: 4, every: 12, mult: 2.6 },
    { name: 'Spit the Pips', kind: 'channel', time: 2.4, first: 9, every: 12, mult: 2.2 }] },
  // Penny Pit, and the boss of the Rootvault
  cairn: { id: 'cairn', name: 'Loose Ceiling', hp: 1.9, dmg: 1.1, swing: 2.4, reward: 1.7, casts: [{ name: 'Cave In', kind: 'heavy', time: 1.6, first: 4, every: 8, mult: 2.6 }] },
  crow: { id: 'crow', name: 'The Canary', hp: 1, dmg: 0.8, swing: 1.3, reward: 1.2, casts: [{ name: 'Early Warning', kind: 'heavy', time: 1.2, first: 4, every: 9, mult: 2.4 }] },
  cap: { id: 'cap', name: 'Night Shift', hp: 1.5, dmg: 1, swing: 2.1, reward: 1.5, casts: [{ name: 'Lights Out', kind: 'channel', time: 2.5, first: 4, every: 10, mult: 2.4 }] },
  toad: { id: 'toad', name: 'The Takings', hp: 10, dmg: 1.25, swing: 2.2, reward: 14, boss: true, hoard: 0.4, trick: ['Its coins turn blows. Stagger it.', 'It is wide open. Now!'], casts: [
    { name: 'Hands Off', kind: 'heavy', time: 1.8, first: 5, every: 9.5, mult: 5, until: 30 },
    { name: 'Repossession', kind: 'channel', time: 2.2, first: 8.5, every: 22, mult: 1, from: 20, trick: 'repo' },
    { name: 'Compound Interest', kind: 'heavy', time: 1.8, first: 6, every: 10, mult: 2.4, from: 30, trick: 'interest' }] },
  moth: { id: 'moth', name: 'The Old Growth', hp: 13, dmg: 1.1, swing: 1.8, reward: 16, boss: true, regrow: 0.012, trick: ['It is growing back. Burn it.', 'It cannot grow while it burns.'], casts: [
    { name: 'Drink the Light', kind: 'channel', time: 4, first: 5, every: 12.5, mult: 6, until: 30 },
    { name: 'Timber', kind: 'heavy', time: 1.8, first: 12, every: 19, mult: 3.4 },
    { name: 'Deep Roots', kind: 'channel', time: 2.5, first: 8.5, every: 21, mult: 1.2, from: 20, trick: 'roots' }] },
};

/** What gold improves is the slot, never the thing in it, so a new find is as strong as the old one at once. */
export type GearId = 'blade' | 'sack' | 'coat' | 'lantern';
export const GEAR: Record<GearId, { name: string; text: string; quip: string }> = {
  blade: { name: 'Grip', text: 'Swings, blows and most throws, whatever he holds', quip: 'Spit on both hands. Not mine.' },
  sack: { name: 'Throwing Arm', text: 'Heavy Throw, whatever he throws', quip: 'The other arm holds the bag.' },
  coat: { name: 'Patchwork Coat', text: '', quip: 'Nine coats, in a sense.' },
  lantern: { name: 'Borrowed Lantern', text: 'Fire and traps', quip: 'Borrowed. The owner has stopped asking.' },
};

/** A slot changes how he looks when it reaches each of these ranks. What appears is drawn in src/render/goblin-trim.ts. */
export const LOOKS = [3, 9, 18];
export const lookOf = (rank: number) => LOOKS.filter((r) => rank >= r).length;
/** Said when each one appears. */
export const LOOK_NOTES: Record<GearId, [string, string, string]> = {
  blade: ['He has wrapped his wrist. Professionals do.', 'Studded bracers. The studs are mostly gold.', 'Gilded gauntlets. Shaking hands now costs extra.'],
  sack: ['A candlestick is sticking out of the sack.', 'Two swords in the sack, one careless owner each.', 'The sack no longer shuts. A good sign.'],
  coat: ['Gold on the shoulders. A promotion, by himself.', 'A breastplate, only slightly dented.', 'A fur collar and a crown. Nobody asked, so nobody said no.'],
  lantern: ['The lantern has brass on it now. Still borrowed.', 'A second flame, in case the first is asked for.', 'A church lamp. They have others.'],
};

/** One goes in his hand and one, if he likes, on top of the sack to be thrown by Heavy Throw. He always goes back for it.
    Each does one thing held and another thrown, and both should give some skill a new partner. Never a bigger number alone. */
export type WeaponId = 'cleaver' | 'spade' | 'hook' | 'sock' | 'club' | 'pick' | 'fish';
/** What sort of weapon it is. Upgrades go by this, never by the weapon, so there are three racks however many weapons there are. */
export type Grip = 'one' | 'two' | 'fist';
export const GRIPS: Record<Grip, string> = { one: 'One-handed', two: 'Two-handed', fist: 'Fists' };
export interface Weapon {
  id: WeaponId; grip: Grip; name: string; quip: string;
  /** Where it comes from: the first win over a boss, or enough hauls at a job. Neither means he starts with it. */
  foe?: FoeId; job?: WorkId; hauls?: number;
  /** Holding it either does something to his swings or teaches a skill. */
  skill?: SkillId; held: string;
}
export const WEAPONS: Record<WeaponId, Weapon> = {
  cleaver: { id: 'cleaver', grip: 'one', name: 'Notched Cleaver', quip: 'One previous owner. Briefly.', held: 'Swings hit a sixth harder.' },
  spade: { id: 'spade', grip: 'two', name: 'Sexton’s Spade', quip: 'He will not need it. He is in it.', foe: 'watchman', skill: 'grave', held: 'Digs a hole for whatever you throw next.' },
  hook: { id: 'hook', grip: 'two', name: 'Boat Hook', quip: 'Reaches things that are not mine yet.', foe: 'ferryman', skill: 'reel', held: 'Makes the foe’s big move come when you are ready.' },
  sock: { id: 'sock', grip: 'one', name: 'Sock of Pennies', quip: 'My savings. And a sock.', foe: 'toad', skill: 'change', held: 'Saves up swings for one big hit.' },
  club: { id: 'club', grip: 'one', name: 'Nailed Branch', quip: 'The nails were its idea.', foe: 'moth', held: 'Every swing keeps a burn going a little longer.' },
  pick: { id: 'pick', grip: 'two', name: 'Miner’s Pick', quip: 'Pointy both ways. No wrong end.', job: 'dig', hauls: 45, held: 'Swings hit twice as hard on a trapped foe.' },
  fish: { id: 'fish', grip: 'two', name: 'Large Dead Pike', quip: 'Still fresher than the soup.', job: 'forage', hauls: 45, held: 'Every swing heals you a little.' },
};
export const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];

/** One thing at a time. Fighting is the main one; the others each make him better at it. */
export type JobId = 'fight' | 'forage' | 'dig' | 'cook' | 'tinker';
export type WorkId = Exclude<JobId, 'fight'>;
export const JOBS_LEVEL = 3;
/** time: seconds from one haul, or one blow of the hammer, to the next. */
export const JOBS: Record<JobId, { name: string; place: string; doing: string; time: number; text: string; quip: string }> = {
  fight: { name: 'Fight', place: '', doing: 'Fighting', time: 0, text: 'Gold, levels and new skills.', quip: 'They started it. Broadly.' },
  forage: { name: 'Gather', place: 'Tallow Quay', doing: 'Fishing', time: 6, text: 'Grub, and something rare for the pot.', quip: 'Gone fishing. Keep my place.' },
  dig: { name: 'Dig', place: 'Penny Pit', doing: 'Digging', time: 4, text: 'Scrap, and something rare for the bench.', quip: 'Finders, keepers. Diggers, owners.' },
  cook: { name: 'Cook', place: 'The Dinner Bell', doing: 'Cooking', time: 2, text: 'Suppers. Each lasts until he next beats a boss.', quip: 'It still rings if you stir it wrong.' },
  tinker: { name: 'Repair', place: 'Inside the sack', doing: 'Repairing', time: 2, text: 'Mends weapons, and fits upgrades to them.', quip: 'It is not broken. It is waiting.' },
};
export const WORK_IDS: WorkId[] = ['forage', 'dig', 'cook', 'tinker'];
/** Every tally mark on a job makes it this much quicker. */
export const JOB_PACE = 0.05;
/** Eaten below half health in a fight, one at a time. */
export const GRUB = { heals: 0.08, every: 12 };
/** Every rank multiplies what its slot does. Its price climbs steeply while there is something new to meet, then only a little faster than what a deeper room pays, so progress slows and never stops. */
export const RANK = 1.1;
/** Growth from depth to depth: steeply for the first twenty, gently after. */
export const growth = (depth: number, steep: number, gentle: number) => steep ** Math.min(19, depth - 1) * gentle ** Math.max(0, depth - 20);
/** [first, steep, gentle, where it bends] */
export const PRICE = { xp: [30, 1.75, 1.25, 12] };
const climb = ([first, steep, gentle, bend]: number[], n: number) => Math.round(first * steep ** Math.min(bend, n) * gentle ** Math.max(0, n - bend));
export const xpFor = (level: number) => climb(PRICE.xp, level - 1);

/** The Merchant's notes on a foe: a first impression, and a correction once he has beaten one. */
export const NOTES: Record<FoeId, [string, string]> = {
  cutpurse: ['A rat, but lit.', 'Smells of church. Burns for an hour.'],
  spindle: ['A bell. On the floor. With legs.', 'It tolled for me. Wrong address.'],
  phial: ['Blessed. By whom, unclear.', 'Bottled some. Bottle left.'],
  knucklebone: ['Wearing other people.', 'Runs downhill. I was downhill.'],
  pew: ['Saved me a seat.', 'Would rather stand.'],
  evensong: ['Lovely voice.', 'Lovely when it stopped.'],
  grotesque: ['A gargoyle.', 'Not a gargoyle. It was very clear about that.'],
  soak: ['Needed wringing out.', 'Ran a bath. Lost.'],
  coffin: ['Buried it on land.', 'Sank on its second funeral.'],
  purse: ['It bit me. I bit it back.', 'Small change. Large teeth.'],
  notice: ['Paid in full. Not with money.', 'Return to sender.'],
  prop: ['It said temporary.', 'The roof is nobody\'s job now.'],
  watchman: ['Someone is very sorry.', 'Dug me a hole. Measured first. Polite.'],
  leechling: ['There goes the plumbing.', 'It wanted a hug. With teeth.'],
  hound: ['Good dog.', 'Not a good dog.'],
  crab: ['Free boat.', 'Boat was taken.'],
  wisp: ['Someone left a light on.', 'It was not left. It was bait.'],
  ferryman: ['Low tide. Good time to cross.', 'That was not the quay.'],
  cairn: ['The roof is looking at me.', 'Stood under it. Will not again.'],
  crow: ['If it stops singing, run.', 'It does not sing.'],
  cap: ['His shift ended nine years ago.', 'Offered to cover. He took it badly.'],
  toad: ['Unattended money.', 'Attended money.'],
  button: ['Aw.', 'Less aw.'],
  salad: ['Finally, something healthy.', 'It had the same thought.'],
  strawman: ['Waved at him. He waved back.', 'Full of hay. Still a better listener than most.'],
  cheese: ['I can smell it from here.', 'Ate it. No regrets. Some regrets.'],
  dragonfruit: ['Is it a dragon or a fruit.', 'Both. Sour.'],
  moth: ['Just a tree.', 'Trees do not usually kneel on you.'],
};
export const DOWN_NOTES = ['Lying down. Tactically.', 'The ground and I have reached terms.', 'Resting my face.'];

/** It never comes up for air. Four places side by side: add one here and its look in src/render/regions.ts.
    `foes` arrive one new face a depth, in this order; `later` is who joins them, and from what depth, one line for each; `boss` waits at the landings.
    A creep lives in one place and no other. Only Loose Ceiling and The Canary still help out in the Rootvault, until it has enough of its own. */
export type RegionId = 'chapel' | 'undercroft' | 'pit' | 'rootvault';
/** What a place is good for. It holds whether he is passing through or has gone back. */
export type Perk = 'practice' | 'xp' | 'gold' | 'grub';
export const PERKS: Record<Perk, { text: string; by: number }> = {
  practice: { text: 'Every use of a skill counts twice.', by: 2 },
  xp: { text: '50% more experience.', by: 1.5 },
  gold: { text: '50% more gold.', by: 1.5 },
  grub: { text: 'One foe in three drops grub.', by: 1 / 3 },
};
export interface Region { id: RegionId; name: string; quip: string; perk: Perk; foes: FoeId[]; later?: Partial<Record<FoeId, number>>; boss: FoeId }
export const REGIONS: Region[] = [
  { id: 'chapel', name: 'Tithe Chapel', quip: 'Quiet neighbours. Good bones.', perk: 'practice', foes: ['cutpurse', 'spindle', 'phial'], later: { pew: 6, evensong: 12, grotesque: 20 }, boss: 'watchman' },
  { id: 'undercroft', name: 'Drowned Undercroft', quip: 'The Vestry Key fits. Another lock, then.', perk: 'xp', foes: ['leechling', 'hound', 'crab', 'wisp'], later: { soak: 12, coffin: 20 }, boss: 'ferryman' },
  { id: 'pit', name: 'Penny Pit', quip: 'I hear money in the walls.', perk: 'gold', foes: ['crow', 'cap', 'purse'], later: { cairn: 6, notice: 12, prop: 20 }, boss: 'toad' },
  { id: 'rootvault', name: 'Rootvault', quip: 'Free lunch. Possibly poisonous.', perk: 'grub', foes: ['button', 'knucklebone', 'salad'], later: { strawman: 6, cheese: 12, dragonfruit: 20 }, boss: 'moth' },
];

/** Said the first time he reaches a depth. */
export const DEPTH_NOTES: Record<RegionId, Record<number, string>> = {
  chapel: { 2: 'The shelves are full of skulls. Alphabetical.', 3: 'Names and debts in gold leaf. Half are crossed out.', 4: 'Someone has turned the lamps down. Saving oil.', 5: 'Someone is counting. Someone with no lungs.' },
  undercroft: { 2: 'An old debt floated past, going the other way.', 3: 'Something underwater answers to a whistle.', 4: 'The lamps stop here. Mine does not.', 5: 'A boat, a bell, and a queue of nobody.' },
  pit: { 2: 'A shift bell. Nobody alive went in.', 4: 'They are digging for pennies. By hand.' },
  rootvault: { 2: 'The roots move when I hum.', 4: 'Big face in the wall. Asleep, I hope.' },
};
