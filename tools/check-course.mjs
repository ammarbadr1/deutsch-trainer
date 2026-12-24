#!/usr/bin/env node
/* Validates course content (pack/course-*.js) against docs/course-guide.md.
   Usage: node tools/check-course.mjs                         (all levels)
          node tools/check-course.mjs a2                      (one level)
          node tools/check-course.mjs [a2] ../english-trainer (another language's pack repository)
   Exit code 1 when an error is found. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2),only=(args.find(a=>/^[a-c][12]$/i.test(a))||'').toLowerCase();
/* the pack to check; js/, index.html and sw.js always come from this repository (the engine) */
const packArg=args.find(a=>!/^[a-c][12]$/i.test(a)),packRoot=packArg?path.resolve(packArg):root,own=packRoot===root;
const files=fs.readdirSync(path.join(packRoot,'pack')).filter(f=>/^course-[a-c][12]\.js$/.test(f)&&(!only||f===`course-${only}.js`));
if(!files.length){console.error('No course files found.');process.exit(1)}

/* GRAMMAR from pack/lang.js */
const pathSrc=fs.readFileSync(path.join(packRoot,'pack/lang.js'),'utf8');
const GRAMMAR=vm.runInNewContext('('+pathSrc.match(/LANG\.GRAMMAR=(\{[\s\S]*?\n\});/)[1]+')');

/* gender.js masc(), to find Arabic it cannot convert */
let masc=null;
try{
  const ctx={LANG:{uiText:null},window:{DT:{S:{profile:{gender:'m'}},on(){},lang:()=>'ar',h:()=>({}),store:{get:()=>null,set:()=>{}}}},document:{addEventListener(){},querySelectorAll:()=>[],body:{}},MutationObserver:class{observe(){}},Node:{},console};
  ctx.window.document=ctx.document;vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root,'js/gender.js'),'utf8'),ctx);
  masc=ctx.window.DT.masc||null;
  if(/\bcode:'ar'/.test(pathSrc))masc=null; // Arabic is taught there: it is not interface text
}catch(e){console.warn('gender.js could not be loaded here; skipping the gender check ('+e.message+')')}

const index=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
let errors=0,warnings=0;
const err=(where,msg)=>{errors++;console.log(`ERROR  ${where}: ${msg}`)};
const warn=(where,msg)=>{warnings++;console.log(`warn   ${where}: ${msg}`)};

