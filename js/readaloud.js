/* readaloud.js — listen to a text sentence by sentence. The sentence being read is highlighted (and the word, where
   the voice reports word positions: desktop browsers, the Android app), with play/pause, stop and a speed menu. Pausing keeps
   the place (saved per text, so reading can continue days later); selecting a word offers «read from here».
   Sentence-by-sentence playback is used because Chrome on Android neither reports words nor resumes after pause.
   Highlighting uses the CSS Custom Highlight API, so the text's DOM (dictionary taps, saved-word marks) is untouched. */
(()=>{
'use strict';
const D=window.DT,{h,store,S}=D;
const PK='dt_readpos_v1';
const HL=!!(window.CSS&&CSS.highlights&&window.Highlight);
const players=new WeakMap();let active=null;

function sentences(text){
  const out=[],re=/[^.!?…\n]+(?:[.!?…]+["“”„»«)’]*)?/g;let m;
  while((m=re.exec(text))){const s=m[0],a=m.index+(s.length-s.trimStart().length),b=m.index+s.trimEnd().length;if(b-a>1&&/\p{L}/u.test(s))out.push([a,b])}
  return out;
}
function rangeOf(el,a,b){
  const tw=D.textWalk(el);let n,pos=0,set=false;const r=document.createRange();
  while((n=tw.nextNode())){const len=n.nodeValue.length;if(!set&&a<pos+len){r.setStart(n,a-pos);set=true}if(set&&b<=pos+len){r.setEnd(n,b-pos);return r}pos+=len}
  return null;
}
function paint(el,s,w){
  if(!HL)return;
  try{const r=s&&rangeOf(el,s[0],s[1]);if(r)CSS.highlights.set('dt-read',new Highlight(r));else CSS.highlights.delete('dt-read');
    const rw=w&&rangeOf(el,w[0],w[1]);if(rw)CSS.highlights.set('dt-word',new Highlight(rw));else CSS.highlights.delete('dt-word');
    if(rw||r)D.keepInView(rw||r)}catch{}
}
const wordLen=(t,i)=>{const m=t.slice(i).match(/^[\p{L}\p{N}'’-]+/u);return m?m[0].length:1};

/* el: the element holding the German text; key: keeps the place for this text between visits */
const ICO={play:'<path d="M8 5v14l11-7z" fill="currentColor"/>',pause:'<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/>',stop:'<path d="M6 6h12v12H6z" fill="currentColor"/>',again:'<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M3.5 3.5v5.5H9z" fill="currentColor"/>'};
const icon=k=>{const t=document.createElement('template');t.innerHTML=`<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">${ICO[k]}</svg>`;return t.content.firstChild};
const SPEEDS=[.5,.75,1,1.25],RK='readSpeed';
D.readAloud=(el,{key='',clip=null}={})=>{
  let idx=key?(store.get(PK,{})[key]||0):0,state='idle',run=0;
  let speed=SPEEDS.includes(+S.prefs[RK])?+S.prefs[RK]:1;
  /* YouTube-style player (Ammar, 2026-12-21): icon buttons and a speed menu; while reading it floats above the tab bar
     when its place scrolls out of sight, so pause and stop are always at hand */
  const play=h('button',{class:'rb rb-main',type:'button'}),stop=h('button',{class:'rb',type:'button','aria-label':'إيقاف',title:'إيقاف'},icon('stop')),
    again=h('button',{class:'rb',type:'button','aria-label':'من البداية',title:'من البداية'},icon('again')),
    sp=h('select',{class:'rb-speed','aria-label':'سرعة القراءة',title:'سرعة القراءة'},SPEEDS.map(v=>h('option',{value:String(v),text:v+'×'})));
  sp.value=String(speed);
  const bar=h('div',{class:'readbar',role:'group'},again,play,stop,sp),slot=h('div',{class:'readslot'},bar);
  let seen=true;
  const dock=()=>{const fl=!seen&&state!=='idle'&&el.isConnected;bar.classList.toggle('floating',fl);slot.style.minHeight=fl?bar.offsetHeight+'px':''};
  if('IntersectionObserver'in window)new IntersectionObserver(es=>{seen=es[es.length-1].isIntersecting;dock()}).observe(slot);
  const save=()=>{if(!key)return;const p=store.get(PK,{});if(idx>0)p[key]=idx;else delete p[key];store.set(PK,p)};
  const ui=()=>{const k=state==='playing'?'pause':'play',t=state==='playing'?'إيقاف مؤقت':state==='paused'||idx>0?'تابعي القراءة':'استمعي للنص';
    play.replaceChildren(icon(k));play.setAttribute('aria-label',t);play.title=t;stop.disabled=again.disabled=state==='idle'&&idx===0;dock()};
  /* a shipped recording of this text, when there is one: the main button plays it instead of the device voice (no sentence marks:
     a recording has no times); pause stops it, «من البداية» plays it again */
  let clipUrl=null;if(clip&&D.courseAudio)D.courseAudio(clip.id,clip.lines).then(u=>{clipUrl=u||null}).catch(()=>{});
  async function playRec(){const my=++run;paint(el,null);const ok=await D.playClip(clipUrl,{rate:speed});if(my!==run)return true;
    if(state==='playing'){state='idle';idx=0;save();ui();if(active===ctl)active=null}return ok}
  async function loop(){
    if(clipUrl&&idx===0){const ok=await playRec();if(ok)return;clipUrl=null}
    const my=++run,text=D.plainText(el),ss=sentences(text);
    while(state==='playing'&&my===run&&idx<ss.length){
      if(!el.isConnected){halt();return}
      const s=ss[idx];paint(el,s);
      await D.speak(text.slice(s[0],s[1]),{rate:speed,onWord:(c,l)=>{if(my===run&&state==='playing')paint(el,s,[s[0]+c,s[0]+c+(l||wordLen(text,s[0]+c))])}});
      if(state!=='playing'||my!==run)return;
      idx++;save();
    }
    if(my===run&&state==='playing'){state='idle';idx=0;save();paint(el,null);ui();if(active===ctl)active=null}
  }
  function start(from){if(active&&active!==ctl)active.halt();active=ctl;if(from!=null)idx=from;state='playing';ui();loop()}
  function pause(){state='paused';run++;D.stopSpeak();save();const s=sentences(D.plainText(el))[idx];paint(el,s);ui()}
  function halt(){state='idle';run++;D.stopSpeak();idx=0;save();paint(el,null);ui();if(active===ctl)active=null}
  play.onclick=()=>state==='playing'?pause():start();
  stop.onclick=halt;
  again.onclick=()=>{run++;D.stopSpeak();start(0)};
  sp.onchange=()=>{speed=+sp.value;D.savePrefs&&D.savePrefs({[RK]:speed});if(state==='playing'){run++;D.stopSpeak();loop()}}; // the new speed applies from the current sentence
  const ctl={el,playing:()=>state==='playing',start,pause,halt,startAt:off=>{const ss=sentences(D.plainText(el));const i=ss.findIndex(s=>off<s[1]);start(i<0?0:i)}};
  players.set(el,ctl);ui();
  if(idx>0)requestAnimationFrame(()=>{if(el.isConnected&&state==='idle'){const s=sentences(D.plainText(el))[idx];if(s)paint(el,s)}}); // show where she stopped
  return slot;
};

/* she left the screen: the reading pauses and keeps its place */
window.addEventListener('dt:quiet',()=>{if(active&&active.playing())active.pause()});

/* select a word in a text with a player → «read from here» */
let selT=0;
document.addEventListener('selectionchange',()=>{clearTimeout(selT);selT=setTimeout(()=>{
  const sel=getSelection();let chip=document.getElementById('readchip');const node=sel&&sel.anchorNode;
  const host=node&&(node.nodeType===1?node:node.parentElement);let el=host&&host.closest('.ptr')?null:host,ctl=null;
  while(el&&!(ctl=players.get(el)))el=el.parentElement;
  if(!ctl||!String(sel).trim()){if(chip)chip.hidden=true;return}
  if(!chip){chip=h('button',{id:'readchip',type:'button',text:'اقرئي من هنا'});document.body.append(chip)}
  chip.onclick=()=>{chip.hidden=true;const tw=D.textWalk(ctl.el);let n,pos=0;
    while((n=tw.nextNode())){if(n===sel.anchorNode)break;pos+=n.nodeValue.length}
    const off=pos+(sel.anchorNode&&sel.anchorNode.nodeType===3?sel.anchorOffset:0);try{sel.removeAllRanges()}catch{}ctl.startAt(off)};
  chip.hidden=false;
},250)});
})();
