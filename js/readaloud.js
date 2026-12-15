/* readaloud.js — listen to a text sentence by sentence. The sentence being read is highlighted (and the word, where
   the voice reports word positions: desktop browsers, the Android app), with play/pause, stop and slow. Pausing keeps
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
  const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n,pos=0,set=false;const r=document.createRange();
  while((n=tw.nextNode())){const len=n.nodeValue.length;if(!set&&a<pos+len){r.setStart(n,a-pos);set=true}if(set&&b<=pos+len){r.setEnd(n,b-pos);return r}pos+=len}
  return null;
}
function paint(el,s,w){
  if(!HL)return;
  try{const r=s&&rangeOf(el,s[0],s[1]);if(r)CSS.highlights.set('dt-read',new Highlight(r));else CSS.highlights.delete('dt-read');
    const rw=w&&rangeOf(el,w[0],w[1]);if(rw)CSS.highlights.set('dt-word',new Highlight(rw));else CSS.highlights.delete('dt-word');
    if(r&&!w){const q=r.getBoundingClientRect();if(q.bottom>innerHeight-90||q.top<60)scrollBy({top:q.top-innerHeight/3,behavior:'smooth'})}}catch{}
}
const wordLen=(t,i)=>{const m=t.slice(i).match(/^[\p{L}\p{N}'’-]+/u);return m?m[0].length:1};

/* el: the element holding the German text; key: keeps the place for this text between visits */
D.readAloud=(el,{key=''}={})=>{
  let idx=key?(store.get(PK,{})[key]||0):0,state='idle',slow=false,run=0;
  const play=h('button',{class:'btn',type:'button'}),stop=h('button',{class:'btn ghost',type:'button',text:'إيقاف'}),
    sl=h('button',{class:'mini',type:'button','aria-pressed':String(slow),text:'بطيء'});
  const bar=h('div',{class:'acts readbar'},play,stop,sl);
  const save=()=>{if(!key)return;const p=store.get(PK,{});if(idx>0)p[key]=idx;else delete p[key];store.set(PK,p)};
  const ui=()=>{play.textContent=state==='playing'?'إيقاف مؤقت':state==='paused'||idx>0?'تابعي القراءة':'استمعي للنص';stop.disabled=state==='idle'&&idx===0};
  async function loop(){
    const my=++run,text=el.textContent,ss=sentences(text);
    while(state==='playing'&&my===run&&idx<ss.length){
      if(!el.isConnected){halt();return}
      const s=ss[idx];paint(el,s);
      await D.speak(text.slice(s[0],s[1]),{rate:slow?Math.min(.8,D.speakRate()*.8):D.speakRate(),onWord:(c,l)=>{if(my===run&&state==='playing')paint(el,s,[s[0]+c,s[0]+c+(l||wordLen(text,s[0]+c))])}});
      if(state!=='playing'||my!==run)return;
      idx++;save();
    }
    if(my===run&&state==='playing'){state='idle';idx=0;save();paint(el,null);ui();if(active===ctl)active=null}
  }
  function start(from){if(active&&active!==ctl)active.halt();active=ctl;if(from!=null)idx=from;state='playing';ui();loop()}
  function pause(){state='paused';run++;D.stopSpeak();save();const s=sentences(el.textContent)[idx];paint(el,s);ui()}
  function halt(){state='idle';run++;D.stopSpeak();idx=0;save();paint(el,null);ui();if(active===ctl)active=null}
  play.onclick=()=>state==='playing'?pause():start();
  stop.onclick=halt;
  sl.onclick=()=>{slow=!slow;sl.setAttribute('aria-pressed',String(slow))};
  const ctl={el,start,pause,halt,startAt:off=>{const ss=sentences(el.textContent);const i=ss.findIndex(s=>off<s[1]);start(i<0?0:i)}};
  players.set(el,ctl);ui();
  if(idx>0)requestAnimationFrame(()=>{if(el.isConnected&&state==='idle'){const s=sentences(el.textContent)[idx];if(s)paint(el,s)}}); // show where she stopped
  return bar;
};

/* select a word in a text with a player → «read from here» */
let selT=0;
document.addEventListener('selectionchange',()=>{clearTimeout(selT);selT=setTimeout(()=>{
  const sel=getSelection();let chip=document.getElementById('readchip');const node=sel&&sel.anchorNode;
  const host=node&&(node.nodeType===1?node:node.parentElement);let el=host,ctl=null;
  while(el&&!(ctl=players.get(el)))el=el.parentElement;
  if(!ctl||!String(sel).trim()){if(chip)chip.hidden=true;return}
  if(!chip){chip=h('button',{id:'readchip',type:'button',text:'اقرئي من هنا'});document.body.append(chip)}
  chip.onclick=()=>{chip.hidden=true;const tw=document.createTreeWalker(ctl.el,NodeFilter.SHOW_TEXT);let n,pos=0;
    while((n=tw.nextNode())){if(n===sel.anchorNode)break;pos+=n.nodeValue.length}
    const off=pos+(sel.anchorNode&&sel.anchorNode.nodeType===3?sel.anchorOffset:0);try{sel.removeAllRanges()}catch{}ctl.startAt(off)};
  chip.hidden=false;
},250)});
})();
