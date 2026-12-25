/* How far does an ending tell the gender? Counts the nouns of pack/genus-nouns.txt, compounds left out, so that Haus does not count for
   every -haus. The figures named in pack/genus-lesson.js («data») come from here.
   Usage: node tools/genus-stats.mjs              the endings of the lesson and the guide
          node tools/genus-stats.mjs 'ing$' 'ling$' nouns that fit the first expression but not the second, with examples */
import fs from 'node:fs';
const map=new Map();
for(const l of fs.readFileSync(new URL('../pack/genus-nouns.txt',import.meta.url),'utf8').split('\n')){
  const m=l.match(/^([mfn]+) (.*)$/);if(!m)continue;let p='';for(const x of m[2].matchAll(/(\d)(\D+)/g)){p=p.slice(0,+x[1])+x[2];map.set(p,m[1])}}
const low=new Set([...map.keys()].map(w=>w.toLowerCase()));
const compound=w=>{const l=w.toLowerCase();if(w.includes('-'))return true;
  for(let i=3;i<=l.length-3;i++)if(low.has(l.slice(i))&&(low.has(l.slice(0,i))||low.has(l.slice(0,i).replace(/(s|n|en|es|er|e)$/,''))))return true;
  return false};
function count(re,not,show){
  const c={m:[],f:[],n:[],'several':[]};
  for(const[w,g]of map)if(re.test(w)&&!(not&&not.test(w))&&!compound(w))c[g.length>1?'several':g].push(w);
  const n=Object.values(c).reduce((a,x)=>a+x.length,0);
  console.log(`${re.source}${not?' (not '+not.source+')':''}: ${n} nouns, `+Object.entries(c).map(([g,x])=>`${g} ${x.length} (${Math.round(x.length/n*100)}%)`).join(', '));
  if(show)for(const[g,x]of Object.entries(c))console.log('  '+g+': '+x.slice(0,60).join(' '));
}
const[a,b]=process.argv.slice(2);
if(a)count(new RegExp(a),b&&new RegExp(b),true);
else{
  count(/..a$/,/ma$/);count(/ing$/,/ling$|ring$/);
  for(const e of'ett o thek gramm skop at sel ung heit keit schaft ion tät ismus iker ling or us ist ant ent eur är age ade ette ine isse ose itis ei ik ie enz anz ur ig nis tum ma ment um e er'.split(' '))count(new RegExp(e+'$'),e==='ent'?/ment$/:e==='um'?/aum$/:null);
}
