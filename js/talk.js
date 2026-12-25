/* talk.js — the written chat and the voice call inside a lesson (Ammar, 2026-12-23): she stays in the lesson.
   There is one chat and one call in the app (app.js, live.js). While a lesson uses one of them, its parts are moved from
   its own screen into the lesson, and back again when the talk or the lesson is closed.
     D.talkBox({id, topic: () => [title, text for the coach], labels: {chat, live}, prep}) → the two buttons and the place below them
     D.talkHome() puts everything back; D.talkBack() closes an open talk («رجوع»), false when none is on display. */
(()=>{
'use strict';
const D=window.DT,{$,h,S}=D;
const logs={chat:$('#log'),live:$('#l-log')};
let cur=null;   // {id, mode, host, parts, old, paint, seen, gone}
let last=null;  // the last written chat of a lesson: opened again, it goes on
const shown=()=>!!cur&&cur.host.isConnected&&!cur.host.closest('[hidden]');

function home({end=true}={}){
  if(!cur)return;
  const c=cur;cur=null;c.seen.disconnect();c.gone.disconnect();
  $('#v-'+c.mode).append(...c.parts);
  if(c.mode==='chat'){logs.chat.prepend(...c.old);last={id:c.id,old:c.old}}
  else if(end)D.liveEnd();
  c.host.hidden=true;c.paint();
}
D.talkHome=home;
D.talkOpen=shown;
D.talkBack=()=>{if(!shown())return false;const b=cur.host.parentElement;home();b.scrollIntoView({block:'nearest'});return true};

async function open(o,mode,host,paint){
  if(cur&&cur.host===host&&cur.mode===mode)return;
  if(!S.key){D.needKey(host.parentElement);return}
  home();if(D.stepView&&D.stepView()===mode)D.stepHome(); // a step of the path was using it
  const sel=$(mode==='chat'?'#topic':'#l-topic');
  const again=mode==='chat'&&last&&last.id===o.id&&sel.value===o.id&&D.chatOn();
  if(!again){
    if(mode==='chat')await D.chatEnd();else D.liveEnd(); // what ran before ends on its own screen
    if(cur||!host.isConnected)return;
    if(o.prep)o.prep();
    if(D.CTX.step==='chat'){D.CTX.unit=null;D.CTX.step=null} // not the unit's own conversation
    D.TOPICS[o.id]=o.topic();
    if(!sel.querySelector(`option[value="${o.id}"]`))sel.prepend(h('option',{value:o.id,text:D.TOPICS[o.id][0]}));
    sel.value=o.id;
  }
  const sec=$('#v-'+mode),old=mode!=='chat'?[]:again?last.old:[...logs.chat.children];
  for(const e of old)e.remove(); // earlier chats wait outside, and return with the log
  const parts=[...sec.children].filter(e=>!e.matches('.chatmode,.needkey,.tmap,.focus-head'));
  host.replaceChildren(...parts);host.hidden=false;
  /* a call must not go on where she cannot see it: another card of the lesson ends it. A chat waits for her */
  const box=host.closest('details'),seen=new MutationObserver(()=>{if(cur&&cur.mode==='live'&&(box.hidden||!box.open))D.liveEnd()});
  if(box)seen.observe(box,{attributes:true,attributeFilter:['hidden','open']});
  const gone=new MutationObserver(()=>{if(cur&&!cur.host.isConnected)home()});
  gone.observe(host.closest('section'),{childList:true,subtree:true});
  cur={id:o.id,mode,host,parts,old,paint,seen,gone};paint();
  if(!again)(mode==='chat'?D.startChat:D.liveStart)();
}

D.talkBox=o=>{
  const host=h('div',{class:'talkin',hidden:true}),b={};
  const paint=()=>{const m=cur&&cur.host===host?cur.mode:null;
    for(const k of['chat','live']){b[k].setAttribute('aria-pressed',String(m===k));b[k].classList.toggle('ghost',m?m!==k:k==='live')}};
  for(const k of['chat','live'])b[k]=h('button',{class:'btn',type:'button',text:o.labels[k],onclick:()=>open(o,k,host,paint)});
  paint();
  return h('div',{},h('div',{class:'acts'},b.chat,b.live),host);
};
})();
