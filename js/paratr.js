/* paratr.js — the translation of a text, paragraph by paragraph, in the language of the app (Ammar, 2026-12-24).
   Two ways: the small button at the end of a paragraph (away from the dot that moves the video) translates only that one; «ترجمة الكل» shows it under every
   paragraph. It is off until she turns it on in a text, and then on in that text only (Ammar, 2026-12-24). Used by «كتاب يوتيوب», songs, the reader and the lessons from her own content.
   Gemini translates with her key, only what is near the place she is at, and nothing twice (Ammar, 2026-12-24): the result is
   kept on the device (IndexedDB) until the text is deleted, and the translation of a video, a public page or a lesson its
   owner shared goes to «مكتبة المجتمع», where the next learner finds it before anything is asked. A text of her own stays with her. A song's words are never kept (lyrics.js): its translation is, line by line,
   under a number made from the line (byHash), so that nothing in the store shows the words.
   The translation stands inside the text's element as .ptr; D.plainText (core.js) reads the text without it. */
(()=>{
'use strict';
const D=window.DT,{h,S}=D;
const lang=()=>D.lang?D.lang():'ar',avail=()=>lang()!==LANG.code;
const nameOf=c=>{if(c==='ar')return'Modern Standard Arabic';try{return new Intl.DisplayNames(['en'],{type:'language'}).of(c)}catch{return c}};
/* inside a text of the taught language i18n.js and gender.js change nothing (what a person says there is not addressed to
   the learner), so our own words get their form here */
const ui=s=>D.t(D.g?D.g(s):s);
const HAS=/\p{L}{2}/u;
const ICON='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="m12.87 15.07-2.54-2.51.03-.03A17.52 17.52 0 0 0 14.07 6H17V4h-7V2H8v2H1v2h11.17a15.7 15.7 0 0 1-3.17 5.35A15.6 15.6 0 0 1 6.69 8h-2a17.6 17.6 0 0 0 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2zm-2.62 7 1.62-4.33L19.12 17z"/></svg>';
const icon=()=>{const t=document.createElement('template');t.innerHTML=ICON;return t.content.firstChild};

/* ---------- translations already made: text → translation ---------- */
const mem=new Map(),dbKey=(k,l=lang())=>`tr_${l}_${k}`,onKey=k=>'tron_'+k;
/* on: «ترجمة الكل» in this text, kept beside its translations */
function box(key){
  let b=mem.get(key);
  if(!b){b={m:new Map(),on:false,set:false,ready:null};mem.set(key,b);
    b.ready=D.srcDb?Promise.all([D.srcDb.get(dbKey(key)),D.srcDb.get(onKey(key))]).then(([o,on])=>{for(const[k,v]of Object.entries(o||{}))if(!b.m.has(k))b.m.set(k,v);if(!b.set)b.on=on===true}):Promise.resolve()}
  return b;
}
const setOn=(key,v)=>{const x=box(key);x.on=v;x.set=true;if(D.srcDb)v?D.srcDb.put(onKey(key),true):D.srcDb.del(onKey(key));window.dispatchEvent(new CustomEvent('dt:paratr',{detail:key}))};
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
const drop=key=>{mem.delete(key);if(!D.srcDb)return;D.srcDb.del(onKey(key));for(const l of LANG.uiLangs)D.srcDb.del(dbKey(key,l))};

async function translate(lines,before){
  const r=await D.ask(`Translate a text from ${nameOf(LANG.code)} into ${nameOf(lang())}${lang()==='ar'?' (without vowel signs)':''} for a language learner.
The numbered lines follow one another. They can be subtitles or song lines, so a sentence may run over several lines: understand the whole, then give for every line the meaning of that line alone.
Be faithful and natural: same tense, person and negation, nothing added, nothing left out, no explanations. Translate idioms by their meaning. Keep names.${before?`
The text just before (only for understanding, do not translate it): ${JSON.stringify(before)}`:''}
Lines:
${lines.map((t,i)=>`${i+1}. ${JSON.stringify(t)}`).join('\n')}
Answer ONLY with JSON, exactly one entry per line, i = the number of the line: {"lines":[{"i":1,"t":"translation"}]}`,{neutral:true,plain:true,temp:.2});
  const out=new Map();for(const x of Array.isArray(r)?r:r&&r.lines||[]){const t=x&&lines[+x.i-1],v=x&&String(x.t||'').trim();if(t&&v)out.set(t,v)}
  return out;
}

/* ---------- the rows of one text ----------
   rows: [{t: the text, el: where the translation is added, btn: its button}]; root: tells when the text has left the screen;
   moved(): heights have changed. want(i): she is at row i now. */
function attach(root,rows,{key,byHash=false,pub=null,moved}={}){
  const b=box(key),all=()=>avail()&&b.on,id=t=>byHash?'#'+D.hid(t):t,bad=new Set();let at=-1,timer=0,busy=false;
  rows=rows.map(r=>({...r,open:false,p:null,has:HAS.test(r.t)}));
  const shown=r=>r.has&&(r.open||all())&&(!!S.key||b.m.has(id(r.t))||r.b.fly); // without a key: what is already there
  const paint=r=>{
    if(r.btn){r.btn.hidden=!r.has||all();r.btn.setAttribute('aria-pressed',String(r.open))}
    if(!shown(r)){if(r.p){r.p.remove();r.p=null}return}
    if(!r.p){r.p=h('span',{class:'ptr nohl',dir:lang()==='ar'?'rtl':'ltr','data-tr':''});r.p.lang=lang();r.el.append(r.p)}
    const tr=b.m.get(id(r.t)),st=tr!=null?'ok':bad.has(r.t)?'bad':'wait';
    if(r.p.dataset.tr===st)return;r.p.dataset.tr=st;
    if(st==='bad')r.p.replaceChildren(ui('تعذّرت الترجمة.'),' ',h('button',{class:'mini',type:'button',text:ui('أعيدي المحاولة'),onclick:()=>{bad.clear();load(r.b).then(()=>near())}}));
    else r.p.textContent=st==='ok'?tr:'…';
  };
  const paintAll=()=>{rows.forEach(paint);moved&&moved()};
  /* fixed blocks of rows, always cut the same way from the start: one request fills a whole block, also when she wants only one
     of its paragraphs, and another learner with the same text looks for exactly the same block */
  const blocks=[];{let c=null,n=0;for(const r of rows){if(!r.has)continue;if(!c||c.ts.length>=20||n+r.t.length>2000){c={ts:[],i:rows.indexOf(r)};n=0;blocks.push(c)}c.ts.push(r.t);n+=r.t.length;r.b=c}}
  const missing=c=>[...new Set(c.ts)].filter(t=>!b.m.has(id(t)));
  const save=()=>D.srcDb&&mem.get(key)===b?D.srcDb.put(dbKey(key),Object.fromEntries(b.m)):null;
  /* «مكتبة المجتمع»: found by a fingerprint of the text; the document holds the translations only. A song is never looked up or put there */
  const lib=()=>!byHash&&D.shared&&D.shared.enabled(),libKey=async c=>'tr|'+lang()+'|'+await sha(JSON.stringify(c.ts));
  async function found(c){
    if(!lib()||c.asked)return false;c.asked=true;
    try{const x=await Promise.race([D.shared.get('trans',await libKey(c),''),new Promise(r=>setTimeout(r,4000))]),t=x&&x.data&&x.data.t;
      if(!Array.isArray(t)||t.length!==c.ts.length||!t.every(v=>typeof v==='string'&&v.trim()))return false;
      c.ts.forEach((k,i)=>{if(!b.m.has(id(k)))b.m.set(id(k),t[i])});c.pub=true;return true}catch(e){console.warn('shared translation',e);return false}
  }
  /* pub(): null while the text is hers alone, else {src}: the address it comes from ('' = a lesson she shared herself) */
  async function publish(c){
    const p=pub&&pub();if(!p||c.pub||!lib()||missing(c).length)return;
    const d={t:c.ts.map(t=>b.m.get(id(t)))};if(D.scrubMine&&JSON.stringify(D.scrubMine([c.ts,d.t]))!==JSON.stringify([c.ts,d.t]))return; // her name is in it
    c.pub=true;try{await D.shared.put('trans',await libKey(c),'',d,{src:p.src||''})}catch(e){c.pub=false;console.warn('share translation',e)}
  }
  async function load(c){ // → 'key' when only a key is missing
    await b.ready;if(c.fly||!missing(c).length)return;c.fly=true;paintAll();
    try{
      if(await found(c)){await save();return}
      if(!S.key)return'key';
      const ts=missing(c),got=await translate(ts,rows.slice(Math.max(0,c.i-2),c.i).map(r=>r.t).join(' ').slice(-400));
      for(const[t,v]of got)b.m.set(id(t),v);for(const t of ts)if(!got.has(t))bad.add(t);
      if(got.size)await save();publish(c)}
    catch(e){for(const t of missing(c))bad.add(t);if(root.isConnected&&(!e||e.code!=='cancelled'))D.toast(D.failMsg(e))}
    finally{c.fly=false;if(root.isConnected)paintAll()}
  }
  /* «ترجمة الكل»: the blocks from a little before her place to a little after it */
  async function near(tapped){
    if(busy||at<0||!all()||!root.isConnected)return;await b.ready;if(busy||!all())return;
    const rs=rows.slice(Math.max(0,at-3),at+10).filter(r=>r.has&&!b.m.has(id(r.t)));
    if(!rs.length||rs.some(r=>bad.has(r.t)))return; // it failed here: she decides when to try again
    if(!S.key&&rs[0].b.asked&&!tapped)return;
    let r;busy=true;try{r=await load(rs[0].b)}finally{busy=false}
    if(r!=='key')near();else if(tapped){if(!b.m.size)setOn(key,false);D.needKey()}
  }
  const want=i=>{if(i===at)return;at=i;clearTimeout(timer);if(all())timer=setTimeout(near,300)};
  rows.forEach(r=>{if(r.btn)r.btn.addEventListener('click',async()=>{r.open=!r.open;bad.delete(r.t);paintAll();if(r.open&&await load(r.b)==='key'){r.open=false;paintAll();D.needKey()}})});
  const sync=e=>{if(!root.isConnected){window.removeEventListener('dt:paratr',sync);return}if(e.detail!==key)return;bad.clear();if(!all())rows.forEach(r=>{r.open=false});paintAll();near(all())};
  window.addEventListener('dt:paratr',sync);
  /* its lesson was shared just now */
  const out=e=>{if(!root.isConnected)window.removeEventListener('dt:parapub',out);else if(e.detail===key)blocks.forEach(publish)};
  window.addEventListener('dt:parapub',out);
  b.ready.then(()=>{paintAll();near()});
  return{want};
}
const rowBtn=()=>avail()?h('button',{class:'ptb',type:'button','aria-pressed':'false','aria-label':ui('ترجمة هذه الفقرة'),title:ui('ترجمة هذه الفقرة')},icon()):null;

/* «ترجمة الكل»: the switch of one text; key: the same as the text's */
function allBtn(key){
  if(!avail())return null;const x=box(key);
  const b=h('button',{class:'mini ptall',type:'button','aria-pressed':String(x.on),onclick:()=>{
    setOn(key,!x.on)}},icon(),h('span',{text:'ترجمة الكل'}));
  const sync=()=>{if(!b.isConnected){window.removeEventListener('dt:paratr',sync);return}b.setAttribute('aria-pressed',String(x.on))};
  window.addEventListener('dt:paratr',sync);x.ready.then(()=>b.setAttribute('aria-pressed',String(x.on)));return b;
}

/* ---------- a running text → paragraphs [text, the line breaks after it] ---------- */
/* a line that goes on in the next one (text copied from a PDF) is no paragraph; a paragraph longer than a phone screen can
   show with its translation is cut between two sentences */
function split(text){
  const raw=[];for(const m of String(text).matchAll(/([^\n]*)(\n*)/g)){if(!m[0])continue;const p=raw[raw.length-1];
    if(p&&p[1]==='\n'&&!/[.!?…:]["“”»)]*\s*$/.test(p[0])&&/^\s*\p{Ll}/u.test(m[1])){p[0]+='\n'+m[1];p[1]=m[2]}else raw.push([m[1],m[2]])}
  const out=[];
  for(const[t,nl]of raw){let rest=t;
    while(rest.length>420){let cut=0;for(const m of rest.matchAll(/(?:\p{L}{3}|\d{3}|[)"“”»])[.!?…]+["“”»’)]*\s+(?=\S)/gu)){const e=m.index+m[0].length;if(e>=220&&rest.length-e>=80){cut=e;break}}
      if(!cut)break;out.push([rest.slice(0,cut),'']);rest=rest.slice(cut)}
    out.push([rest,nl])}
  return out;
}
/* el: the element that holds the text; key: where the translations are kept */
function text(el,{key,pub}){
  if(!avail())return;
  const rows=split(D.plainText(el)).map(([t,nl])=>{const btn=HAS.test(t)?rowBtn():null,p=h('span',{class:'par'},h('span',{class:'ptx'},t),btn);
    return{t:t.trim(),el:p,btn,nodes:nl?[p,h('span',{hidden:true},nl)]:[p]}});
  el.classList.add('pars');el.replaceChildren(...rows.flatMap(r=>r.nodes));
  const c=attach(el,rows,{key,pub}),seen=new Set();
  if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>{for(const e of es){const i=rows.findIndex(r=>r.el===e.target);e.isIntersecting?seen.add(i):seen.delete(i)}if(seen.size)c.want(Math.min(...seen))},{rootMargin:'200px 0px'});rows.forEach(r=>io.observe(r.el))}
  else c.want(0);
}
D.paraTr={avail,allBtn,rowBtn,attach,text,split,drop,shared:key=>window.dispatchEvent(new CustomEvent('dt:parapub',{detail:key}))};
})();
