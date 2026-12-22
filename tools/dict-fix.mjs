#!/usr/bin/env node
/* dict-fix.mjs — corrects Arabic meanings in dict/ (see tools/dict-fixes.json) and takes Latin transcriptions in
   brackets out of them: «مفتاح (miftāḥ)» → «مفتاح». Safe to run again. tools/update-dict.sh calls it after a refresh. */
import fs from 'node:fs';
import path from 'node:path';
import {shardKey} from '../js/vendor/de-de-ar.js';
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'dict'),idx=JSON.parse(fs.readFileSync(path.join(dir,'index.json'),'utf8'));
const {fixes,add=[],remove=[]}=JSON.parse(fs.readFileSync(path.join(root,'tools/dict-fixes.json'),'utf8'));
const split=new Set(idx.split),keyOf=w=>{let k=shardKey(w,idx.shardKeyLength);while(split.has(k))k=shardKey(w,k.length+1);return k};
const byShard=new Map();for(const f of fixes){const k=keyOf(f[0]);byShard.set(k,[...(byShard.get(k)||[]),f])}
const shardsOf=new Set([...add,...remove].map(x=>keyOf(x[0])));
const stripLatin=s=>s.replace(/\s*\([^()\u0600-\u06FF]*[A-Za-z][^()\u0600-\u06FF]*\)/g,'').trim();
/* dict/fixed.json: {word in small letters: {wrong: right}}, for cards saved with the wrong meaning (js/gloss.js) */
const listFile=path.join(dir,'fixed.json'),list=fs.existsSync(listFile)?JSON.parse(fs.readFileSync(listFile,'utf8')):{};
const note=(w,from,to)=>{(list[w.toLowerCase()]??={})[from]=to};for(const f of fixes)note(...f);
let changed=0;const missing=[];
for(const k of idx.shards){
  const file=path.join(dir,'shards',k+'.json'),raw=fs.readFileSync(file,'utf8');const d=JSON.parse(raw);let n=0;
  const senses=w=>((d.entries[w]||{}).parts||[]).flatMap(p=>p.senses||[]);
  for(const[w,from,to]of byShard.get(k)||[]){const ss=senses(w),hit=ss.filter(s=>s.ar===from);
    if(!hit.length&&!ss.some(s=>s.ar===to))missing.push(`${w}: ${from}`);for(const s of hit){s.ar=to;n++}}
  for(const w of Object.keys(d.entries))for(const s of senses(w)){if(!s.ar||!/[A-Za-z]/.test(s.ar))continue;const t=stripLatin(s.ar);if(t&&t!==s.ar&&/[\u0621-\u064A]/.test(t)){note(w,s.ar,t);s.ar=t;n++}}
  if(shardsOf.has(k)){ // «den» was the unit Denier with the meaning of the relative pronoun
    for(const[w,part]of add){const e=keyOf(w)===k&&d.entries[w];if(e&&!senses(w).some(s=>s.de===part.senses[0].de)){e.parts.unshift(part);n++}}
    for(const[w,de]of remove){const e=keyOf(w)===k&&d.entries[w];if(e){const m=e.parts.length;e.parts=e.parts.filter(p=>!(p.senses||[]).every(s=>s.de===de));n+=m-e.parts.length}}}
  if(n){changed+=n;fs.writeFileSync(file,JSON.stringify(d)+(raw.endsWith('\n')?'\n':''))}
}
fs.writeFileSync(listFile,JSON.stringify(list)+'\n');
console.log(`dict-fix: ${changed} meanings corrected`);
if(missing.length)console.warn('not found any more (remove from tools/dict-fixes.json or adapt):\n  '+missing.join('\n  '));
