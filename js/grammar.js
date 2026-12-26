/* grammar.js — «القواعد»: every grammar topic of the curriculum, open at any time (no locks), the learner's
   status per topic, search in Arabic or German, and focused lessons on her most frequent mistakes.
   Lessons are the same as in the path; a topic that is a unit of her path gets its lesson step credited. */
(()=>{
'use strict';
const D=window.DT,{$,h,de,norm,S,LV,LEVELS}=D;
const ST={done:'أكملتِه',path:'في مساركِ',new:'جديد',review:'تحتاج مراجعة'};
/* search key: no case, no diacritics/tatweel, one form of alef */
const plain=s=>norm(String(s||'').replace(/[ً-ْٰـ]/g,'').replace(/[أإآ]/g,'ا'));
/* Arabic words are matched without the article and its prefixed forms (المجهول ~ للمجهول) */
const words=q=>q.split(' ').filter(Boolean).map(w=>w.length>4?w.replace(/^(وال|بال|فال|كال|لل|ال)/,''):w);
function status(g,p){
  const u=p&&p.units.find(x=>x.grammar[0]===g[0]);
  if((u&&u.done.lesson)||S.scores.some(s=>s.skill==='grammar'&&s.grammar===g[0]&&s.score>=60))return'done';
  return u?'path':'new';
}
D.inner.grammar=()=>$('#gr-area').firstChild?{fn:()=>{const a=$('#gr-area');delete a.dataset.busy;a.replaceChildren();if(D.activityDone){D.activityDone('grammar');if(!$('#p-area').firstChild)D.activityDone('path')}D.grammarShow()}}:null;
function open(g,lv){
  const p=D.loadPath(),u=p&&p.units.find(x=>x.grammar[0]===g[0]);
  const done=sc=>{const p2=D.loadPath(),u2=p2&&p2.units.find(x=>x.grammar[0]===g[0]);if(u2&&sc>=60)D.completeStep(u2.id,'lesson',sc);renderList()};
  const back={text:'رجوع إلى القواعد',fn:()=>{renderList();window.scrollTo({top:0})}};
  /* every topic has its reviewed course lesson (js/course-*.js), the same one the path opens: no Gemini */
  const i=(D.GRAMMAR[lv]||[]).findIndex(x=>x[0]===g[0]),C=i>=0&&D.courseLesson&&D.courseLesson(lv,i,g[0]);
  if(C&&D.courseView){D.courseView($('#gr-area'),C,{level:lv,title:'القواعد · '+lv,back,onDone:done});return}
  D.lessonView($('#gr-area'),{grammar:g[0],level:lv,topic:D.topicText(u?u.topic:(D.goalTopics()[0]||'alltag')),title:'القواعد · '+lv,
    back:{text:'رجوع إلى القواعد',fn:()=>{renderList();window.scrollTo({top:0})}},
    onDone:sc=>{const p2=D.loadPath(),u2=p2&&p2.units.find(x=>x.grammar[0]===g[0]);if(u2&&sc>=60)D.completeStep(u2.id,'lesson',sc);renderList()}});
}
function renderList(){
  const list=$('#gr-list');if(!list)return;
  const p=D.loadPath(),cur=(D.P().level)||'A2';const q=plain(($('#gr-q')||{}).value||'');
  list.replaceChildren(...LV.map(lv=>{
    const rows=D.GRAMMAR[lv].map((g,i)=>{const st=status(g,p),rv=D.gle&&D.gle.needsReview(lv,i);
      return h('div',{class:'gt-row','data-g':g[0],'data-k':plain(g[0]+' '+g[1])},
        h('div',{},de('b',g[0]),h('span',{class:'gt-ar',text:g[1]})),
        h('span',{class:'gt-st badge'+(rv?' r':st==='done'?' m':''),text:ST[rv?'review':st]}),
        h('button',{class:'mini',type:'button',text:'افتحي الدرس',onclick:()=>open(g,lv)}))});
    const done=D.GRAMMAR[lv].filter(g=>status(g,p)==='done').length;
    return h('details',{class:'gt-lv','data-lv':lv,open:lv===cur},h('summary',{},h('b',{text:LEVELS[lv][0]}),h('small',{class:'gt-n',text:`${done}/${rows.length}`})),...rows);
  }));
  filter(q);
}
function filter(q){
  const cur=(D.P().level)||'A2';
  for(const d of document.querySelectorAll('#gr-list details.gt-lv')){
    let any=false;for(const r of d.querySelectorAll('.gt-row')){const ok=!q||words(q).every(w=>r.dataset.k.includes(w));r.hidden=!ok;any=any||ok}
    d.hidden=!!q&&!any;d.open=q?any:d.dataset.lv===cur;
  }
}
const CATS=D.CATS;
function renderWeak(){
  const box=$('#gr-weak');if(!box)return;const cats=D.weakCats?D.weakCats({grammar:true}):[];
  if(!cats.length){box.replaceChildren();box.hidden=true;return} // nothing to show: the hint read as the description of the whole page (re-audit 2026-12-22)
  box.hidden=false;
  box.replaceChildren(h('h3',{style:'margin:0 0 8px',text:'قواعد تحتاجينها الآن'}),h('div',{class:'gt-weak'},...cats.map(([cat,v])=>h('div',{class:'wk'},
    h('b',{text:CATS[cat]||cat}),h('p',{class:'why',style:'margin:2px 0 6px',text:`${v.n} ${v.n===1?'خطأ':'أخطاء'} قيد التدريب`}),
    ...v.ex.slice(0,2).map(m=>h('div',{class:'pair',style:'font-size:15px'},de('del',m.wrong),h('span',{class:'arrow',text:'←'}),de('ins',m.right))),
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'درس مركّز',onclick:()=>focus(cat,v)}))))));
}
function focus(cat,v){D.focusLesson($('#gr-area'),cat,v,{text:'رجوع إلى القواعد',fn:()=>{renderWeak();renderList();window.scrollTo({top:0})}})}
D.grammarFocus=cat=>{D.show('grammar');const x=(D.weakCats?D.weakCats({grammar:true}):[]).find(([c])=>c===cat);if(x)focus(x[0],x[1])};
D.grammarShow=()=>{
  const head=$('#gr-head');if(!head)return;
  if(!$('#gr-q')){
    const inp=h('input',{id:'gr-q',type:'search',dir:'auto',autocomplete:'off',spellcheck:'false','aria-label':'ابحثي عن قاعدة',placeholder:'ابحثي عن قاعدة بالعربية أو بالألمانية'});
    inp.addEventListener('input',()=>filter(plain(inp.value)));
    head.replaceChildren(h('h2',{class:'h2',style:'margin-top:0',text:'القواعد'}),h('div',{id:'gr-weak'}),inp);
  }
  renderWeak();renderList();
  if(D.alphabetOpen&&!$('#gr-abc'))head.append(h('div',{id:'gr-abc',class:'card gt-abc'},h('b',{text:'البداية: الأبجدية الألمانية'}),
    h('span',{class:'why',text:' الحروف وأسماؤها والتهجئة'}),h('button',{class:'btn ghost',type:'button',text:'افتحي',onclick:()=>D.alphabetOpen($('#gr-area'),{back:{text:'رجوع',fn:()=>$('#gr-area').replaceChildren()}})})));
  if(D.formsOpen&&!$('#gr-forms'))head.append(h('div',{id:'gr-forms',class:'card gt-abc'},h('b',{text:'البداية: أشكال الحروف'}),
    h('button',{class:'btn ghost',type:'button',text:'افتحي',onclick:()=>D.formsOpen($('#gr-area'),{back:{text:'رجوع',fn:()=>$('#gr-area').replaceChildren()}})})));
  if(D.startOpen&&D.COURSE_START&&!$('#gr-start'))head.append(h('div',{id:'gr-start',class:'card gt-abc'},h('b',{text:'البداية: الضمائر'}),
    h('span',{class:'why'},' ',de('span',D.startForms())),h('button',{class:'btn ghost',type:'button',text:'افتحي',onclick:()=>D.startOpen($('#gr-area'),{text:'رجوع',fn:()=>$('#gr-area').replaceChildren()})})));
};
D.grammarOpen=(g,lv)=>{D.show('grammar');open(g,lv)};
})();