for(const f of files){
  const level=f.match(/course-(\w\d)/)[1].toUpperCase();
  if(!index.includes(`pack/${f}`))err(f,'not loaded in index.html');
  if(!sw.includes(`pack/${f}`))err(f,'missing from the SHELL list in sw.js');
  const win={DT:{}};vm.runInNewContext(fs.readFileSync(path.join(packRoot,'pack',f),'utf8'),{window:win});
  const C=(win.DT.COURSE||{})[level];
  if(!Array.isArray(C)){err(f,`does not define D.COURSE.${level}`);continue}
  const G=GRAMMAR[level]||[];
  if(C.length!==G.length)warn(f,`${C.length} lessons for ${G.length} units`);
  const ids=new Set();
  /* start lessons (D.COURSE_START.<LEVEL>): shown before unit 1, not tied to a GRAMMAR unit */
  const S0=((win.DT.COURSE_START||{})[level])||[];
  /* lessons between units (D.COURSE_EXTRA.<LEVEL>): `after` names the unit before it, the grammar comes from that unit or an earlier one */
  const X0=((win.DT.COURSE_EXTRA||{})[level])||[];
  for(const L of X0){const w=`${level} extra ${L.id||'?'}`,gi=G.findIndex(g=>g[0]===L.grammar);if(!(L.after>=1&&L.after<G.length))err(w,'after must be the number of a unit that has a next one');if(L.own?gi>=0:gi<0||gi>=L.after)err(w,L.own?'own:true is for a rule that no other unit teaches':'grammar must be the grammar of a unit up to `after`');if(!/^[a-c][12]-x\d+$/.test(L.id||''))err(w,'id must be <level>-x<n>');if(!L.topic)err(w,'missing topic (a TOPICS id)');if(!L.listen||!L.write)err(w,'it is a unit: needs listen and write')}
  [...S0.map((L,i)=>[L,i,true]),...X0.map((L,i)=>[L,i,true]),...C.map((L,i)=>[L,i,false])].forEach(([L,i,start])=>{
    const w=X0.includes(L)?`${level} extra ${L.id||'?'}`:start?`${level} start ${i+1} (${L.id||'?'})`:`${level} unit ${i+1} (${L.id||'?'})`;
    if(ids.has(L.id))err(w,'duplicate id');ids.add(L.id);
    if(start){if(!L.grammar)err(w,'missing grammar')}
    else if(!G[i]||L.grammar!==G[i][0])err(w,`grammar must be exactly "${G[i]&&G[i][0]}"`);
    for(const k of['title_de','title_ar','context_ar'])if(!L[k])err(w,`missing ${k}`);
    if(!(L.goals_ar||[]).length)err(w,'no goals');
    if((L.text||[]).length<4)err(w,'text needs at least 4 lines');
    if(!(L.questions||[]).length)err(w,'no comprehension questions');
    for(const q of L.questions||[]){if(!q.q_de)err(w,'a question has no q_de (questions must be in the taught language)');if(q.type==='mc'&&!(q.options_de&&q.options_de[q.answer]))err(w,`question "${q.q_de}" has no valid answer`)}
    if((L.chunks||[]).length<6)warn(w,'fewer than 6 chunks');
    const g=L.grammar_box||{};if(!g.head||!(g.rows||[]).length)err(w,'grammar table missing');
    for(const r of g.rows||[])if(g.head&&r.length!==g.head.length)err(w,`grammar row has ${r.length} cells, header has ${g.head.length}`);
    const items=[['exercise',L.exercises||[]],['test',L.test||[]]];
    for(const[kind,xs]of items){
      if(!xs.length)err(w,`no ${kind}s`);
      const gaps=xs.filter(x=>x.type==='gap').length;if(xs.length&&gaps<xs.length/2)warn(w,`${kind}s: only ${gaps} of ${xs.length} are gaps`);
      for(const x of xs){
        const p=x.prompt_de||'';
        if((p.match(/___/g)||[]).length!==1)err(w,`${kind} "${p}" must contain ___ exactly once`);
        if(x.type==='gap'){if(!x.answer_de)err(w,`${kind} "${p}" has no answer_de`);
          const a=String(x.answer_de).split('/')[0].trim().toLowerCase();if(x.hint_ar&&a.length>1&&x.hint_ar.toLowerCase().includes(a))err(w,`hint of "${p}" gives the answer away`)}
        else if(x.type==='mc'){if(!Array.isArray(x.options)||x.options[x.answer]==null)err(w,`${kind} "${p}" has no valid answer`);
          if(new Set(x.options).size!==x.options.length)err(w,`${kind} "${p}" has duplicate options`)}
        else err(w,`${kind} "${p}" has unknown type ${x.type}`);
      }
    }
    if(!L.write)warn(w,'no writing task');if(!L.talk)warn(w,'no conversation task');
    const Ls=L.listen;
    if(!Ls)warn(w,'no listening exercise');
    else{if(!(Ls.lines||[]).length)err(w,'listening has no lines');if((Ls.questions||[]).length<4)warn(w,'listening has fewer than 4 questions');if(!Ls.translation_ar)warn(w,'listening has no translation')}
    /* Arabic that gender.js leaves feminine (source is feminine, so male users would see it) */
    if(masc){
      const ar=[];const walk=(v,k)=>{if(typeof v==='string'){if(/[\u0600-\u06FF]/.test(v)&&!/translation_ar|^ar$/.test(k))ar.push(v)}else if(v&&typeof v==='object')for(const[kk,vv]of Object.entries(v))walk(vv,kk)};walk(L,'');
      for(const s of ar){const m=masc(s);const left=m.match(/[\u0600-\u06FF]+ين(?![\u0600-\u06FF])/g)||[];
        for(const wd of left)if(/^(ت|ي)\S+ين$/.test(wd)&&!/(سنين|عشرين|ثلاثين|أربعين|خمسين|ستين|سبعين|ثمانين|تسعين|الذين|اللذين)/.test(wd))warn(w,`gender.js may leave «${wd}» feminine in: ${m}`)}
    }
  });
  console.log(`${f}: ${C.length} lessons${S0.length?` + ${S0.length} start lesson(s)`:''}${X0.length?` + ${X0.length} between units`:''} checked`);
}
/* a pack whose texts for the learner come in several languages ('English‖Deutsch', LANG.two): every part must be there.
   LANG.PARTS names them ('English‖Deutsch' without it) */
