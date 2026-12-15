// Overworld pets: every companion (and each of its forms) shrunk from its 64-pixel battle sprite to about
// 24 pixels, keeping faces readable. Run from frontend/: node art/overworld/minis.mjs (then minis.py runs).
import sharp from 'sharp';
import {readdirSync, mkdirSync} from 'fs';
import {execFileSync} from 'child_process';
const tmp = '/tmp/pet-minis'; mkdirSync(tmp, {recursive: true});
const jobs = [];
for (const f of readdirSync('public/battle')) if (/^[a-z]+\.svg$/.test(f) && !f.startsWith('stage')) jobs.push(['public/battle/' + f, f.replace('.svg', '')]);
for (const f of readdirSync('public/battle/evo')) jobs.push(['public/battle/evo/' + f, f.replace('.svg', '')]);
await Promise.all(jobs.map(([src, id]) => sharp(src, {density: 7.2}).resize(64, 64, {kernel: 'nearest'}).png().toFile(`${tmp}/${id}.png`)));
execFileSync('python3', ['art/overworld/minis.py', ...jobs.map(([, id]) => `${tmp}/${id}.png=public/game/pets/${id}.png`)], {stdio: 'inherit'});
console.log(`${jobs.length} pets`);
