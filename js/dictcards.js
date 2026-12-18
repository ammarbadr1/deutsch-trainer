/* dictcards.js — every looked-up word can become a flashcard.
   Each day up to the daily dose of looked-up words (most looked-up first) moves into «كلماتي», so it joins the
   same forgetting-curve review as every other word. Meanings come from the DE-DE-AR dictionary; when the word
   was met in a sentence, one Gemini request per batch picks the meaning used there. */
(()=>{
'use strict';
const D=window.DT,{store,norm,today,S}=D;
const K='dt_dictcards_v1',LK='dt_lookups_v1',DOSES=[5,10,15,20];
const bare=s=>norm(String(s||'').replace(/^(der|die|das)\s+/i,''));
const state=()=>{const s=store.get(K,null)||{day:today(),n:0,skip:[]};if(s.day!==today()){s.day=today();s.n=0}if(!Array.isArray(s.skip))s.skip=[];return s};
const dose=()=>DOSES.includes(+S.prefs.dose)?+S.prefs.dose:10;
const setDose=n=>{if(DOSES.includes(+n))D.savePrefs({dose:+n})};
const isDict=x=>!!x&&x.from==='dict';

function promote(){
  const s=state();const room=Math.max(0,dose()-s.n);const added=[];
  if(room){
    const have=new Set([...S.words.values()].map(w=>bare(w.de))),skip=new Set(s.skip);
    const cands=Object.entries(store.get(LK,{})).filter(([,x])=>x&&x.de&&String(x.ar||'').trim()&&!have.has(bare(x.de))&&!skip.has(bare(x.de)))
      .sort((a,b)=>(b[1].n||0)-(a[1].n||0)||(b[1].last||0)-(a[1].last||0));
    for(const[k,x]of cands){
      if(added.length>=room)break;if(have.has(bare(x.de)))continue;
      const w=D.addWord({de:x.de,ar:x.ar,src:x.from||null});if(!w)continue;have.add(bare(x.de));
      const w2={...w,from:'dict',lk:k};if(x.def)w2.def=x.def;if(x.ex)w2.ex=x.ex;D.updateWord(w2);added.push(w2);
    }
    s.n+=added.length;
  }
  store.set(K,s);
  const pend=[...S.words.values()].filter(w=>isDict(w)&&!w.enriched);
  if(pend.length)enrich(pend).catch(e=>console.warn('dict enrich',e));
  return added.length;
}

/* dictionary senses of a word: [{de,ar,ex,pl}] in the dictionary's order */
async function senses(word){
  const w=String(word).replace(/^(der|die|das)\s+/i,'');
  const es=await D.dictLookup(w);const e=es[0];if(!e)return[];
  const o=D.dictOrder?D.dictOrder(e,w):e;const out=[];
  for(const p of o.parts||[])for(const s of p.senses||[])if(s.ar||s.de)out.push({de:s.de||'',ar:s.ar||'',ex:s.ex||'',pl:p.plural||''});
  return out;
}
let running=null,failedAt=0; // after a failed meaning request, wait before asking Gemini again
function enrich(words){
  if(running)return running;
  running=(async()=>{
    const nat=D.native?D.native():'ar';const batch=[];
    for(const w0 of words.slice(0,20)){
      const ss=await senses(w0.de).catch(()=>[]);const first=ss.find(x=>x.ar)||ss[0]||{};
      const patch={def:w0.def||first.de||'',ex:w0.ex||first.ex||'',pl:first.pl||''};
      // Gemini only for words the dictionary does not have
      if(S.key&&!ss.length&&w0.src&&w0.src.ctx&&Date.now()-failedAt>15*60e3)batch.push({w:w0,ss,patch});
      else if(S.key&&!ss.length&&w0.src&&w0.src.ctx)upd(w0.id,patch);
      else upd(w0.id,{...patch,enriched:1});
    }
    if(!batch.length)return;
    const lines=batch.map((x,i)=>`${i}: "${x.w.de}" — Satz: "${x.w.src.ctx}" — Bedeutungen: ${x.ss.length?x.ss.slice(0,8).map((s,j)=>`${j}) ${s.de} | ${s.ar}`).join('; '):'(keine im Wörterbuch)'}`).join('\n');
    let r;
    try{r=await D.ask(`Für jedes Wort: Welche Bedeutung ist in diesem Satz gemeint? Wähle aus den Bedeutungen des Wörterbuchs (sense = Index ab 0; -1, wenn keine passt). Gib dazu eine sehr einfache deutsche Erklärung (def_de, passend zum Satz, ohne das Wort selbst zu benutzen) und die kurze arabische Bedeutung (ar)${nat!=='ar'?` und die kurze Bedeutung auf ${D.nativeName?D.nativeName():nat} (native)`:''}.
Wörter:
${lines}
Gib NUR JSON: {"items":[{"i":0,"sense":0,"def_de":"","ar":"","native":""}]}`,{temp:0});}
    catch(e){failedAt=Date.now();for(const x of batch)upd(x.w.id,x.patch);return} // keep the fallback, try again later
    for(const it of(r&&r.items)||[]){
      const x=batch[+it.i];if(!x)continue;const s=x.ss[+it.sense]||{};
      upd(x.w.id,{...x.patch,def:it.def_de||s.de||x.patch.def,ar:it.ar||s.ar||x.w.ar,pl:s.pl||x.patch.pl,...(it.native?{nat:it.native}:{}),enriched:1});
    }
  })().finally(()=>{running=null});
  return running;
}
function upd(id,patch){const w=S.words.get(id);if(!w)return;const o={...w};for(const[k,v]of Object.entries(patch))if(v!==''&&v!=null)o[k]=v;D.updateWord(o)}

function skip(id){const w=S.words.get(id);if(!w)return;const s=state();const k=bare(w.de);if(!s.skip.includes(k))s.skip.push(k);store.set(K,s);D.removeWord(id)}
function todayStats(){
  const s=state(),t=today();
  const done=[...S.words.values()].filter(w=>isDict(w)&&today(new Date(w.created||0))===t&&w.mem&&w.mem.reps>0).length;
  return{intro:s.n,done,dose:dose()};
}
/* undo a deletion: the word may come back from her lookups again */
function unskip(de){const s=state();const k=bare(de);s.skip=s.skip.filter(x=>x!==k);store.set(K,s)}
D.dictCards={dose,setDose,promote,enrich,skip,unskip,isDict,today:todayStats,DOSES};
})();
