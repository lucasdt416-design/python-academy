'use client';
// Before you wake up: Moss, on a crackly video call, explains the world in a few lines, Pokémon-professor
// style. What the islands run on (code), what companions are, what went wrong (the Hush), and the plan:
// he teaches a little, you try it, things light up. Skippable, and only ever shown once.
import {useEffect, useRef, useState} from 'react';
import AvatarPicture from '../avatar';
import {LOOKS} from './maps';
import {sfx} from '../sound';

type Beat = {who: 'Moss' | 'Pip' | null; text: string; scene: 'static' | 'moss' | 'islands' | 'pip' | 'dark' | 'plan' | 'bye'};
export const PROLOGUE: Beat[] = [
 {who: null, text: '*bzzt* ...*krrsh*...', scene: 'static'},
 {who: 'Moss', text: 'Is this thing on? Hello? Oh! Hello! Hi. Sorry, the camera was pointing at my ceiling.', scene: 'moss'},
 {who: 'Moss', text: 'Welcome to the Archipelago! I’m Moss. Inventor, part-time professor, full-time person who can’t find his glasses.', scene: 'moss'},
 {who: 'Moss', text: '...They’re on my head, aren’t they. Don’t answer that.', scene: 'moss'},
 {who: 'Moss', text: 'Out here, everything runs on code. Lamps, bells, ferries, the clock tower. Tiny programs in Python, telling each thing what to do.', scene: 'islands'},
 {who: 'Pip', text: 'Pip! Pip pip!', scene: 'pip'},
 {who: 'Moss', text: 'And this is Pip! Creatures like Pip are called companions. They get stronger when you understand code. I have a theory why. It’s forty pages long. Nobody has read it.', scene: 'pip'},
 {who: 'Moss', text: 'Then last night, at the stroke of midnight... everything stopped. Every lamp, every bell, every clock. Silent. We’re calling it the Hush.', scene: 'dark'},
 {who: 'Moss', text: 'Lamps don’t switch themselves off. Somebody did this. I don’t know who yet, but I know how to undo it: code that works.', scene: 'dark'},
 {who: 'Moss', text: 'So here’s the plan. I show you a bit of Python. You try it. Something lights back up. Learn it, then do it. Easy! Mostly. Sometimes.', scene: 'plan'},
 {who: 'Moss', text: 'Come to my lab in the morning, apprentice. It’s the one with the blue roof. Don’t be late! ...Actually, be a little late. I need to tidy.', scene: 'bye'},
];

export default function Prologue({onDone}: {onDone: () => void}) {
 const [i, setI] = useState(0), [shown, setShown] = useState(0);
 const beat = PROLOGUE[i], text = useRef<HTMLParagraphElement>(null);
 // the words type themselves out; pressing on finishes the line, then moves on
 useEffect(() => { setShown(0); const t = window.setInterval(() => setShown(n => { if (n >= beat.text.length) { window.clearInterval(t); return n; } return n + 2; }), 22); return () => window.clearInterval(t); }, [i, beat.text.length]);
 const next = () => {
  if (shown < beat.text.length) { setShown(beat.text.length); return; }
  sfx('blip');
  if (i + 1 >= PROLOGUE.length) onDone(); else setI(i + 1);
 };
 useEffect(() => {
  const key = (e: KeyboardEvent) => { if (e.key === 'z' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } else if (e.key === 'Escape') onDone(); };
  window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
 });
 const moss = {...LOOKS.moss, item: 'none', outfit_style: 'jacket'};
 return <div className={`gw-prologue scene-${beat.scene}`} role="dialog" aria-modal="true" aria-label="Prologue" onClick={next}>
  <div className="gw-pro-screen" aria-hidden="true">
   <img className="gw-pro-islands" src="/world/map.svg" alt=""/>
   <span className="gw-pro-scan"/>
   {beat.scene !== 'static' && beat.scene !== 'islands' && beat.scene !== 'dark' && <span className="gw-pro-moss"><AvatarPicture avatar={moss} label={false} still/></span>}
   {(beat.scene === 'pip' || beat.scene === 'plan' || beat.scene === 'bye') && <img className="gw-pro-pip sprite" src="/battle/pip.svg" alt=""/>}
   {beat.scene === 'plan' && <pre className="gw-pro-code"><code>{'lamp = "on"\nprint("Let there be light!")'}</code></pre>}
  </div>
  <div className="gw-talk gw-pro-talk">
   <p className="gw-who">{beat.who ?? ''}</p>
   <p className="gw-text" ref={text} aria-live="polite"><span className="visually-hidden">{beat.text}</span><span aria-hidden="true">{beat.text.slice(0, shown)}<span className="gw-ghost">{beat.text.slice(shown)}</span></span></p>
   <button type="button" className="gw-next" aria-label="Next" onClick={e => { e.stopPropagation(); next(); }}>▼</button>
  </div>
  <button type="button" className="gw-skip" onClick={e => { e.stopPropagation(); onDone(); }}>Skip intro</button>
 </div>;
}