const PARTS=((pathSrc.match(/LANG\.PARTS='([^']+)'/)||[])[1]||'English‖Deutsch').split('‖');
if(/\bLANG\.two=/.test(pathSrc))for(const f of fs.readdirSync(path.join(packRoot,'pack')).filter(f=>/^(course|bank)-[a-c][12]\.js$/.test(f)&&(!only||f.includes(`-${only}.`)))){
  const win={DT:{}};vm.runInNewContext(fs.readFileSync(path.join(packRoot,'pack',f),'utf8'),{window:win});
  const walk=(v,k,w)=>{if(typeof v==='string'){if(!/^ar$|_ar$/.test(k)||!v)return;const p=v.split('‖');if(p.length!==PARTS.length||p.some(x=>!x.trim()))err(f,`${w}: needs '${PARTS.join('‖')}' in ${k}: ${v.slice(0,60)}`)}
    else if(v&&typeof v==='object')for(const[a,b]of Object.entries(v))walk(b,Array.isArray(v)?k:a,v.id||w)};
  walk(win.DT.COURSE||{},'','');walk(win.DT.COURSE_START||{},'','');walk(win.DT.COURSE_EXTRA||{},'','');walk(win.DT.BANK||{},'','')}
/* placement bank (pack/placement-bank.js): used by the placement and level-up tests instead of Gemini */
const bankFile=path.join(packRoot,'pack/placement-bank.js');
if(!only&&fs.existsSync(bankFile)){
  const f='placement-bank.js';
  if(!index.includes(`pack/${f}`))err(f,'not loaded in index.html');
  if(!sw.includes(`pack/${f}`))err(f,'missing from the SHELL list in sw.js');
  const win={DT:{}};vm.runInNewContext(fs.readFileSync(bankFile,'utf8'),{window:win});
  const B=win.DT.PLACEMENT||{},ids=new Set();
  /* explanations: once one question has one, all need one, in every language the pack explains in */
  const all=Object.values(B).flat(),why=all.some(x=>x.explain_ar),parts=((all.find(x=>/‖/.test(x.q_ar||''))||{}).q_ar||'').split('‖').length*(all.some(x=>/‖/.test(x.q_ar||''))?1:0);
  for(const lv of Object.keys(GRAMMAR)){
    if(!own&&!B[lv])continue; // a new language may start with some levels; Gemini writes the others' questions
    const xs=B[lv]||[];const n=t=>xs.filter(x=>x.type===t).length;
    if(n('grammar')<6||n('vocab')<6||n('reading')<3)err(`${f} ${lv}`,`needs at least 6 grammar, 6 vocab, 3 reading (has ${n('grammar')}/${n('vocab')}/${n('reading')})`);
    for(const x of xs){
      const w=`${f} ${lv} ${x.id||'?'}`;
      if(!x.id||ids.has(x.id))err(w,'missing or duplicate id');ids.add(x.id);
      if(!['grammar','vocab','reading'].includes(x.type))err(w,`unknown type ${x.type}`);
      if(!x.q)err(w,'no question');
      if(!Array.isArray(x.options)||x.options.length!==4)err(w,'needs exactly 4 options');
      else{if(new Set(x.options.map(o=>String(o).trim().toLowerCase())).size!==4)err(w,'duplicate options');if(x.options[x.answer]==null)err(w,'answer index is not an option')}
      if((String(x.q).match(/___/g)||[]).length>1)err(w,'question may contain ___ at most once');
      if(x.type==='reading'&&!x.text_de)err(w,'reading item has no text_de');
      if(x.type!=='reading'&&x.text_de)warn(w,'text_de is only for reading items');
      if(why){
        if(!x.explain_ar)err(w,'no explanation (WHY table)');
        else if(parts&&(x.explain_ar.split('‖').length!==parts||x.explain_ar.split('‖').some(t=>!t.trim())))err(w,`explanation needs ${parts} parts separated by ‖`);
        if(x.unit){const[L,k]=x.unit.split('.');if(!(GRAMMAR[L]||[])[+k])err(w,`unit ${x.unit} does not exist`)}
      }
      if(masc&&x.q_ar){const m=masc(x.q_ar);for(const wd of m.match(/[\u0600-\u06FF]+ين(?![\u0600-\u06FF])/g)||[])if(/^(ت|ي)\S+ين$/.test(wd))warn(w,`gender.js may leave «${wd}» feminine in: ${m}`)}
    }
  }
  console.log(`${f}: ${Object.values(B).flat().length} items checked`);
}
/* practice banks (pack/bank-<level>.js → D.BANK.<LEVEL>): unit reading for the path, skills practice, competency listening */
const genderWarn=(w,obj)=>{if(!masc)return;const ar=[];const walk=(v,k)=>{if(typeof v==='string'){if(/[\u0600-\u06FF]/.test(v)&&!/translation_ar|^ar$/.test(k))ar.push(v)}else if(v&&typeof v==='object')for(const[kk,vv]of Object.entries(v))walk(vv,kk)};walk(obj,'');
  for(const s of ar){const m=masc(s);for(const wd of m.match(/[\u0600-\u06FF]+ين(?![\u0600-\u06FF])/g)||[])if(/^(ت|ي)\S+ين$/.test(wd)&&!/(سنين|عشرين|ثلاثين|أربعين|خمسين|ستين|سبعين|ثمانين|تسعين|الذين|اللذين)/.test(wd))warn(w,`gender.js may leave «${wd}» feminine in: ${m}`)}};
const checkQs=(w,qs,{min=4,ar=false}={})=>{
  if((qs||[]).length<min)err(w,`needs at least ${min} questions`);
  for(const q of qs||[]){
    if(ar){if(!q.q_ar)err(w,'question without q_ar');if(!Array.isArray(q.options_ar)||q.options_ar[q.answer]==null)err(w,`question "${q.q_ar}" has no valid answer`);else if(new Set(q.options_ar).size!==q.options_ar.length)err(w,`question "${q.q_ar}" has duplicate options`);continue}
    if(!q.q_de)err(w,'question without q_de');
    if(q.type==='mc'){if(!Array.isArray(q.options_de)||q.options_de[q.answer]==null)err(w,`question "${q.q_de}" has no valid answer`);else if(new Set(q.options_de).size!==q.options_de.length)err(w,`question "${q.q_de}" has duplicate options`)}
    else if(q.type==='tf'){if(typeof q.answer!=='boolean')err(w,`tf "${q.q_de}" needs answer true/false`)}
    else err(w,`question "${q.q_de}" has unknown type ${q.type}`);
  }};
const TOPIC_IDS=(()=>{const c=fs.readFileSync(path.join(packRoot,'pack/lang.js'),'utf8');const m=c.match(/LANG\.TOPICS=\{([\s\S]*?)\n\};/);return m?new Set([...m[1].matchAll(/^\s*([a-z_]+):\[/gm)].map(x=>x[1])):null})();
const shipped=/^LANG\.SHIPPED=true/m.test(fs.readFileSync(path.join(packRoot,'pack/lang.js'),'utf8'));
const bankFiles=fs.readdirSync(path.join(packRoot,'pack')).filter(f=>/^bank-[a-c][12]\.js$/.test(f)&&(!only||f===`bank-${only}.js`));
const allIds=new Set();
for(const f of bankFiles){
  const level=f.match(/bank-(\w\d)/)[1].toUpperCase();
  if(!index.includes(`pack/${f}`))err(f,'not loaded in index.html');
  if(!sw.includes(`pack/${f}`))err(f,'missing from the SHELL list in sw.js');
  const win={DT:{}};vm.runInNewContext(fs.readFileSync(path.join(packRoot,'pack',f),'utf8'),{window:win});
  const B=((win.DT.BANK||{})[level])||null;if(!B){err(f,`does not define D.BANK.${level}`);continue}
  const extra=[],course=(()=>{const cf=path.join(packRoot,'pack',`course-${level.toLowerCase()}.js`);if(!fs.existsSync(cf))return[];const w2={DT:{}};vm.runInNewContext(fs.readFileSync(cf,'utf8'),{window:w2});extra.push(...(((w2.DT.COURSE_EXTRA||{})[level])||[]));return(w2.DT.COURSE||{})[level]||[]})();
  const id=(w,x)=>{if(!x.id||allIds.has(x.id))err(w,`missing or duplicate id ${x.id}`);allIds.add(x.id)};
  const topic=(w,x)=>{if(TOPIC_IDS&&!TOPIC_IDS.has(x.topic))err(w,`unknown topic "${x.topic}"`)};
  const read=(w,x)=>{if(!x.title_de||!x.text_de)err(w,'reading needs title_de and text_de');if(!x.translation_ar)warn(w,'no translation_ar');if((x.glossary||[]).length<4)warn(w,'glossary has fewer than 4 words');checkQs(w,x.questions,{min:5})};
  const listen=(w,x)=>{if(!(x.lines||[]).length)err(w,'no lines');for(const l of x.lines||[]){if(!l.speaker||!l.de)err(w,'line without speaker or de');if(!['m','f'].includes(l.gender))err(w,`line of ${l.speaker} needs gender m or f`)}
    if(new Set((x.lines||[]).map(l=>l.speaker)).size>2)err(w,'at most 2 speakers (TTS limit)')};
  (B.unitRead||[]).forEach((x,i)=>{const w=`${f} unitRead ${i+1} (${x.id||'?'})`;if(x.id!==`${level.toLowerCase()}-${i+1}-read`)err(w,`id must be ${level.toLowerCase()}-${i+1}-read`);id(w,x);read(w,x);genderWarn(w,x)});
  (B.extraRead||[]).forEach(x=>{const w=`${f} extraRead ${x.id||'?'}`;id(w,x);read(w,x);genderWarn(w,x)});
  for(const L of extra){if(!(B.extraRead||[]).some(x=>x.id===L.id+'-read'))err(f,`extraRead has no text ${L.id}-read`);if(TOPIC_IDS&&!TOPIC_IDS.has(L.topic))err(f,`${L.id}: unknown topic "${L.topic}"`)}
  if((B.extraRead||[]).length!==extra.length)err(f,`extraRead has ${(B.extraRead||[]).length} texts for ${extra.length} lessons between units`);
  if(course.length&&(B.unitRead||[]).length!==course.length)err(f,`unitRead has ${(B.unitRead||[]).length} texts for ${course.length} units`);
  const need={listen:['dialog','announce','story'],read:['email','ads','info','story'],write:['email','sms','describe','opinion']};
  for(const x of B.listen||[]){const w=`${f} listen ${x.id||'?'}`;id(w,x);topic(w,x);if(!need.listen.includes(x.kind))err(w,`kind must be ${need.listen.join('|')}`);listen(w,x);if(!x.translation_ar)warn(w,'no translation_ar');checkQs(w,x.questions);genderWarn(w,x)}
  for(const x of B.read||[]){const w=`${f} read ${x.id||'?'}`;id(w,x);topic(w,x);if(!need.read.includes(x.kind))err(w,`kind must be ${need.read.join('|')}`);read(w,x);genderWarn(w,x)}
  for(const x of B.diktat||[]){const w=`${f} diktat ${x.id||'?'}`;id(w,x);topic(w,x);if((x.sentences||[]).length<4)err(w,'needs at least 4 sentences');for(const s of x.sentences||[])if(!s.de||!s.ar)err(w,'sentence needs de and ar');genderWarn(w,x)}
  for(const x of B.write||[]){const w=`${f} write ${x.id||'?'}`;id(w,x);topic(w,x);if(!need.write.includes(x.kind))err(w,`kind must be ${need.write.join('|')}`);if(!x.situation_ar||!x.situation_de||(x.points_de||[]).length<3)err(w,'needs situation_ar, situation_de and 3+ points_de');genderWarn(w,x)}
  for(const x of B.comp||[]){const w=`${f} comp ${x.id||'?'}`;id(w,x);listen(w,x);checkQs(w,x.questions,{min:3,ar:true});genderWarn(w,x)}
  for(const x of B.compRead||[]){const w=`${f} compRead ${x.id||'?'}`;id(w,x);if(!x.title_de||!x.text_de)err(w,'needs title_de and text_de');checkQs(w,x.questions,{min:3,ar:true});genderWarn(w,x)}
  for(const x of B.speak||[]){const w=`${f} speak ${x.id||'?'}`;id(w,x);if(!x.task_ar||!x.task_de||(x.points_de||[]).length!==3)err(w,'needs task_ar, task_de and 3 points_de');genderWarn(w,x)}
  for(const x of B.adapt||[]){const w=`${f} adapt ${x.id||'?'}`;id(w,x);for(const k of['situation_ar','role_de','goal_de','complication_de','opening_de'])if(!x[k])err(w,`no ${k}`);genderWarn(w,x)}
  const n=k=>(B[k]||[]).length;
  if(shipped)for(const[k,m]of[['speak',4],['adapt',3]])if(n(k)<m)err(f,`${k}: needs at least ${m} items (has ${n(k)}), Gemini writes no tasks here`);
  for(const[k,m]of[['listen',8],['read',8],['diktat',5],['write',8],['comp',3],['compRead',3]])if(n(k)<m)err(f,`${k}: needs at least ${m} items (has ${n(k)})`);
  /* the skills page uses a bank item when its topic matches: spread the topics */
  for(const k of['listen','read','write']){const ts=new Set((B[k]||[]).map(x=>x.topic));if(n(k)>=8&&ts.size<6)warn(f,`${k}: only ${ts.size} different topics, spread them wider`)}
  /* the right option must not give itself away as the longest one */
  {let all=0,long=0;for(const k of['unitRead','extraRead','listen','read','comp','compRead'])for(const x of B[k]||[])for(const q of x.questions||[]){const o=q.options_de||q.options_ar;if(!o)continue;all++;const len=o.map(t=>t.length),rest=len.filter((_,i)=>i!==q.answer);if(len[q.answer]>Math.max(...rest))long++}
    if(long>all*.75)warn(f,`the right option is the longest in ${long} of ${all} questions`)}
  console.log(`${f}: ${n('unitRead')} unit texts, ${n('listen')} listen, ${n('read')} read, ${n('diktat')} diktat, ${n('write')} write, ${n('comp')} competency listening, ${n('compRead')} competency reading`);
}
console.log(`\n${errors} error(s), ${warnings} warning(s)`);
process.exit(errors?1:0);
