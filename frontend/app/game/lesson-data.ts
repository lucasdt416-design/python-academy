// A lesson as the game plays it. The same lesson the lesson page shows (GET /api/units/<unit>/lessons),
// cut into what happens in the world: the town's guide teaches it as dialogue, the predict card is a
// question in the talk box, and the code cards happen at the lamp's workbench (game/workbench.tsx).
import type {Catalog} from '../catalog-data';
import type {ErrorHint, Sample} from '../feedback';

export type GameLesson = {
 id: string; title: string; concept: string; unit?: string; check?: string;
 learnTitle: string; learn: string; detail: string;
 example: string; exampleOutput: string; exampleNote: string; exampleInputs: string[];
 question: string; options: string[]; answer: number; why: string;
 guided: string; starter: string; challenge: string; hints: string[]; inputs: string[];
 errorHints?: ErrorHint[]; similarExample?: Sample | null; otherWays?: Sample[];
 exampleFiles?: Record<string, string>; challengeFiles?: Record<string, string>;
 exampleModules?: Record<string, string>; challengeModules?: Record<string, string>;
 selfReview?: unknown;
};

const units = new Map<string, Promise<GameLesson[] | null>>();
let catalog: Promise<Catalog | null> | null = null;
const get = async <T>(path: string): Promise<T | null> => { try { const r = await fetch('/api/' + path); return r.ok ? await r.json() as T : null; } catch { return null; } };

/** One lesson, fetched with the rest of its unit (and kept, so the next lamp in town is instant). */
export async function loadLesson(id: string): Promise<GameLesson | null> {
 catalog ??= get<Catalog>('catalog').then(c => { if (!c) catalog = null; return c; });
 const c = await catalog;
 const unit = c?.courses.flatMap(x => x.units).find(u => u.lessons.some(l => l.id === id));
 if (!unit) return null;
 if (!units.has(unit.id)) units.set(unit.id, get<GameLesson[]>(`units/${unit.id}/lessons`).then(l => { if (!Array.isArray(l)) { units.delete(unit.id); return null; } return l; }));
 return (await units.get(unit.id))?.find(l => l.id === id) ?? null;
}

/** Whether the challenge needs the full lesson page: files to open, the learner's own modules, or a
 * self-review. Everything else is played at the lamp. */
export const needsFullPage = (l: GameLesson) => !!(l.challengeFiles || l.challengeModules || l.selfReview);
/** Whether the worked example needs the full page (it reads files or the learner's modules). */
export const exampleNeedsFullPage = (l: GameLesson) => !!(l.exampleFiles || l.exampleModules);

/**
 * The lesson's teaching text as talk-box lines: each paragraph, then sentences joined until a line
 * would get long. Nothing is reworded, so the game teaches exactly what the lesson page does.
 */
export function teachLines(...texts: string[]): string[] {
 const out: string[] = [];
 for (const text of texts) for (const para of text.split(/\n\s*\n/).map(p => p.replace(/\s+/g, ' ').trim()).filter(Boolean)) {
  // a list keeps its items together, one per line
  const sentences = para.split(/(?<=[.!?:])\s+(?=[A-Z0-9(`"'“])/);
  let line = '';
  for (const s of sentences) {
   if (line && (line + ' ' + s).length > 170) { out.push(line); line = s; }
   else line = line ? line + ' ' + s : s;
  }
  if (line) out.push(line);
 }
 return out;
}
