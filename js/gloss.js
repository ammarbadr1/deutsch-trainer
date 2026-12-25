/* gloss.js — the meanings of saved words: is a saved text really a meaning, what is right instead, and which meanings
   of other words can stand beside it as wrong options.
   Gemini sometimes answered with a sentence to the learner («أنتَ مطالب بـ …») or a remark instead of a meaning, and some
   entries of the dictionary were wrong. Nothing here changes a saved word by itself: the review shows the right meaning
   for the moment, and only «حدّثي الترجمات» or «صحّحي المعنى» saves it (the old text stays in `was`). */
(()=>{
'use strict';
const D=window.DT,{S,shuffle}=D;
const bare=s=>String(s||'').replace(LANG.re.articleI,'').replace(/\s*[,(].*$/,'').trim(); // «die Kann-Bestimmung, -en» → Kann-Bestimmung
const plain=s=>String(s||'').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim(); // without vowel signs
const count=s=>s.split(/\s+/).filter(Boolean).length;
const parts=s=>{const out=[];let cur='',deep=0;for(const c of String(s||'')){if(c==='(')deep++;else if(c===')')deep=Math.max(0,deep-1);if(!deep&&/[،؛;/]/.test(c)){out.push(cur);cur=''}else cur+=c}out.push(cur);return out.map(x=>x.trim()).filter(Boolean)};
/* a part that speaks to the learner; two words («شكراً لك») can be a meaning */
const TALK=/(^|\s)(انت|انتم|لك|عليك|منك|عندك|اليك|معك|بك|كنت)(?=$|[\s.،!؟?)])/;
const talks=s=>count(s)>2&&TALK.test(plain(s));
const sentence=s=>/[.!؟?]$/.test(s)&&count(s)>=5;
/* the meaning without such parts; '' when nothing of it is a meaning. Phrases and sentences are left as they are. */
D.glossClean=(de0,ar,kind)=>{const s=String(ar||'').trim();if(!s||kind==='p'||/\s/.test(bare(de0)))return s;
  const ps=parts(s),ok=ps.filter(p=>!talks(p)&&!sentence(p));return ok.length===ps.length?s:ok.join('، ')};
/* a name or a grammar note («اسم شخص», «(أداة تنكير)») says nothing as a meaning: no card by itself, no option */
const noParens=s=>{const t=String(s||'').replace(/\s*\([^()]*\)/g,'').trim();return/\p{L}{3}/u.test(plain(t))?t:''};
D.glossReal=w=>{const s=D.glossClean(w.de,w.ar,w.kind);return!!s&&!!noParens(s)&&!/^(اسم|لقب) (شخص|علم|عائله)/.test(plain(s))};

/* ---- wrong meanings of the dictionary that were corrected later (dict/fixed.json): cards may still carry them ---- */
let fixed={},fixedP=null;
D.glossReady=()=>fixedP=fixedP||fetch('dict/fixed.json').then(r=>r.ok?r.json():{}).then(j=>{fixed=j||{}}).catch(()=>{});
const fixOf=(de0,ar)=>{const w=bare(de0).toLowerCase(),f=Object.hasOwn(fixed,w)?fixed[w]:null;return f&&Object.hasOwn(f,ar)?f[ar]:''};
D.glossBad=w=>!!fixOf(w.de,w.ar)||D.glossClean(w.de,w.ar,w.kind)!==String(w.ar||'').trim();
/* the right meaning of a word whose saved one is bad: {ar,def}, or null when only Gemini could tell. Local, no request to Gemini. */
D.glossRight=async w=>{await D.glossReady();
  const f=fixOf(w.de,w.ar);if(f)return{ar:f,def:''};
  const c=D.glossClean(w.de,w.ar,w.kind);if(c)return{ar:c,def:''};
  const k=bare(w.de);for(const e of await D.dictLookup(k)){if(String(e.word||'').toLowerCase()!==k.toLowerCase())continue; // the word itself, not the verb it could be a form of
    for(const p of(D.dictOrder?D.dictOrder(e,k):e).parts||[])for(const s of p.senses||[])if(s.ar)return{ar:s.ar,def:s.de||''}}
  return null};

/* ---- options ---- */
const kindOf=w=>w.kind==='p'||/\s/.test(bare(w.de))?'p':LANG.re.articleI.test(String(w.de||''))?'n':/^\p{Lu}/u.test(String(w.de||''))?'n':LANG.isVerb&&LANG.isVerb(w.de)?'v':'o';
/* short enough to stand on a button: no remarks in brackets, three meanings at most */
const short=s=>parts(noParens(s)||s).slice(0,3).join('، ');
const stems=s=>new Set(plain(noParens(s)||s).split(/[\s،؛;/,.]+/).map(x=>x.replace(/^(وال|بال|ال)/,'')).filter(x=>x.length>2));
const script=s=>/[\u0621-\u064A]/.test(s)?'a':'l';
let course=null;
const courseWords=()=>{if(course)return course;const out=[];
  for(const ls of[...Object.values(D.COURSE||{}),...Object.values(D.COURSE_EXTRA||{})])for(const L of ls||[]){if(!L)continue;for(const w of(L.listen&&L.listen.words)||[])out.push(w);for(const c of L.chunks||[])out.push({...c,kind:'p'})}
  return course=out.filter(w=>w&&w.de&&w.ar&&!/[.!?؟…]/.test(w.ar))};
/* the options of «ما معناها؟»: [{t, ok}]. Wrong ones are meanings of other words of the same kind that share nothing with the
   right one: her own words first, then words of the lessons. */
D.glossOptions=(x,n=3)=>{
  const right=short(x.ar),sc=script(right),k=kindOf(x),used=stems(x.ar),seen=new Set([plain(right)]),out=[];
  const take=(list,same)=>{for(const w of shuffle(list)){if(out.length>=n)return;
    if(w.id&&w.id===x.id||bare(w.de)===bare(x.de)||(kindOf(w)===k)!==same)continue;
    if(D.glossBad(w)||!D.glossReal(w))continue;const t=short(w.ar);
    if(script(t)!==sc||seen.has(plain(t))||count(t)>(k==='p'?12:7))continue;
    const st=stems(w.ar);if([...st].some(s=>used.has(s)))continue;
    seen.add(plain(t));for(const s of st)used.add(s);out.push(t)}};
  const mine=[...S.words.values()],les=courseWords();
  take(mine,true);take(les,true);take(mine,false);take(les,false);
  return shuffle([{t:right,ok:true},...out.map(t=>({t,ok:false}))])};
})();
