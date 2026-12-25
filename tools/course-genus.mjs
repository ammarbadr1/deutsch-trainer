/* Writes pack/course-genus.js: for every unit of the learning path, its 20 most important nouns with their gender and meaning, for the
   optional exercise «جنس الكلمة» at the end of the unit (Ammar, 2026-12-23). Run after changing a course unit or the dictionary:
   node tools/course-genus.mjs
   A noun counts when the dictionary (dict/) gives it one gender only. Its weight: taught in the unit's word list (listening words, chunks)
   3, in the lesson text or the unit's reading text 2, in exercises, test and listening 1; one point more when the pack's word list for
   the level (pack/genus-bank.js) has it. A capital word at the start of a sentence counts only when it also stands inside one
   (Danke, Sehr…). The meaning comes from the unit's own words when they give one, else from the dictionary. No Gemini. */
import fs from 'node:fs';
const root=new URL('..',import.meta.url).pathname,N=20,LV=['A1','A2','B1','B2','C1','C2'];
globalThis.window={DT:{},LANG:{}};globalThis.self=window;globalThis.LANG=window.LANG;
const load=f=>{const p=root+f;if(fs.existsSync(p))(0,eval)(fs.readFileSync(p,'utf8'))};
for(const l of LV){load(`pack/course-${l.toLowerCase()}.js`);load(`pack/bank-${l.toLowerCase()}.js`)}
load('pack/genus-bank.js');
const C=window.DT.COURSE,X=window.DT.COURSE_EXTRA||{},B=window.DT.BANK||{},G=window.LANG.GENUS;
/* the dictionary: lower-case form → nouns with one gender */
/* checked by hand: «Word=gender:meaning» decides, «-Word» leaves it out */
const HAND=fs.readFileSync(root+'tools/course-genus-ar.txt','utf8').split('\n').filter(l=>l&&l[0]!=='#');
const SKIP=new Set(HAND.filter(l=>l[0]==='-').map(l=>l.slice(1).trim()));
const OK=new Map(HAND.filter(l=>l[0]!=='-').map(l=>{const m=l.match(/^(\S+)=([mfn]):(.+)$/);if(!m)throw new Error('course-genus-ar.txt: '+l);return[m[1],{g:m[2],ar:m[3].trim()}]}));
const GEN={der:'m',die:'f',das:'n'},noun=new Map(),form=new Map(),dir=root+'dict/shards/';
for(const f of fs.readdirSync(dir))for(const e of Object.values(JSON.parse(fs.readFileSync(dir+f,'utf8')).entries)){
  if(!/^[A-ZÄÖÜ][a-zäöüß]+$/.test(e.word))continue;
  const ps=(e.parts||[]).filter(p=>p.pos==='Substantiv'&&GEN[p.genus]);if(!ps.length||SKIP.has(e.word))continue;
  /* languages and pronouns are no nouns to learn here (Deutsch, Er); places and names are left out in course-genus-ar.txt */
  const pos=new Set(e.parts.map(p=>p.pos));if(pos.has('Adjektiv')||pos.has('Personalpronomen'))continue;
  /* the first meaning's gender (der Tag, not das Tag of HTML); a noun whose genders are both common is left out in course-genus-ar.txt */
  const gs=[GEN[ps[0].genus]];if(noun.has(e.word))continue;
  const ar=((ps[0].senses||[]).find(s=>s.ar)||{}).ar||'';
  noun.set(e.word,{g:gs[0],ar:ar.replace(/[\u064B-\u0652]/g,'').split(/[،,;(]/)[0].trim()});
  for(const x of[e.word,...(e.forms||[])])if(/^[A-ZÄÖÜ]/.test(x))(form.get(x)||form.set(x,[]).get(x)).push([e.word,ps[0].plural]);
}
/* a form → its noun: the noun itself, else the one whose plural it is (Tabletten → Tablette, not Tablett), else the first */
const lemma=new Map([...form].map(([x,c])=>[x,noun.has(x)?x:(c.find(([,pl])=>pl===x)||c[0])[0]]));
const bank=l=>new Set(((G&&G.words[l])||[]).map(x=>x[0]));
const strip=s=>String(s||'').replace(/\[\[|\]\]/g,'').replace(/___/g,' ');
function unit(l,i,u){
  const w=new Map(),mean=new Map(),inner=new Set(),starts=[];
  const add=(text,weight)=>{
    for(const sent of strip(text).split(/(?<=[.!?:…])\s+|\n+/)){
      const toks=[...sent.matchAll(/[A-Za-zÄÖÜäöüß]+/g)].map(m=>m[0]);
      toks.forEach((t,k)=>{if(!/^[A-ZÄÖÜ][a-zäöüß]+$/.test(t))return;const n=lemma.get(t);if(!n)return;
        if(k===0)starts.push([n,weight]);else{inner.add(n);w.set(n,(w.get(n)||0)+weight)}});
    }};
  const taught=(de,ar)=>{const m=strip(de).match(/^(der|die|das)\s+([A-ZÄÖÜ][a-zäöüß]+)$/);if(m&&noun.has(m[2])&&noun.get(m[2]).g===GEN[m[1]]&&ar)mean.set(m[2],String(ar).replace(/[\u064B-\u0652]/g,'').trim());add(de,3)};
  for(const x of(u.listen&&u.listen.words)||[])taught(x.de,x.ar);
  for(const x of u.chunks||[])taught(x.de,x.ar);
  for(const x of u.text||[])add(x.de,2);
  const r=i==null?((B[l]||{}).extraRead||[]).find(x=>x.id===u.id+'-read'):((B[l]||{}).unitRead||[])[i];if(r)add(r.text_de,2);
  for(const x of[...(u.exercises||[]),...(u.test||[])])add([x.prompt_de,x.answer_de,...(x.options||[]),...(x.options_de||[])].join(' . '),1);
  for(const x of(u.listen&&u.listen.lines)||[])add(x.de,1);
  for(const x of u.questions||[])add([x.q_de,...(x.options_de||[])].join(' . '),1);
  for(const[n,weight]of starts)if(inner.has(n))w.set(n,(w.get(n)||0)+weight);
  const lv=bank(l);for(const n of w.keys())if(lv.has(n))w.set(n,w.get(n)+1);
  return[...w].filter(([n])=>OK.has(n)||mean.get(n)||noun.get(n).ar).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,N)
    .map(([n])=>{const x=OK.get(n);if(!x)unchecked.add(n);return`${x?x.g:noun.get(n).g}:${n}=${(x?x.ar:mean.get(n)||noun.get(n).ar).replace(/[;=]/g,' ')}`});
}
const out={},unchecked=new Set();let few=[];
for(const l of LV)[...(C[l]||[]).map((u,i)=>[u,i]),...(X[l]||[]).map(u=>[u,null])].forEach(([u,i])=>{const xs=unit(l,i,u);out[u.id]=xs.join(';');if(xs.length<N)few.push(u.id+' '+xs.length)});
fs.writeFileSync(root+'pack/course-genus.js',`/* course-genus.js — the 20 most important nouns of each unit of the learning path, for the optional exercise «جنس الكلمة»
   at the end of a unit (js/path.js, js/genus.js). Made by tools/course-genus.mjs from the units and the dictionary (Wiktionary
   contributors, CC BY-SA 4.0); do not edit by hand. 'gender:Word=meaning;…' per unit. */
(()=>{if(window.LANG&&LANG.GENUS)LANG.GENUS.units=${JSON.stringify(out,null,0).replace(/","/g,'",\n"')};})();
`);
console.log(Object.keys(out).length+' units'+(few.length?'; fewer than '+N+': '+few.join(', '):''));
if(unchecked.size)console.log('Not in tools/course-genus-ar.txt yet, add them: '+[...unchecked].join(' '));
