#!/usr/bin/env node
/* Checks the grammar map and the lessons of the Grammar Learning Engine: relations, circles, skills, questions, answers, errors, tests.
   Usage: node tools/check-grammar.mjs [pack repo folder]. A pack without a map (LANG.GRAM) is fine. Exit code 1 when an error is found. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export function loadGrammar(dir=root){
  const c=vm.createContext({console});c.window=c;c.globalThis=c;const run=f=>vm.runInContext(fs.readFileSync(f,'utf8'),c,{filename:f});
  run(path.join(dir,'pack/lang.js'));
  const fsx=['map','kit','passiv','a1','a2','b1','b2','c1','c2'].map(x=>`grammar-${x}.js`).filter(f=>fs.existsSync(path.join(dir,'pack',f)));
  run(path.join(root,'js/gle-kit.js'));
  for(const f of fsx)run(path.join(dir,'pack',f));
  for(const f of['gle-graph','gle-learner','gle-activity','gle-engine'])run(path.join(root,'js',f+'.js'));
  packNorm=c.LANG.norm||null;
  return{GLE:c.GLE,LANG:c.LANG,pack:c.LANG.GRAM||null};
}
let packNorm=null; // LANG.norm of the pack, as in js/core.js
export const norm=s=>(packNorm?packNorm(String(s||'')):String(s||'')).toLowerCase().replace(/[.,!?;:"'„“»«()\-–]/g,' ').replace(/\s+/g,' ').trim(); // as in js/core.js
export function check({GLE,pack}){
  if(!pack)return[];const env={norm,detect:pack.detect,lang:'ar'},E=GLE.engine(pack,env),err=[...E.validate()];
  for(const a of pack.activities){const w=`activity ${a.activity_id}`,k=GLE.KINDS[a.activity_type];if(!k)continue;
    /* the engine must accept its own answers, and no known error may be a right answer */
    if(a.activity_type==='free_production'){if(!k.judge(a,a.model,env).ok)err.push(`${w}: the model text is not accepted`)}
    else if(!a.options&&!a.pairs)for(const x of[a.correct_answer,...(a.accepted_answers||[])])if(!k.judge(a,x,env).ok)err.push(`${w}: «${x}» is not accepted`);
    for(const c of a.common_errors||[])if(c.option===a.correct_answer&&a.options||c.answer&&k.judge(a,c.answer,env).ok)err.push(`${w}: a right answer is listed as an error`);
    if(a.source&&a.activity_type==='error_correction'&&!GLE.findError(a,{given:a.source},env,pack)&&(a.common_errors||[]).length)err.push(`${w}: the error in «${a.source}» is not recognised`)}
  /* texts: every text object has the languages the pack uses everywhere else */
  const[l1,l2]=pack.langs||['ar','de'];
  const walk=(x,at)=>{if(!x||typeof x!=='object')return;if(Array.isArray(x))return x.forEach((y,i)=>walk(y,at));if(l1 in x&&l2 in x&&Object.keys(x).length===2&&(!x[l1]||!x[l2])&&!/bridge/.test(at))err.push(`${at}: a text lacks a language`);for(const[k,v]of Object.entries(x))if(k!=='tr')walk(v,at)};
  for(const k of['concepts','skills','activities'])for(const x of pack[k])walk(x,x.activity_id||x.skill_id||x.grammar_id);for(const k of['cards','errors'])for(const[id,x]of Object.entries(pack[k]))walk(x,id);
  return err;
}
if(process.argv[1]&&fs.realpathSync(process.argv[1])===fileURLToPath(import.meta.url)){
  const G=loadGrammar(path.resolve(process.argv[2]||root)),err=check(G);err.forEach(e=>console.error('ERROR '+e));
  if(!err.length)console.log(G.pack?`Grammar OK: ${G.pack.concepts.length} concepts, ${G.pack.relations.length} relations, ${G.pack.skills.length} skills, ${G.pack.activities.length} questions, ${G.pack.lessons.length} lesson(s)`:'No grammar map in this pack');
  process.exitCode=err.length?1:0;
}
