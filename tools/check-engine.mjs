#!/usr/bin/env node
/* Keeps the engine (js/) free of German, and checks that a language pack has everything the engine asks for.
   Usage: node tools/check-engine.mjs [pack repo folder …]      (no folder: this repository's own pack)
   Exit code 1 when an error is found. Run it before every release; see docs/engine.md. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
/* runs pack/lang.js and pack/prompts.js without a browser and returns LANG */
export function loadPack(dir){
  const win={};const ctx=vm.createContext({window:win,console});
  for(const f of['lang.js','prompts.js','genus-bank.js','genus-lesson.js','verbs.js'])if(!/^(genus-|verbs)/.test(f)||fs.existsSync(path.join(dir,'pack',f)))vm.runInContext(fs.readFileSync(path.join(dir,'pack',f),'utf8'),ctx,{filename:'pack/'+f});
  return win.LANG;
}

const CONTENT=/^i18n(-data)?\.js$|^gender\.js$/;
/* German that may stay in the engine: labels of the interface language, letter classes, field and file names */
const ALLOWED=[/^Deutsch$/,/^App auf Deutsch$/,/Choose the app language/,/^Wähle die Sprache der App$/,/^\(\^\|\[\^A-Za-z/,/^A-Za-zÄÖÜäöüß$/,/^de$/,/^deutsch-trainer-61b8e/ /* the shared Firebase project */,/^https:\/\/ammarbadr1\.github\.io\/deutsch-trainer\/(auth|privacy)\.html$/ /* one return address for Google and one privacy page for all apps */,/\(\?<!\[A-Za-z/];
const GERMAN=/\b(richtig|falsch|Schreib\w*|Antwort|Kapitel|Seiten|Inhalt|Was|Meine|Wer|der|die|das|und|ist|nicht|Gib|Niveau|eine[nmr]?|Erstelle|für|Lernerin\w*|deutsch\w*|Deutsch\w*|German)\b/;
const AR=/[\u0600-\u06FF]/;
/* settings a pack may leave out (docs/engine.md) */
const OPTIONAL=new Set(['two','rtl','letters','norm','keyboard','ABC_FORMS','latin','latinDir','spoken','FORMS','COMBO_GAP','ABC_SIGNS','LATIN_NOTE','font','gendered','GENUS','VERBS','isVerb','REPEATS','SHIPPED','CAT_LESSONS','GRAM','MAP','NOT_GRAMMAR']);

/* the same for texts in pack/prompts.js */
const OPTIONAL_P=new Set(['reviewQuestions']);

/* string and template literals of a file, comments and regular expressions left out */
function strings(s){
  const out=[];let i=0,line=1,prev='';
  const nl=t=>{for(const c of t)if(c==='\n')line++};
  while(i<s.length){const c=s[i];
    if(c==='\n'){line++;i++;continue}
    if(c==='/'&&s[i+1]==='/'){while(i<s.length&&s[i]!=='\n')i++;continue}
    if(c==='/'&&s[i+1]==='*'){const e=s.indexOf('*/',i+2)+2;nl(s.slice(i,e));i=e;continue}
    if(c==='/'&&/[(,=:[!&|?{};+\n>]|^$|return$/.test(prev)){let k=i+1,cls=false;for(;k<s.length;k++){if(s[k]==='\\'){k++;continue}if(s[k]==='[')cls=true;else if(s[k]===']')cls=false;else if(s[k]==='/'&&!cls)break}i=k+1;prev=')';continue}
    if(c==="'"||c==='"'||c==='`'){let k=i+1;for(;k<s.length&&s[k]!==c;k++)if(s[k]==='\\')k++;const t=s.slice(i+1,k);out.push({line,text:c==='`'?t.replace(/\$\{[^}]*\}/g,'…'):t});nl(t);i=k+1;prev=')';continue}
    if(!/\s/.test(c))prev=/[A-Za-z]/.test(c)?(/[A-Za-z]/.test(s[i-1]||'')?prev+c:c):c;
    i++}
  return out;
}

function main(){
  let errors=0;const err=m=>{errors++;console.error('ERROR '+m)};
  const files=fs.readdirSync(path.join(root,'js')).filter(f=>f.endsWith('.js'));
  const used=new Map(),usedP=new Map();const use=(m,k,f)=>m.set(k,(m.get(k)||new Set()).add(f));
  for(const f of files){const s=fs.readFileSync(path.join(root,'js',f),'utf8');
    if(f!=='i18n-data.js'){for(const m of s.matchAll(/\bLANG\.P\.(\w+)/g))use(usedP,m[1],f);for(const m of s.matchAll(/\bLANG\.(\w+)(?:\.(\w+))?/g))if(m[1]!=='P')use(used,['app','re','has'].includes(m[1])&&m[2]?m[1]+'.'+m[2]:m[1],f)}
    if(CONTENT.test(f))continue;
    for(const x of strings(s)){if(AR.test(x.text)||ALLOWED.some(r=>r.test(x.text))||!GERMAN.test(x.text))continue;err(`js/${f}:${x.line} German text in the engine, move it to pack/: «${x.text.slice(0,70)}»`)}
  }
  /* index.html and sw.js list the same scripts */
  const html=[...fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
  if(/<script(?![^>]*\ssrc=)|\son[a-z]+="/i.test(fs.readFileSync(path.join(root,'index.html'),'utf8')))err('index.html: inline script or handler; the content policy blocks it');
  for(const f of html){if(!sw.includes(`'${f}'`))err(`${f} is missing from SHELL in sw.js`);if(!fs.existsSync(path.join(root,f)))err(`${f} is in index.html but not in the repository`)}
  for(const f of fs.readdirSync(path.join(root,'pack')))if(/\.js$/.test(f)&&!html.includes('pack/'+f))err(`pack/${f} is not loaded in index.html`);
  for(const dir of(process.argv.slice(2).length?process.argv.slice(2):[root])){
    let L;try{L=loadPack(path.resolve(dir))}catch(e){err(`${dir}: pack does not load: ${e.message}`);continue}
    /* pages a language does not have are not asked for */
    const skip=[L.has.alphabet===false&&'alphabet.js',L.has.alphabet===false&&'letterforms.js',L.has.bridge===false&&'bridge.js'],need=fs=>![...fs].every(f=>skip.includes(f));
    for(const[k,fs]of used){if(!need(fs))continue;const[a,b]=k.split('.');if(OPTIONAL.has(a))continue;if(b?!(L[a]&&b in L[a]):!(a in L))err(`${dir}: LANG.${k} is used by the engine but missing in pack/lang.js`)}
    for(const[k,fs]of usedP)if(need(fs)&&!OPTIONAL_P.has(k)&&L.P[k]==null)err(`${dir}: LANG.P.${k} is used by the engine but missing in pack/prompts.js`);
    /* the words of the gender exercise: a known gender, a meaning, none twice */
    if(L.GENUS){const seen=new Set(),gs=L.GENUS.cats.map(c=>c.g);for(const[lv,ws]of Object.entries(L.GENUS.words)){for(const[w,g,m]of ws){if(!w||!m||!gs.includes(g))err(`${dir}: genus-bank ${lv}: «${w}» lacks a gender or a meaning`);if(/[*+=;]/.test(w))err(`${dir}: genus-bank ${lv}: stray sign in «${w}»`);if(seen.has(w))err(`${dir}: genus-bank ${lv}: «${w}» is there twice`);seen.add(w)}
      for(const g of gs)if(ws.filter(x=>x[1]===g).length<6)err(`${dir}: genus-bank ${lv}: fewer than 6 words of gender ${g}`)}}
    /* the verbs: every question can be asked, with one right answer among different options */
    if(L.VERBS)for(const s of L.VERBS.sets)for(const k of s.keys(L.VERBS.levels.at(-1),''))for(const n of[0,1,2]){const t=L.VERBS.task(k,n),at=`${dir}: verbs ${k}`,ok=(x,m)=>{if(!x)err(`${at}: ${m}`)};
      ok(t.verb&&t.ar&&t.ask&&t.after&&t.after.de&&t.after.why,'verb, meaning, question or reason missing');ok(L.VERBS.has(k)&&L.VERBS.row(t.verb,s.id),'not in the list');
      if(t.kind==='choose')ok(new Set(t.opts).size===t.opts.length&&t.opts.length>1&&t.opts.filter(o=>o===t.right).length===1,'options are not different');
      if(t.kind==='slot')ok(t.verbAt>=0&&t.at>t.verbAt&&t.at<=t.words.length&&t.part,'no place for the separable part');
      else ok([t.sent,...(t.lines||[]).map(x=>x[1])].join(' ').split('___').length===2,'needs one gap')}
    /* the lessons with the advanced rules: nothing half finished, one right answer each */
    for(const c of L.GENUS&&L.GENUS.course||[]){const gs=L.GENUS.cats.map(x=>x.g);if(!c.id||!c.lv||!c.t||!c.steps.length)err(`${dir}: genus-lesson «${c.id}» lacks a level, a title or steps`);
      c.steps.forEach((s,i)=>{const at=`${dir}: genus-lesson ${c.id} step ${i+1} (${s.k})`,ok=(x,m)=>{if(!x)err(`${at}: ${m}`)},noun=x=>x&&x[0]&&gs.includes(x[1])&&x[2];
        if(s.k==='rule'){ok([1,2,3,4].includes(s.sure),'sure must be 1 to 4');ok(s.t&&s.txt&&s.why&&s.src,'title, text, reason or source missing');ok(s.ex.length>=5&&s.ex.every(noun),'needs five examples or more, each with gender and meaning');ok(s.no.every(x=>x[0]&&x[1]),'an exception without a reason');return}
        ok(s.why&&s.more&&s.more[0]&&s.more[1],'reason or further example missing');
        if(s.k==='w')ok(noun(s.w),'word, gender or meaning missing');
        else if(s.k==='sort')ok(s.ws.length>=4&&s.ws.every(noun)&&new Set(s.ws.map(x=>x[1])).size>1,'needs four words of at least two genders');
        else if(s.k==='odd')ok(s.ws.length===4&&s.ws.every(noun)&&!s.ws.slice(0,-1).some(x=>x[1]===s.ws.at(-1)[1]),'the last word must be the only one of its gender');
        else if(s.k==='q')ok(s.opts.filter(o=>o.ok).length===1&&s.opts.every(o=>o.t&&o.r),'one right answer, a reason for each');
        else if(s.k==='gap')ok(s.s.split('___').length===2&&s.opts.filter(o=>o[0]==='+').length===1,'one gap and one right answer');
        else if(s.k==='fix'){const m=s.s.match(/\[([^\]]+)\]/);ok(m&&new Set(m[1].split('|')).size===3,'needs [wrong|right|other]')}
        else err(`${at}: unknown kind`)})}
    if(L.code!=='de'){if(L.app.store==='dt')err(`${dir}: LANG.app.store 'dt' belongs to the German app; its saved data would mix`);if(!L.app.col)err(`${dir}: LANG.app.col is empty; shared lessons would mix with the German app's`)}
    console.log(`${L.app.id}: ${used.size} settings and ${usedP.size} texts checked`);
  }
  console.log(errors+' error(s)');process.exit(errors?1:0);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main();
