/* keyboard.js — a small on-screen keyboard for a language whose letters the learner's own keyboard may not have.
   Only for packs with LANG.keyboard: {rows:[['ض',…],…], signs:['َ',…]} (docs/engine.md). It opens under the field that is being
   written in; «لوحة مفاتيح جهازي» switches to the device's own keyboard and is remembered (pref tlKeys). */
(()=>{
'use strict';
if(!LANG.keyboard)return;
const D=window.DT,{h,S}=D;
const on=()=>S.prefs.tlKeys!==false;
const isField=e=>e&&e.matches&&e.matches('input,textarea')&&e.lang===LANG.code&&!e.disabled&&!/^(url|password|number)$/.test(e.type);
let field=null,box=null,signs=false;
const put=t=>{if(!field||!field.isConnected)return;const a=field.selectionStart??field.value.length,b=field.selectionEnd??a;
  if(t==null){const from=a===b?Math.max(0,a-1):a;field.setRangeText('',from,b,'end')}else field.setRangeText(t,a,b,'end');
  field.dispatchEvent(new Event('input',{bubbles:true}));field.focus({preventScroll:true})};
/* pointerdown keeps the focus in the field, so the caret stays */
const key=(t,fn,cls='',label)=>h('button',{type:'button',class:('tk '+cls).trim(),'data-noi18n':label?null:'','aria-label':label||null,tabindex:'-1',onpointerdown:e=>e.preventDefault(),onclick:fn,text:t});
function draw(){
  const K=LANG.keyboard;
  box.replaceChildren(...(on()?[
    h('div',{class:'tk-keys de',lang:LANG.code,dir:'rtl','data-noi18n':''},
      signs&&K.signs?h('div',{class:'tk-row'},K.signs.map(c=>key('\u25CC'+c,()=>put(c)))):null,
      K.rows.map(r=>h('div',{class:'tk-row'},r.map(c=>key(c,()=>put(c)))))),
    h('div',{class:'tk-row tk-low'},K.signs?key('\u25CC'+K.signs[0],()=>{signs=!signs;draw()},signs?'on':'','حركات'):null,
      key('␣',()=>put(' '),'wide','مسافة'),key('⌫',()=>put(null),'','احذفي'))]:[]),
    h('button',{type:'button',class:'mini tk-own',tabindex:'-1',onpointerdown:e=>e.preventDefault(),text:on()?'لوحة مفاتيح جهازي':'لوحة مفاتيح على الشاشة',onclick:()=>{D.savePrefs({tlKeys:!on()});mode();draw();if(field){field.blur();field.focus({preventScroll:true})}}}));
}
/* with the on-screen keys the phone's own keyboard stays closed; a physical keyboard still works */
const mode=()=>{if(field)on()?field.setAttribute('inputmode','none'):field.removeAttribute('inputmode')};
function open(f){
  if(field===f&&box&&box.isConnected)return;
  field=f;mode();if(!box)box=h('div',{class:'tkeys',role:'group','aria-label':'لوحة مفاتيح على الشاشة'});
  draw();(f.closest('form,.keyrow,.answer')||f).after(box);
}
document.addEventListener('focusin',e=>{if(isField(e.target))open(e.target);else if(box&&!box.contains(e.target)&&e.target.matches('input,textarea,select'))box.remove()});
/* the field was answered or left the page */
new MutationObserver(()=>{if(box&&box.isConnected&&(!field||!field.isConnected||field.disabled||!field.getClientRects().length))box.remove()}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','hidden']});
})();
