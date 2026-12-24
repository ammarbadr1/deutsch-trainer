/* paratr.js — the translation of a text, paragraph by paragraph, in the language of the app (Ammar, 2026-12-24).
   Two ways: the small button at the end of a paragraph (away from the dot that moves the video) translates only that one; «ترجمة الكل» shows it under every
   paragraph. It is off until she turns it on in a text, and then on in that text only (Ammar, 2026-12-24). Used by «كتاب يوتيوب», songs, the reader and the lessons from her own content.
   Gemini translates with her key, only what is near the place she is at, and each paragraph once: the result is kept on the
   device (IndexedDB) until the text is deleted. A song's words are never kept (lyrics.js): its translation is, line by line,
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
function attach(root,rows,{key,byHash=false,moved}={}){
  const b=box(key),all=()=>avail()&&b.on,id=t=>byHash?'#'+D.hid(t):t,fly=new Set(),bad=new Set();let at=-1,timer=0,busy=false;
  rows=rows.map(r=>({...r,open:false,p:null,has:HAS.test(r.t)}));
  const shown=r=>r.has&&(r.open||all())&&(!!S.key||b.m.has(id(r.t))); // without a key: what is already there
  const paint=r=>{
    if(r.btn){r.btn.hidden=!r.has||all();r.btn.setAttribute('aria-pressed',String(r.open))}
    if(!shown(r)){if(r.p){r.p.remove();r.p=null}return}
    if(!r.p){r.p=h('span',{class:'ptr nohl',dir:lang()==='ar'?'rtl':'ltr','data-tr':''});r.p.lang=lang();r.el.append(r.p)}
    const tr=b.m.get(id(r.t)),st=tr!=null?'ok':bad.has(r.t)?'bad':'wait';
    if(r.p.dataset.tr===st)return;r.p.dataset.tr=st;
    if(st==='bad')r.p.replaceChildren(ui('تعذّرت الترجمة.'),' ',h('button',{class:'mini',type:'button',text:ui('أعيدي المحاولة'),onclick:()=>{const again=rows.filter(x=>bad.has(x.t)&&shown(x));bad.clear();const i=rows.indexOf(r);load(again.slice(Math.max(0,again.indexOf(r)-2)),i)}}));
    else r.p.textContent=st==='ok'?tr:'…';
  };
  const paintAll=()=>{rows.forEach(paint);moved&&moved()};
  async function load(list,i){
    await b.ready;
    const ts=[];let n=0;for(const r of list){if(!shown(r)||b.m.has(id(r.t))||fly.has(r.t)||bad.has(r.t))continue;if(ts.length>=30||(ts.length&&n+r.t.length>3000))break;ts.push(r.t);fly.add(r.t);n+=r.t.length}
    paintAll();if(!ts.length)return;
    try{const first=rows.findIndex(r=>r.t===ts[0]);
      const got=await translate(ts,rows.slice(Math.max(0,first-2),first).map(r=>r.t).join(' ').slice(-400));
      for(const[t,v]of got)b.m.set(id(t),v);for(const t of ts)if(!got.has(t))bad.add(t);
      if(got.size&&D.srcDb&&mem.get(key)===b)await D.srcDb.put(dbKey(key),Object.fromEntries(b.m))}
    catch(e){for(const t of ts)bad.add(t);if(root.isConnected&&(!e||e.code!=='cancelled'))D.toast(D.failMsg(e))}
    finally{for(const t of ts)fly.delete(t);if(root.isConnected)paintAll()}
  }
  /* «ترجمة الكل»: the rows from a little before her place; the next ones are asked for before she reaches them */
  async function near(){
    if(busy||at<0||!all()||!S.key||!root.isConnected)return;await b.ready;if(busy||!all())return;
    const from=Math.max(0,at-3),miss=r=>r.has&&!b.m.has(id(r.t))&&!bad.has(r.t);
    if(!rows.slice(from,at+10).some(miss))return;
    if(rows.slice(from,at+10).some(r=>bad.has(r.t)))return; // it failed here: she decides when to try again
    busy=true;try{await load(rows.slice(from),at)}finally{busy=false}
    near();
  }
  const want=i=>{if(i===at)return;at=i;clearTimeout(timer);if(all())timer=setTimeout(near,300)};
  rows.forEach(r=>{if(r.btn)r.btn.addEventListener('click',()=>{if(!r.open&&!S.key&&!b.m.has(id(r.t))){D.needKey();return}r.open=!r.open;bad.delete(r.t);r.open?load([r]):paintAll()})});
  const sync=e=>{if(!root.isConnected){window.removeEventListener('dt:paratr',sync);return}if(e.detail!==key)return;bad.clear();if(!all())rows.forEach(r=>{r.open=false});paintAll();near()};
  window.addEventListener('dt:paratr',sync);
  b.ready.then(()=>{paintAll();near()});
  return{want};
}
const rowBtn=()=>avail()?h('button',{class:'ptb',type:'button','aria-pressed':'false','aria-label':ui('ترجمة هذه الفقرة'),title:ui('ترجمة هذه الفقرة')},icon()):null;

/* «ترجمة الكل»: the switch of one text; key: the same as the text's */
function allBtn(key){
  if(!avail())return null;const x=box(key);
  const b=h('button',{class:'mini ptall',type:'button','aria-pressed':String(x.on),onclick:()=>{
    if(!x.on&&!S.key&&!x.m.size){D.needKey();return}
    x.on=!x.on;x.set=true;if(D.srcDb)x.on?D.srcDb.put(onKey(key),true):D.srcDb.del(onKey(key));
    window.dispatchEvent(new CustomEvent('dt:paratr',{detail:key}))}},icon(),h('span',{text:'ترجمة الكل'}));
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
function text(el,{key}){
  if(!avail())return;
  const rows=split(D.plainText(el)).map(([t,nl])=>{const btn=HAS.test(t)?rowBtn():null,p=h('span',{class:'par'},h('span',{class:'ptx'},t),btn);
    return{t:t.trim(),el:p,btn,nodes:nl?[p,h('span',{hidden:true},nl)]:[p]}});
  el.classList.add('pars');el.replaceChildren(...rows.flatMap(r=>r.nodes));
  const c=attach(el,rows,{key}),seen=new Set();
  if('IntersectionObserver'in window){const io=new IntersectionObserver(es=>{for(const e of es){const i=rows.findIndex(r=>r.el===e.target);e.isIntersecting?seen.add(i):seen.delete(i)}if(seen.size)c.want(Math.min(...seen))},{rootMargin:'200px 0px'});rows.forEach(r=>io.observe(r.el))}
  else c.want(0);
}
D.paraTr={avail,allBtn,rowBtn,attach,text,split,drop};
})();
