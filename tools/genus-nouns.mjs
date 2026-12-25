/* Writes pack/genus-nouns.txt: every noun of the dictionary with its gender, for the exercise «جنس الكلمة» (pack/genus-bank.js).
   Run after tools/update-dict.sh: node tools/genus-nouns.mjs
   One line per gender (m, f, n, or several letters for a noun with several genders), a space, then the sorted nouns; each is written
   as the number of letters it shares with the noun before it (0–9) and the rest. */
import fs from 'node:fs';
const root=new URL('..',import.meta.url).pathname,dir=root+'dict/shards/',G={der:'m',die:'f',das:'n'},lines={};
for(const f of fs.readdirSync(dir))for(const e of Object.values(JSON.parse(fs.readFileSync(dir+f,'utf8')).entries)){
  if(!/^[A-ZÄÖÜ][A-Za-zÄÖÜäöüß-]+$/.test(e.word))continue;
  const g=['der','die','das'].filter(a=>(e.parts||[]).some(p=>p.pos==='Substantiv'&&String(p.genus).split('/').includes(a))).map(a=>G[a]).join('');
  if(g)(lines[g]??=new Set()).add(e.word);
}
const pack=ws=>{let p='';return ws.map(w=>{let i=0;while(i<9&&i<p.length&&w[i]===p[i])i++;p=w;return i+w.slice(i)}).join('')};
const out=Object.keys(lines).sort().map(g=>g+' '+pack([...lines[g]].sort())).join('\n');
fs.writeFileSync(root+'pack/genus-nouns.txt','# Nouns and genders from the dictionary in dict/ (Wiktionary contributors, CC BY-SA 4.0). Made by tools/genus-nouns.mjs\n'+out+'\n');
console.log(Object.values(lines).reduce((n,s)=>n+s.size,0)+' nouns, '+out.length+' characters');
