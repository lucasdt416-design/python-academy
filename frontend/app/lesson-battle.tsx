'use client';
// The lesson battle strip (handoff 74): a lesson is a fight against its unit's creature, frozen by the Hush.
// Each of the first four cards lands a hit as the learner moves past it, and the challenge card's code
// is the finishing spell: it lands only when every check passes. So the long part of a lesson, writing
// the program, is the big moment rather than a chore after the fun.
//
// It is a picture of progress the lesson page already has (which card, whether the check passed), and
// nothing more: no XP, no saving, no new state on the server. Wrong answers never take a hit back.
import {useEffect, useState} from 'react';
import {CreaturePicture} from './arena';
import {COMPANIONS, STARTERS, type CompanionId} from './battle-rules';
import {CREATURE_NAMES} from './creatures';

export const HITS = 5;

/** Hits landed at a card (0 to 4), with or without a passed check on the challenge card. */
export const hitsAt = (stage: number, passed: boolean): number => Math.min(HITS, Math.max(0, stage) + (stage >= 4 && passed ? 1 : 0));

export function battleLine(name: string, stage: number, passed: boolean): string {
 const hits = hitsAt(stage, passed);
 if (hits >= HITS) return `Finishing spell! Your code lands the last hit, and the Hush lifts from the ${name}. Meet it again any time in the arena.`;
 if (stage >= 4) return `One hit left. Your code is the finishing spell: when every check passes, it lands.`;
 if (stage === 0) return `A ${name}, frozen grey by the Hush, blocks the way. Every card you finish lands a hit.`;
 return `${hits} of ${HITS} hits landed. ${HITS - hits - 1 > 0 ? `${HITS - hits - 1} more ${HITS - hits - 1 === 1 ? 'card' : 'cards'}, then your code finishes it.` : 'Next, your code finishes it.'}`;
}

export default function LessonBattle({unit, stage, passed}: {unit: string; stage: number; passed: boolean}) {
 const name = CREATURE_NAMES[unit];
 // The companion beside you: the starter picked in the arena (kept in this browser), or Pip.
 const [buddy, setBuddy] = useState<CompanionId>('pip');
 useEffect(() => { try { const s = localStorage.getItem('arena.starter') as CompanionId | null; if (s && STARTERS.includes(s)) setBuddy(s); } catch { /* private mode: Pip */ } }, []);
 if (!name) return null;
 const hits = hitsAt(stage, passed), freed = hits >= HITS;
 return <aside className={'lesson-battle' + (freed ? ' freed' : '')} aria-labelledby="lesson-battle-title">
  <h2 id="lesson-battle-title" className="visually-hidden">Lesson battle</h2>
  <img key={`b${hits}`} className={'lb-buddy sprite' + (hits ? ' lunge' : '')} src={`/battle/${buddy}.svg`} alt={`${COMPANIONS[buddy].name}, your companion`}/>
  <div className="lb-mid">
   <p className="lb-hp" role="img" aria-label={`The ${name}: ${HITS - hits} of ${HITS} hits left`}>
    {Array.from({length: HITS}, (_, i) => <span key={i} className={'lb-pip' + (i < HITS - hits ? ' on' : '') + (i === HITS - 1 ? ' last' : '')} aria-hidden="true"/>)}
   </p>
   <p className="lb-line" aria-live="polite">{battleLine(name, stage, passed)}</p>
   {freed && <a className="btn small" href={`/practice?unit=${unit}`}>Battle the {name} in the arena</a>}
  </div>
  <div className="lb-foe"><CreaturePicture unit={unit} hurt={hits} hush={freed ? 0 : 4 - Math.floor(hits * 4 / HITS)} tamed={freed} label={`The ${name}${freed ? ', free of the Hush' : ', frozen by the Hush'}`}/></div>
 </aside>;
}
