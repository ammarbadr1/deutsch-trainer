/* keyboard.js — a small on-screen keyboard for a language whose letters the learner's own keyboard may not have.
   Only for packs with LANG.keyboard: {ask:'…?', rows:[['ض',…],…], signs:['َ',…]} (docs/engine.md). The first time the learner is to
   write in the language it asks once which keyboard they want (Ammar, 2026-12-22) and keeps the answer (pref tlKeys: true = on screen,
   false = the device's own, not set = not asked yet). With the device's own nothing is shown any more; Settings brings the keys back. */
(()=>{
'use strict';
if(!LANG.keyboard)return;
const D=window.DT,{h,S}=D;
const on=()=>S.prefs.tlKeys===true,asked=()=>S.prefs.tlKeys!=null;
const isField=e=>e&&e.matches&&e.matches('input,textarea')&&e.lang===LANG.code&&!e.disabled&&!/^(url|password|number)$/.test(e.type);
let field=null,box=null,signs=false;
const put=t=>{if(!field||!field.isConnected)return;const a=field.selectionStart??field.value.length,b=field.selectionEnd??a;
  if(t==null){const from=a===b?Math.max(0,a-1):a;field.setRangeText('',from,b,'end')}else field.setRangeText(t,a,b,'end');
  field.dispatchEvent(new Event('input',{bubbles:true}));field.focus({preventScroll:true})};
/* pointerdown keeps the focus in the field, so the caret stays */
const key=(t,fn,cls='',label)=>h('button',{type:'button',class:('tk '+cls).trim(),'data-noi18n':label?null:'','aria-label':label||null,tabindex:'-1',onpointerdown:e=>e.preventDefault(),onclick:fn,text:t});
function draw(){
  const K=LANG.keyboard;
  if(!asked()){box.replaceChildren(h('b',{class:'tk-ask','data-noi18n':'',text:K.ask}),
    h('div',{class:'acts tk-pick'},pick(false,'نعم، أستخدم لوحة جهازي'),pick(true,'لا، أظهري لوحة على الشاشة')));return}
  box.replaceChildren(
    h('div',{class:'tk-keys de',lang:LANG.code,dir:'rtl','data-noi18n':''},
      signs&&K.signs?h('div',{class:'tk-row'},K.signs.map(c=>key('\u25CC'+c,()=>put(c)))):null,
      K.rows.map(r=>h('div',{class:'tk-row'},r.map(c=>key(c,()=>put(c)))))),
    h('div',{class:'tk-row tk-low'},K.signs?key('\u25CC'+K.signs[0],()=>{signs=!signs;draw()},signs?'on':'','حركات'):null,
      key('␣',()=>put(' '),'wide','مسافة'),key('⌫',()=>put(null),'','احذفي')),
    pick(false,'لوحة مفاتيح جهازي','mini tk-own'));
}
const pick=(v,text,cls='btn ghost')=>h('button',{type:'button',class:cls,onpointerdown:e=>e.preventDefault(),text,onclick:()=>{const f=field;choose(v);
  D.toast('حُفظ اختياركِ. يمكنكِ تغييره من الإعدادات.');
  /* the phone opens its own keyboard only when the field is focused anew */
  if(f&&f.isConnected){f.blur();f.focus({preventScroll:true})}}});
function choose(v){D.savePrefs({tlKeys:v});if(box)box.remove();if(cb)cb.checked=v;mode()}
/* while it asks and with the on-screen keys the phone's own keyboard stays closed; a physical keyboard still works */
const mode=()=>{if(field)on()||!asked()?field.setAttribute('inputmode','none'):field.removeAttribute('inputmode')};
function open(f){
  if(field===f&&box&&box.isConnected)return;
  field=f;mode();
  if(asked()&&!on()){if(box)box.remove();return}
  if(!box)box=h('div',{class:'tkeys',role:'group','aria-label':'لوحة مفاتيح على الشاشة'});
  draw();(f.closest('form,.keyrow,.answer')||f).after(box);
}
/* Settings, under the answer sounds */
const cb=h('input',{type:'checkbox',id:'tlKeys'});cb.checked=on();cb.addEventListener('change',()=>choose(cb.checked));
{const at=D.$('#sounds');if(at)at.closest('label').after(h('label',{class:'acts',style:'align-items:center;margin:8px 0 0'},cb,h('span',{text:'لوحة مفاتيح على الشاشة: تظهر تحت الحقل عند الكتابة باللغة التي تتعلمينها.'})))}
document.addEventListener('focusin',e=>{if(isField(e.target))open(e.target);else if(box&&!box.contains(e.target)&&e.target.matches('input,textarea,select'))box.remove()});
/* the field was answered or left the page */
new MutationObserver(()=>{if(box&&box.isConnected&&(!field||!field.isConnected||field.disabled||!field.getClientRects().length))box.remove()}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','hidden']});
})();
