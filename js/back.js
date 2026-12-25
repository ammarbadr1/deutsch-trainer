/* back.js — one way back for the whole app (Ammar, 2026-12-22): the button «رجوع» at the top of every screen that has
   something behind it, and the phone's own back button or gesture, which does exactly the same.
   What is behind the current screen, nearest first: an open sheet → a step of the introduction → the chat or call inside a lesson → an inner screen
   (a lesson, an exercise, a story …) → the screen she came from. app.js reports each change of screen (D.navEnter);
   a module with inner screens says how to leave the open one:
     D.inner.<view> = () => null | {fn, n}   fn goes one level up, n = how many levels are open (default 1).
   The browser's history holds one entry per level, written in history.state as {dt: level, s: screens}. */
(()=>{
'use strict';
const D=window.DT,$=D.$;
const HOME=['today','learnhub','review','progress'];
D.inner={};
const st0=history.state||{};
let stack=Array.isArray(st0.s)&&st0.s.length?st0.s.map(v=>({v,y:0})):[{v:'today',y:0}];
let pos=+st0.dt||0,wait=0,timer=0;
const top=()=>stack[stack.length-1];
const innerOf=v=>{const f=D.inner[v];try{return f&&f()||null}catch(e){console.error(e);return null}};

/* a main screen starts over from «اليوم»; any other goes on top, once, so back never runs in circles.
   fresh: opened by a button elsewhere. If an inner screen opens together with it, back leaves both at once. */
D.navEnter=(v,{user,restore,nav}={})=>{
  const t=top();if(nav||t.v===v)return changed();
  t.y=window.scrollY;
  if(v==='today')stack=[{v,y:0}];
  else if(HOME.includes(v))stack=[{v:'today',y:stack[0].y},{v,y:0}];
  else stack=[...stack.filter(x=>x.v!==v),{v,y:0,fresh:!user&&!restore}];
  changed();
};

/* ---------- sheets and the introduction ---------- */
const sheets=()=>[...document.querySelectorAll('.sheet:not([hidden])')].filter(s=>s.id!=='onb');
const stepBack=s=>s.querySelector('[data-back]');
D.closeSheet=s=>{const x=s.querySelector('.sheet-top button:not(.tourq):not(.dedit)');if(x)x.click();else s.hidden=true};

function depth(){
  const t=top(),i=innerOf(t.v);
  return stack.length-1+(i&&!t.direct?i.n||1:0)+sheets().reduce((a,s)=>a+1+(stepBack(s)?1:0),0)+(D.onbDepth?D.onbDepth():0)+(D.talkOpen&&D.talkOpen()?1:0);
}
/* one step back; false when nothing is behind this screen */
function goBack(){
  const s=sheets().pop();
  if(s){const b=stepBack(s);if(b)b.click();else D.closeSheet(s);return true}
  if(D.onbDepth&&D.onbDepth()){D.onbBack();return true}
  if(D.talkBack&&D.talkBack())return true; // the chat or call inside a lesson (js/talk.js)
  D.flowBarClose&&D.flowBarClose();
  const t=top(),i=innerOf(t.v),direct=t.direct;
  if(i){D.quiet();D.talkHome&&D.talkHome();t.direct=false;i.fn();if(!direct){window.scrollTo({top:0});return true}}
  if(stack.length<2)return!!i;
  stack.pop();const p=top();
  if(t.v==='learn'&&D.learnTop)D.learnTop();
  D.show(p.v,undefined,{nav:true,restore:!!innerOf(p.v)||!!D.activityLabel(p.v)});
  const y=p.y;requestAnimationFrame(()=>window.scrollTo({top:y}));
  return true;
}
D.back=()=>{const r=goBack();changed();return r};

/* ---------- the browser's history follows the levels ---------- */
const state=n=>({dt:n,s:stack.map(x=>x.v)});
function sync(){
  timer=0;
  const t=top(),i=innerOf(t.v);
  if(t.fresh){t.fresh=false;t.direct=!!i}else if(!i)t.direct=false;
  const b=$('#backbtn'),hide=!i&&HOME.includes(t.v);if(b&&b.hidden!==hide)b.hidden=hide; // only a change: writing it again would wake the observer below, forever
  if(wait)return;
  const want=depth();
  if(want<pos){wait=setTimeout(()=>{wait=0;pos=want;changed()},900);history.go(want-pos);return}
  try{
    while(pos<want)history.pushState(state(++pos),'',location.href);
    if(JSON.stringify(history.state)!==JSON.stringify(state(pos)))history.replaceState(state(pos),'',location.href);
  }catch{}
}
function changed(){if(!timer)timer=setTimeout(sync,40)}
D.navChanged=changed;
window.addEventListener('popstate',e=>{
  const d=e.state&&+e.state.dt||0;
  if(wait){clearTimeout(wait);wait=0;pos=d;changed();return} // our own step, after a tap on «رجوع»
  let n=pos-d;pos=d;while(n-->0&&goBack());
  changed();
});
try{history.scrollRestoration='manual'}catch{}
$('#backbtn').addEventListener('click',()=>D.back());
/* inner screens and sheets open and close by changing the page */
new MutationObserver(changed).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
})();
