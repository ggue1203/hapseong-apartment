// 사용법: node scripts/build-basics.mjs
// scripts/basics-source.mjs → data/basics.json + public/structures/basics/bNNN.svg
import fs from 'node:fs';
import { SOURCE } from './basics-source.mjs';
import { initDraw, smilesToSvg, fischerSvg } from './lib/draw.mjs';

await initDraw();
fs.mkdirSync('public/structures/basics', { recursive: true });
const out = SOURCE.map(([answer, category, smiles, opts = {}], i) => {
  const id = 'b' + String(i + 1).padStart(3, '0');
  const m = answer.match(/^(.*?)\s*\((.+)\)\s*$/);
  const head = m ? m[1].trim() : answer;
  const parts = m ? m[2].split(',').map(s => s.trim()) : [];
  const b = { id, category, name: opts.name ?? head, answer, aliases: [] };
  if (category === 'aminoacid') { b.code3 = parts[0]; b.code1 = parts[1]; }
  else if (category === 'peptide') { b.sequence = head.replace(/^NH2-|-CO2H$/g, ''); }
  else for (const p of parts) if (!/원환$/.test(p)) b.aliases.push(p);
  if (opts.name && opts.name !== head) b.aliases.push(head);
  b.aliases.push(...(opts.aliases ?? []));
  b.aliases = [...new Set(b.aliases)].filter(a => a !== b.name);
  b.smiles = smiles;
  b.image = `structures/basics/${id}.svg`;
  const svg = opts.fischer ? fischerSvg(opts.fischer) : smilesToSvg(smiles, { attach: !!opts.attach, width: category === 'peptide' ? 560 : 420 });
  fs.writeFileSync(`public/${b.image}`, svg);
  return b;
});
fs.writeFileSync('data/basics.json', JSON.stringify(out, null, 1) + '\n');
console.log('기초 구조', out.length, '개');
