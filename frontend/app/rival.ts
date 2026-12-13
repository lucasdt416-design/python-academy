// Kit, the learner's rival (Play mode). Another of Moss's apprentices, one step ahead on the road and loud
// about it. She waits in every town where the learner has finished a lesson and challenges them to a
// friendly battle: the same review questions as any fight, against her companion Embi. Beating her
// gives nothing to keep (no XP, no items: this game has no pay-to-win and no grind for power). It gives
// story: over the towns she goes from showing off to cheering the learner on, and her Embi grows up
// with her (cosmetic, by town).
import type {Avatar} from './avatar';
import type {CompanionId} from './battle-rules';
import type {Line} from './story';

export const RIVAL = {
 id: 'kit' as const,
 name: 'Kit',
 companion: 'embi' as CompanionId,
 look: {skin: 'umber', hair: 'bun', hair_colour: 'auburn', outfit: 'clay', item: 'wand', outfit_style: 'jacket', hat: 'goggles', eyes: 'amber'} as Avatar,
};

/** Embi's look in town i: it evolves at the fourth and the eighth town (as a bond level, for spriteOf). */
export const rivalLevel = (i: number) => i >= 7 ? 4 : i >= 3 ? 2 : 0;

/** Where she stands, by her town's shrine: the first spot of these that is on land. */
export const RIVAL_SPOTS: [number, number][] = [[3, 12], [-3, 12], [15, 3], [-15, 7], [0, -14]];

const CHALLENGE: string[] = [
 'There you are! I’m Kit. Moss says you’re his new apprentice. Funny, he said that to me last spring. Let’s see what you’ve learned. Embi, you’re up!',
 'Oh, you made it to the Shoals. Took you long enough. Embi’s been practising. Battle me!',
 'Kit again. Don’t look so surprised: I’m always one town ahead. Today I’m one battle ahead too.',
 'Hoardhollow’s ledgers are blank and I can’t help. But I can beat you. Embi just evolved, see? Coralflare!',
 'They say the Cliffs echo every mistake. Let’s find out whose.',
 'You’re catching up. I don’t love it. Let’s settle it here.',
 'I read the whole Gearwharf toolbox last night. Did you? Doesn’t matter. Battle!',
 'Look who’s grown! Reefdrake, say hello. Okay, enough hellos. Fight!',
 'I fell into the moor yesterday. Don’t tell Moss. Do battle me, though.',
 'Something in this town keeps whispering “Corvane.” I don’t like it. A battle will clear my head.',
 'Second to last town. Whoever wins this one gets to walk in front tomorrow.',
 'Last one before the Archive. You and me, one more time, for old times’ sake.',
];
const BEATEN: string[] = [
 'Huh. Beginner’s luck. Embi’s fine, by the way. Next town, I won’t go easy.',
 'Okay, okay. You know your stuff. Don’t let it go to your head.',
 'How are you so fast at this? Teach me sometime. Not now. Later.',
 'Coralflare wants a rematch, but I told it to wait. You earned this one.',
 'The Cliffs didn’t echo a single mistake of yours. Annoying.',
 'Fine. You’re caught up. Let’s walk the next stretch together, at least as far as the bridge.',
 'You borrowed the right tools and I built my own wrench. That’s what I get.',
 'Reefdrake’s sulking. I’m not. I’m proud of you. Don’t make it weird.',
 'You beat me even soggy. Respect.',
 'Whatever Corvane is planning, I’m glad you’re on our side.',
 'Walk in front, then. I’ll be right behind you, in case anything goes wrong.',
 'When you face the Archivist, I’m coming too. No arguing. That’s what rivals are for.',
];
const LOST = 'Ha! Embi wins this one. Go practise, then come back. I’ll be right here.';

export const challengeLines = (i: number): Line[] => [{who: 'kit', text: CHALLENGE[i % CHALLENGE.length]}];
export const beatenLines = (i: number): Line[] => [{who: 'kit', text: BEATEN[i % BEATEN.length]}];
export const lostLines = (): Line[] => [{who: 'kit', text: LOST}];
export const rivalSeenId = (i: number) => `rival:${i}`;
