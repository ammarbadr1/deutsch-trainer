/* over.js — inside a lesson the learner stays in it (Ammar, 2026-12-23). Whatever a lesson links to opens over it, in a sheet;
   «إغلاق», «رجوع» or the phone's back button lead to the same place in the lesson.
     D.inLesson()            a lesson, story or exercise is open on the screen
     D.over(view, title)     inside a lesson: that screen's parts in a sheet, true. Elsewhere: D.show(view), false
     D.overLesson(opts)      a grammar lesson (path.js lessonView) in a sheet
   The steps of a path unit stay on «مساري» too (Ammar, 2026-12-24): there is one place for listening, reading and writing, one
   chat and one gender exercise in the app; while a step uses one of them, its parts stand in #p-area.
     D.stepIn(view, {kicker, title})   moves them there, under the header of a lesson; false when that is not possible
     D.stepView()                      the view whose parts are there now, or undefined
     D.stepHome()                      puts them back (path.js pathShow, show() of that view) */
(()=>{
'use strict';
const D=window.DT,{$,h}=D;
const IN=['path','grammar','learn','stories','skills'];
D.inLesson=()=>{const v=document.body.dataset.view,f=IN.includes(v)&&D.inner[v];return!!(f&&f())};
let cur=null; // {view, sheet, parts}
/* before all other sheets in the page: the dictionary opened from it lies on top */
const sheet=(title,body,close)=>{
  const s=h('div',{class:'sheet over',role:'dialog','aria-modal':'true','aria-label':title,onclick:e=>{if(e.target===s)close()}},
    h('div',{class:'sheet-in'},h('div',{class:'sheet-top'},h('h3',{text:title}),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:close})),body));
  const from=document.activeElement,all=document.querySelectorAll('.sheet.over');(all.length?all[all.length-1]:$('main')).after(s);
  D.applyGender&&D.applyGender();s.querySelector('.sheet-top button').focus({preventScroll:true});
  s.gone=()=>{s.remove();if(from&&from.isConnected)from.focus({preventScroll:true})};return s};
D.overHome=()=>{if(!cur)return;const c=cur;cur=null;D.quiet();$('#v-'+c.view).append(...c.parts);c.sheet.gone()};
D.overView=()=>cur&&cur.view;
D.over=(view,title)=>{
  if(cur&&cur.view===view)return true;
  if(!D.inLesson()){D.show(view);return false}
  D.overHome();D.quiet();
  const parts=[...$('#v-'+view).children].filter(e=>!e.matches('.chatmode,.needkey,.tmap,.focus-head')),body=h('div',{class:'over-in'},parts);
  cur={view,parts,sheet:sheet(title,body,D.overHome)};
  return true;
};
D.overLesson=o=>{
  const area=h('div',{class:'s-area'}),s=sheet('درس',area,()=>{D.quiet();delete area.dataset.busy;s.gone()});
  D.lessonView(area,{...o,back:{text:'رجوع إلى الدرس',fn:()=>D.closeSheet(s)}});
};
/* what moves (null: everything but the switch between screens and the card for the key) and how its module stops the open exercise */
const STEP={skills:{parts:()=>[$('#s-area')],stop:()=>D.skillsStop()},chat:{parts:null,stop:null},genus:{parts:null,stop:()=>D.genusStop()}};
let st=null; // {view, host, parts, old, gone}
D.stepView=()=>st?st.view:undefined;
D.stepHome=()=>{
  if(!st)return;const c=st;st=null;c.gone.disconnect();
  const sec=$('#v-'+c.view);
  if(c.view==='skills')sec.querySelector('.setup').after(...c.parts);else sec.append(...c.parts);
  if(c.old)$('#log').prepend(...c.old);
  if(STEP[c.view].stop)STEP[c.view].stop();
  c.host.remove()};
D.stepIn=(view,{kicker='',title=''}={})=>{
  const o=STEP[view],area=$('#p-area');if(!o)return false;
  if(document.body.dataset.view!=='path')D.show('path');
  D.stepHome();D.overHome();D.quiet();if(D.talkHome)D.talkHome();
  /* earlier chats wait outside and return with the log; one still going on stays for its summary */
  const old=view==='chat'&&!D.chatOn()?[...$('#log').children]:null;if(old)for(const e of old)e.remove();
  const parts=o.parts?o.parts():[...$('#v-'+view).children].filter(e=>!e.matches('.chatmode,.needkey,.tmap,.focus-head'));
  const host=h('div',{class:'stepin','data-step':view},parts);
  area.dataset.busy='1';area.replaceChildren(host);
  const gone=new MutationObserver(()=>{if(st&&!st.host.isConnected)D.stepHome()});gone.observe(area,{childList:true});
  st={view,host,parts,old,gone};
  D.focusOn(area,{kicker,title,close:()=>D.pathShow()});
  return true};
/* where a card about the missing key belongs: the sheet on top, if there is one */
D.overTop=()=>[...document.querySelectorAll('.sheet.over')].pop()?.querySelector('.sheet-in>:last-child')||null;
})();
