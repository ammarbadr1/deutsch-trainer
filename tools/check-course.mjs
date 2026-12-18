#!/usr/bin/env node
/* Validates course content (js/course-*.js) against docs/course-guide.md.
   Usage: node tools/check-course.mjs            (all levels)
          node tools/check-course.mjs a2         (one level)
   Exit code 1 when an error is found. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const only=(process.argv[2]||'').toLowerCase();
const files=fs.readdirSync(path.join(root,'js')).filter(f=>/^course-[a-c][12]\.js$/.test(f)&&(!only||f===`course-${only}.js`));
if(!files.length){console.error('No course files found.');process.exit(1)}

/* GRAMMAR from path.js */
const pathSrc=fs.readFileSync(path.join(root,'js/path.js'),'utf8');
const GRAMMAR=vm.runInNewContext('('+pathSrc.match(/const GRAMMAR=(\{[\s\S]*?\n\});/)[1]+')');

/* gender.js masc(), to find Arabic it cannot convert */
let masc=null;
try{
  const ctx={window:{DT:{S:{profile:{gender:'m'}},on(){},lang:()=>'ar',h:()=>({}),store:{get:()=>null,set:()=>{}}}},document:{addEventListener(){},querySelectorAll:()=>[],body:{}},MutationObserver:class{observe(){}},Node:{},console};
  ctx.window.document=ctx.document;vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root,'js/gender.js'),'utf8'),ctx);
  masc=ctx.window.DT.masc||null;
}catch(e){console.warn('gender.js could not be loaded here; skipping the gender check ('+e.message+')')}

const index=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
let errors=0,warnings=0;
const err=(where,msg)=>{errors++;console.log(`ERROR  ${where}: ${msg}`)};
const warn=(where,msg)=>{warnings++;console.log(`warn   ${where}: ${msg}`)};

for(const f of files){
  const level=f.match(/course-(\w\d)/)[1].toUpperCase();
  if(!index.includes(`js/${f}`))err(f,'not loaded in index.html');
  if(!sw.includes(`js/${f}`))err(f,'missing from the SHELL list in sw.js');
  const win={DT:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'js',f),'utf8'),{window:win});
  const C=(win.DT.COURSE||{})[level];
  if(!Array.isArray(C)){err(f,`does not define D.COURSE.${level}`);continue}
  const G=GRAMMAR[level]||[];
  if(C.length!==G.length)warn(f,`${C.length} lessons for ${G.length} units`);
  const ids=new Set();
  C.forEach((L,i)=>{
    const w=`${level} unit ${i+1} (${L.id||'?'})`;
    if(ids.has(L.id))err(w,'duplicate id');ids.add(L.id);
    if(!G[i]||L.grammar!==G[i][0])err(w,`grammar must be exactly "${G[i]&&G[i][0]}"`);
    for(const k of['title_de','title_ar','context_ar'])if(!L[k])err(w,`missing ${k}`);
    if(!(L.goals_ar||[]).length)err(w,'no goals');
    if((L.text||[]).length<4)err(w,'text needs at least 4 lines');
    if(!(L.questions||[]).length)err(w,'no comprehension questions');
    for(const q of L.questions||[]){if(!q.q_de)err(w,'a question has no q_de (questions must be German)');if(q.type==='mc'&&!(q.options_de&&q.options_de[q.answer]))err(w,`question "${q.q_de}" has no valid answer`)}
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
  console.log(`${f}: ${C.length} lessons checked`);
}
/* placement bank (js/placement-bank.js): used by the placement and level-up tests instead of Gemini */
const bankFile=path.join(root,'js/placement-bank.js');
if(!only&&fs.existsSync(bankFile)){
  const f='placement-bank.js';
  if(!index.includes(`js/${f}`))err(f,'not loaded in index.html');
  if(!sw.includes(`js/${f}`))err(f,'missing from the SHELL list in sw.js');
  const win={DT:{}};vm.runInNewContext(fs.readFileSync(bankFile,'utf8'),{window:win});
  const B=win.DT.PLACEMENT||{},ids=new Set();
  for(const lv of Object.keys(GRAMMAR)){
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
      if(masc&&x.q_ar){const m=masc(x.q_ar);for(const wd of m.match(/[\u0600-\u06FF]+ين(?![\u0600-\u06FF])/g)||[])if(/^(ت|ي)\S+ين$/.test(wd))warn(w,`gender.js may leave «${wd}» feminine in: ${m}`)}
    }
  }
  console.log(`${f}: ${Object.values(B).flat().length} items checked`);
}
console.log(`\n${errors} error(s), ${warnings} warning(s)`);
process.exit(errors?1:0);
