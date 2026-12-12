// The player's avatar: a chibi coder-wizard drawn in pixel layers (art/sculpt/avatar.py writes
// avatar-art.ts). The learner picks from fixed choices (backend/app/profiles.py AVATAR_CHOICES), never an
// uploaded picture. Layers hold slot tokens ("skin:2", "hair:o"), so one drawing serves every colour.
// The page policy allows no style attributes, so colours are SVG fill attributes, and the idle
// animation is two frames swapped by classes in style.css (still for people who ask for less motion).
import {useMemo} from 'react';
import {AVATAR_ART} from './avatar-art';

export type Avatar = {skin: string; hair: string; hair_colour: string; outfit: string; item: string; outfit_style?: string; hat?: string; eyes?: string};
export const AVATAR_LABELS: Record<keyof Avatar, string> = {
 skin: 'Skin', eyes: 'Eyes', hair: 'Hair', hair_colour: 'Hair colour', outfit_style: 'Outfit', outfit: 'Outfit colour', hat: 'Hat', item: 'Carries',
};
/** The parts added with the pixel avatar are optional on the server; a missing one is drawn as this. */
export const AVATAR_DEFAULTS = {outfit_style: 'robe', hat: 'none', eyes: 'brown'};
export const withDefaults = (a: Avatar): Required<Avatar> => ({...AVATAR_DEFAULTS, ...a} as Required<Avatar>);

type Layer = {legend: string[]; frames: string[][]};
const KEY = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=?@^~!<>:;';

function colourOf(token: string, a: Required<Avatar>): string {
 if (token.startsWith('#')) return token;
 const [slot, tone] = token.split(':');
 const choice = slot === 'skin' ? a.skin : slot === 'hair' ? a.hair_colour : slot === 'cloth' ? a.outfit : a.eyes;
 const ramp = AVATAR_ART.ramps[slot]?.[choice] ?? Object.values(AVATAR_ART.ramps[slot])[0];
 return tone === 'o' ? ramp.outline : tone === 'l' ? ramp.lit : ramp.tones[Number(tone)];
}

/** One frame of one layer as one path per colour, from runs of equal pixels. */
function paths(layer: Layer, frame: number, a: Required<Avatar>): {fill: string; d: string}[] {
 const byColour = new Map<string, string>();
 layer.frames[frame].forEach((row, y) => {
  for (let x = 0; x < row.length; x++) {
   const ch = row[x];
   if (ch === '.') continue;
   let end = x;
   while (row[end + 1] === ch) end++;
   const fill = colourOf(layer.legend[KEY.indexOf(ch)], a);
   byColour.set(fill, (byColour.get(fill) ?? '') + `M${x} ${y}h${end - x + 1}v1h${x - end - 1}z`);
   x = end;
  }
 });
 return [...byColour].map(([fill, d]) => ({fill, d}));
}

export function avatarLayers(a: Required<Avatar>): {group: string; name: string; layer: Layer}[] {
 const order: [string, string][] = [['base', '_'], ['outfit_style', a.outfit_style], ['hair', a.hair], ['hat', a.hat], ['item', a.item]];
 return order.map(([group, name]) => ({group, name, layer: AVATAR_ART.layers[group]?.[name] as Layer | null})).filter(l => l.layer) as {group: string; name: string; layer: Layer}[];
}

/** Words for the avatar, for its accessible name. */
export function describeAvatar(avatar: Avatar): string {
 const a = withDefaults(avatar), w = (s: string) => s.replace(/_/g, ' ');
 const hair = a.hair === 'none' ? 'no hair' : `${w(a.hair_colour)} ${w(a.hair)} hair`;
 return `A pixel coder with ${hair}, ${w(a.eyes)} eyes, a ${w(a.outfit)} ${w(a.outfit_style)}${a.hat !== 'none' ? `, ${w(a.hat)}` : ''}${a.item !== 'none' ? `, carrying a ${w(a.item)}` : ''}`;
}

/** The avatar. label: its accessible name, or false when text beside it says the same. flip: faces left. */
export default function AvatarPicture({avatar, label, className, flip, still}: {avatar: Avatar; label?: string | false; className?: string; flip?: boolean; still?: boolean}) {
 const a = withDefaults(avatar);
 const drawn = useMemo(() => avatarLayers(a).map(l => ({...l, frames: [paths(l.layer, 0, a), paths(l.layer, 1, a)]})), [JSON.stringify(a)]); // eslint-disable-line react-hooks/exhaustive-deps
 const named = label !== false, n = AVATAR_ART.size;
 const group = (frame: number) => drawn.map(l => <g key={l.group} className={l.group === 'hair' && frame === 0 ? `hair-${a.hair_colour}` : l.group}>{l.frames[frame].map(p => <path key={p.fill} fill={p.fill} d={p.d}/>)}</g>);
 return <svg viewBox={`0 0 ${n} ${n}`} shape-rendering="crispEdges" className={'avatar pixel-avatar ' + (still ? 'still ' : '') + (flip ? 'flip ' : '') + (className ?? '')}
  role={named ? 'img' : undefined} aria-label={named ? label ?? describeAvatar(avatar) : undefined} aria-hidden={named ? undefined : true}>
  <g className="f1">{group(0)}</g>
  {!still && <g className="f2">{group(1)}</g>}
 </svg>;
}
