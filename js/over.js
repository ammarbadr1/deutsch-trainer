/* over.js — inside a lesson the learner stays in it (Ammar, 2026-12-23). Whatever a lesson links to opens over it, in a sheet;
   «إغلاق», «رجوع» or the phone's back button lead to the same place in the lesson.
     D.inLesson()            a lesson, story or exercise is open on the screen
     D.over(view, title)     inside a lesson: that screen's parts in a sheet, true. Elsewhere: D.show(view), false
     D.overLesson(opts)      a grammar lesson (path.js lessonView) in a sheet */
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
  const parts=[...$('#v-'+view).children].filter(e=>!e.matches('.chatmode,.needkey')),body=h('div',{class:'over-in'},parts);
  cur={view,parts,sheet:sheet(title,body,D.overHome)};
  return true;
};
D.overLesson=o=>{
  const area=h('div',{class:'s-area'}),s=sheet('درس',area,()=>{D.quiet();delete area.dataset.busy;s.gone()});
  D.lessonView(area,{...o,back:{text:'رجوع إلى الدرس',fn:()=>D.closeSheet(s)}});
};
/* where a card about the missing key belongs: the sheet on top, if there is one */
D.overTop=()=>[...document.querySelectorAll('.sheet.over')].pop()?.querySelector('.sheet-in>:last-child')||null;
})();
