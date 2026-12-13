/* highlight.js — every word or expression in "كلماتي" is highlighted wherever German text appears
   (chat, lessons, stories, bridge, dictionary…). Inflected forms count too: forms come from the DE-DE-AR
   dictionary (ging → gehen, Häuser → Haus) plus simple German endings as a fallback.
   A word added from anywhere is highlighted at once on the whole screen, with a short flash. */
(()=>{
'use strict';
const D=window.DT,{store,S}=D;
const FKEY='dt_wforms_v1';
const ART=/^(der|die|das|ein|eine|einen)\s+/i;
const SEP=['zurück','heraus','herein','hinaus','weiter','fest','los','nach','vor','weg','mit','auf','aus','ein','ab','an','zu','um','her','hin','dar','bei'];
const WORD=/[A-Za-zÄÖÜäöüß]+(?:-[A-Za-zÄÖÜäöüß]+)*/g;
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const clean=de=>String(de||'').replace(/\(.*?\)/g,'').replace(/[„“"«»!?.,;:]/g,' ').replace(/\s+/g,' ').trim();

let single=new Map(),phraseRe=null,phraseId=new Map(),sig='',known=new Set(),fresh=new Set();

function heur(lemma,noun){
  const l=lemma.toLowerCase(),f=new Set([l]);
  if(noun){for(const s of['s','es','e','en','n','er','ern','nen','innen'])f.add(l+s)}
  else if(/(en|eln|ern)$/.test(l)&&l.length>3){
    const st=l.endsWith('en')?l.slice(0,-2):l.slice(0,-1);
    for(const s of['e','st','t','en','et','est','te','test','ten','tet','end'])f.add(st+s);f.add('ge'+st+'t');
    const p=SEP.find(p=>l.startsWith(p)&&l.length-p.length>3);
    if(p){const r=l.slice(p.length),rs=r.endsWith('en')?r.slice(0,-2):r.slice(0,-1);for(const s of['e','st','t','en','et','te','ten'])f.add(rs+s);f.add(p+'ge'+rs+'t');f.add(p+'zu'+r)}
  }else for(const s of['e','er','es','en','em','ere','eren','ste','sten','ster'])f.add(l+s);
  return f;
}
function build(){
  const cache=store.get(FKEY,{});single=new Map();phraseId=new Map();const phr=[];
  for(const w of S.words.values()){
    const raw=clean(w.de);if(!raw)continue;
    const noun=ART.test(raw)||/^[A-ZÄÖÜ]/.test(raw.replace(ART,''));
    const lemma=raw.replace(ART,'').replace(/^sich\s+/i,'').trim();
    if(!lemma)continue;
    if(/\s/.test(lemma)){phr.push(lemma);phraseId.set(lemma.toLowerCase(),w.id);continue}
    if(lemma.length<2)continue;
    const forms=heur(lemma,noun);for(const x of w.forms||[])forms.add(String(x).toLowerCase());const c=cache[w.id];if(c&&c.f)for(const x of c.f)if(x&&x.length>1&&!/\s/.test(x))forms.add(x.toLowerCase());
    for(const x of forms)if(!single.has(x))single.set(x,w.id);
  }
  phr.sort((a,b)=>b.length-a.length);
  phraseRe=phr.length?new RegExp(`(?<![A-Za-zÄÖÜäöüß])(${phr.map(p=>esc(p).replace(/ /g,'\\s+')).join('|')})(?![A-Za-zÄÖÜäöüß])`,'gi'):null;
}
const title=id=>{const w=S.words.get(id);return w?'في كلماتي: '+w.ar:''};

/* ---------- DOM ---------- */
const SKIP='textarea,input,select,script,style,svg,mark.kw,.nohl,[contenteditable],#b-words,#r-cards .fc .front';
function marks(text){
  const out=[];
  if(phraseRe){phraseRe.lastIndex=0;let m;while((m=phraseRe.exec(text))){const id=phraseId.get(m[1].toLowerCase().replace(/\s+/g,' '));if(id)out.push([m.index,m.index+m[0].length,id])}}
  WORD.lastIndex=0;let m;while((m=WORD.exec(text))){const a=m.index,b=a+m[0].length;if(out.some(r=>a<r[1]&&b>r[0]))continue;const id=single.get(m[0].toLowerCase());if(id)out.push([a,b,id])}
  return out.sort((x,y)=>x[0]-y[0]);
}
function wrapText(node){
  const t=node.nodeValue;if(!t||t.length<2)return;const ms=marks(t);if(!ms.length)return;
  const frag=document.createDocumentFragment();let i=0;
  for(const[a,b,id]of ms){if(a>i)frag.append(t.slice(i,a));const mk=document.createElement('mark');mk.className='kw'+(fresh.has(id)?' new':'');mk.dataset.wid=id;mk.title=title(id);mk.textContent=t.slice(a,b);frag.append(mk);i=b}
  if(i<t.length)frag.append(t.slice(i));
  node.parentNode.replaceChild(frag,node);
}
function scan(root){
  if(!single.size&&!phraseRe)return;
  const els=[];if(root.nodeType===1){if(root.matches('.de'))els.push(root);els.push(...root.querySelectorAll('.de'))}
  else if(root.nodeType===3&&root.parentElement&&root.parentElement.closest('.de'))els.push(root.parentElement);
  for(const el of els){
    if(el.closest(SKIP))continue;
    const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement&&n.parentElement.closest(SKIP)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
    const list=[];let n;while((n=tw.nextNode()))list.push(n);
    for(const x of list)wrapText(x);
  }
}
function unwrap(pred){for(const mk of [...document.querySelectorAll('mark.kw')])if(pred(mk)){const p=mk.parentNode;mk.replaceWith(document.createTextNode(mk.textContent));p&&p.normalize()}}

let obs=null,queue=new Set(),timer=0;
function flush(){timer=0;const roots=[...queue];queue.clear();for(const r of roots)if(r.isConnected)scan(r);obs&&obs.takeRecords()}
function start(){
  if(obs)return;
  obs=new MutationObserver(rs=>{for(const r of rs){if(r.type==='characterData'){if(!(r.target.parentElement&&r.target.parentElement.closest('mark.kw')))queue.add(r.target.parentElement||r.target)}else for(const n of r.addedNodes){if(n.nodeType===1&&n.matches('mark.kw'))continue;queue.add(n)}}if(queue.size&&!timer)timer=setTimeout(flush,40)});
  obs.observe(document.body,{subtree:true,childList:true,characterData:true});
}
function refresh(){
  const ids=[...S.words.keys()];const cache=store.get(FKEY,{});
  const s=ids.length+'|'+ids.join(',')+'|'+Object.keys(cache).length;if(s===sig)return;sig=s;
  const now=new Set(ids);fresh=new Set(known.size||sessionStarted?ids.filter(id=>!known.has(id)):[]);known=now;
  build();
  unwrap(mk=>!now.has(mk.dataset.wid));
  scan(document.body);obs&&obs.takeRecords();
  if(fresh.size)setTimeout(()=>{fresh.clear();for(const mk of document.querySelectorAll('mark.kw.new'))mk.classList.remove('new')},1800);
  loadForms();
}
let sessionStarted=false;

/* dictionary forms for irregular inflections (cached per word) */
let loading=false;
async function loadForms(){
  if(loading||!D.dictLookup)return;loading=true;
  try{
    const cache=store.get(FKEY,{});let changed=false;
    for(const w of [...S.words.values()]){
      const c=cache[w.id];if(c&&(c.f.length||Date.now()-c.t<7*864e5))continue;
      const lemma=clean(w.de).replace(ART,'').replace(/^sich\s+/i,'').trim();if(!lemma||/\s/.test(lemma)){cache[w.id]={f:[],t:Date.now()};changed=true;continue}
      let f=[];try{const es=await D.dictLookup(lemma);const e=es.find(x=>x.word&&x.word.toLowerCase()===lemma.toLowerCase())||es[0];if(e)f=[...new Set([e.word,...(e.forms||[])])].filter(x=>x&&!/\s/.test(x)).slice(0,60)}catch{}
      cache[w.id]={f,t:Date.now()};changed=true;
    }
    for(const id of Object.keys(cache))if(!S.words.has(id)){delete cache[id];changed=true}
    if(changed){store.set(FKEY,cache);sig='';refresh()}
  }finally{loading=false}
}

D.on(refresh);
const boot=()=>{start();refresh();sessionStarted=true};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
D.highlightScan=root=>scan(root||document.body);
})();
