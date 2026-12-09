'use client';
// The story on the lesson page (docs/plan/story.md section 6): a strip above a lesson's first card with
// the region and that lesson's line of story, a short scene when a unit opens, and one when it is
// finished. The story never blocks a lesson: a scene can be skipped, and it opens by itself only once
// per unit, on the unit's first lesson.
import {useEffect, useRef, useState} from 'react';
import {type Line, SPEAKERS, beatFor, regionFor} from './story';

const SEEN = 'story-seen:';
function seen(key: string): boolean {try {return localStorage.getItem(SEEN + key) === '1';} catch {return false;}}
function markSeen(key: string) {try {localStorage.setItem(SEEN + key, '1');} catch {/* private mode: the scene can open again */}}

/** A line in *asterisks* is an action, not speech: shown in italics, without the asterisks. */
function LineText({line}: {line: Line}) {
 const action = /^\*.*\*$/.test(line.text);
 return action ? <em>{line.text.slice(1, -1)}</em> : <>{line.text}</>;
}

/** A scene, one line at a time. Back, Next and Skip are ordinary buttons; the line is announced politely. */
export function StoryScene({lines, title, onClose, focus = false}: {lines: Line[]; title: string; onClose: () => void; focus?: boolean}) {
 const [at, setAt] = useState(0), next = useRef<HTMLButtonElement>(null);
 // Focus moves to the scene only when the learner opened it; a scene that opens by itself leaves focus alone.
 useEffect(() => {if (focus) next.current?.focus();}, [focus]);
 const line = lines[at], speaker = SPEAKERS[line.who], last = at === lines.length - 1;
 return <section className="story-scene" aria-label={title}>
  <p className="kicker">{title}</p>
  <div className={'story-line' + (line.who === 'narrator' ? ' narrator' : '') + (line.who === 'corvane' ? ' villain' : '')} aria-live="polite">
   {speaker.name && <p className="story-speaker"><strong>{speaker.name}</strong><span> · {speaker.role}</span></p>}
   <p className="story-text"><LineText line={line}/></p>
  </div>
  <div className="story-controls">
   <span className="story-count">{at + 1} / {lines.length}</span>
   <button type="button" disabled={at === 0} onClick={() => setAt(a => a - 1)}>Back</button>
   <button type="button" ref={next} className="primary" onClick={() => last ? onClose() : setAt(a => a + 1)}>{last ? 'Done' : 'Next'}</button>
   {!last && <button type="button" className="story-skip" onClick={onClose}>Skip the story</button>}
  </div>
 </section>;
}

/** Above a lesson's first card: where the unit is set, this lesson's line of story, and the unit's opening scene. */
export function StoryStrip({unit, lesson, firstLesson}: {unit: string; lesson: string; firstLesson: boolean}) {
 const region = regionFor(unit), beat = beatFor(lesson), [open, setOpen] = useState<false | 'auto' | 'asked'>(false);
 // The opening scene plays by itself once, on the unit's first lesson. After that it is one click away.
 useEffect(() => {if (region && firstLesson && !seen(unit)) setOpen('auto');}, [unit, firstLesson, region]);
 if (!region) return null;
 const close = () => {markSeen(unit); setOpen(false);};
 if (open) return <StoryScene key={unit} lines={region.intro} title={region.name} onClose={close} focus={open === 'asked'}/>;
 return <aside className="story-strip" aria-label="Story">
  <p className="story-place"><strong>{region.name}</strong> · {region.trouble}</p>
  {beat && <p className="story-beat">{beat}</p>}
  <button type="button" className="btn small" onClick={() => setOpen('asked')}>Replay the scene</button>
 </aside>;
}

/** When every lesson in the unit is finished: the unit's closing scene, which can be replayed. */
export function StoryOutro({unit}: {unit: string}) {
 const region = regionFor(unit), [open, setOpen] = useState<false | 'auto' | 'asked'>(false);
 useEffect(() => {if (region && !seen(unit + ':end')) setOpen('auto');}, [unit, region]);
 if (!region) return null;
 if (open) return <StoryScene lines={region.outro} title={`${region.name}: the end of the chapter`} onClose={() => {markSeen(unit + ':end'); setOpen(false);}} focus={open === 'asked'}/>;
 return <p className="story-replay"><button type="button" className="btn small" onClick={() => setOpen('asked')}>Replay the end of {region.name}</button></p>;
}
