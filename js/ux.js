/* ux.js — the Gemini key in context (an in-screen card + one sheet to add the key), the backup reminder,
   the level shown as one line instead of a menu, and keyboard support for every sheet (Escape, focus kept inside, focus returned). */
(()=>{
'use strict';
const D=window.DT,{$,h,S,store,toast}=D;
const DAY=864e5;

/* ---------- the key sheet: the one place to add the key from anywhere ---------- */
let keyAfter=null;
function keySheet(after){
  keyAfter=after||null;D.trk('key_open');
  const pop=$('#keysheet')||document.body.appendChild(h('div',{id:'keysheet',class:'sheet',role:'dialog','aria-modal':'true','aria-labelledby':'ks-h',hidden:true,onclick:e=>{if(e.target.id==='keysheet')close()}}));
  const close=()=>{pop.hidden=true};
  const done=()=>{close();const f=keyAfter;keyAfter=null;if(f)try{f()}catch(e){console.error(e)}};
  pop.replaceChildren(h('div',{class:'sheet-in'},
    h('div',{class:'sheet-top'},h('h3',{id:'ks-h',text:'مفتاح Gemini المجاني'}),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:close})),
    h('p',{class:'why',text:'إعداد لمرة واحدة، دقيقتان تقريباً. المفتاح يُحفظ في هذا الجهاز فقط، ولا يُرسل إلا إلى Google.'}),
    D.keyBox({onSaved:done}),
    h('p',{class:'hint',text:'بلا مفتاح تعمل: دروس المسار والقواعد، تمارين الاستماع والقراءة، المراجعة، المعجم، واختبار المستوى.'})));
  D.applyGender&&D.applyGender();
  pop.hidden=false;
  setTimeout(()=>{const b=pop.querySelector('.ksteps .btn:not(.ghost)');if(b)b.focus()},50);
}
D.keySheet=keySheet;
/* the phone threw the app away while she was on Google's page: back to the step she was at */
window.addEventListener('load',()=>{if(!S.key&&S.profile&&D.keyWasAway()){keySheet();D.keyBack()}});

/* ---------- «this needs a key»: a card that stays in the screen, instead of a message that disappears ----------
   «لاحقاً» is kept for 7 days on this device (dt_key_snooze, local: the key itself never leaves the device either).
   While it lasts, a screen that opens shows one compact line instead of the card; the full card comes back only when she
   taps something that really needs the key (needKey without quiet). */
const KC_T='هذه الميزة تحتاج مفتاح Gemini المجاني';
const KEY_SNOOZE='dt_key_snooze';
const keySnoozed=()=>Date.now()<store.get(KEY_SNOOZE,0);
D.keySnoozed=keySnoozed;
/* a way that works now, without the key, on the screens that need it (UX roadmap 1.3, Ammar 2026-12-25):
   the card does not only ask for the key, it also offers one thing she can do at once. Only shipped content. */
function listenDialog(){
  const lv=D.P().level||'A2',x=D.bankPick&&D.bankPick('listen',lv,'dialog');
  if(!x||!D.skillsOpenShared){D.show('skills');return}
  D.skillsOpenShared({kind:'listen',level:lv,key:'dialog|',data:x})}
const ALT={chat:{t:'استمعي إلى حوار جاهز بمستواكِ',s:'حوارات تأتي مع التطبيق، بمستوى مساركِ، مع أسئلة فهم.',go:listenDialog},
  learn:{t:'اقرئيه كما هو',s:'لروابط YouTube وللنص الملصوق: تقرئينه وتضغطين أي كلمة لترجمتها.',go:()=>D.readAsIs&&D.readAsIs()}};
/* what the requests send (pack/prompts.js: persona and the text); said once in the card */
const SENT='يُرسل إلى Google النص الذي تعملين عليه، واسمكِ وأهدافكِ ومستواكِ ليخاطبكِ المدرّب بها. بريدكِ وحسابكِ لا يُرسلان.';
/* the screens that cannot work without Gemini: the card comes with them, and «؟» says the state there only (Ammar, 2026-12-25) */
const NEED=['chat','live','exam'];D.keyNeedViews=NEED;
ALT.live=ALT.exam=ALT.chat;
const altOf=sec=>sec&&ALT[String(sec.id||'').replace(/^v-/,'')]||null;
function keyMini(alt){
  return h('div',{class:'needkey nk-mini',role:'group','aria-label':KC_T},
    h('span',{text:'ميزات Gemini متوقفة حتى تضيفي المفتاح.'}),
    h('button',{class:'linkbtn',type:'button',text:'أضيفي المفتاح',onclick:()=>keySheet()}),
    alt?h('button',{class:'linkbtn',type:'button',text:alt.t,onclick:e=>{const c=e.currentTarget.closest('.needkey');alt.go();if(c)c.remove()}}):null);
}
function keyCard(alt){
  return h('div',{class:'needkey',role:'group','aria-label':KC_T},
    h('p',{class:'nk-t',text:KC_T}),
    h('p',{class:'why',text:alt?'إعداد لمرة واحدة، دقيقتان تقريباً، والمفتاح يبقى في جهازكِ.':'إعداد لمرة واحدة، دقيقتان تقريباً، والمفتاح يبقى في جهازكِ. حتى ذلك الحين تعمل بلا مفتاح: الدروس، الاستماع والقراءة، المراجعة، والمعجم.'}),
    h('div',{class:'acts'},
      h('button',{class:'btn',type:'button',text:'أضيفي المفتاح الآن',onclick:()=>keySheet()}),
      h('button',{class:'btn ghost',type:'button',text:'لاحقاً',onclick:e=>{
        store.set(KEY_SNOOZE,Date.now()+7*DAY);D.trk('key_later');
        const c=e.currentTarget.closest('.needkey');if(!c)return;
        const m=keyMini(alt);c.replaceWith(m);D.applyGender&&D.applyGender();
        const b=m.querySelector('button');if(b)b.focus({preventScroll:true})}})),
    h('p',{class:'nk-sent',text:SENT}),
    alt?h('div',{class:'nk-alt'},h('p',{class:'nk-alt-h',text:'يعمل الآن بلا مفتاح:'}),
      h('button',{class:'btn ghost',type:'button',text:alt.t,onclick:e=>{const c=e.currentTarget.closest('.needkey');alt.go();if(c)c.remove()}}),h('p',{class:'why',text:alt.s})):null);
}
D.keyCard=()=>{const c=keyCard();setTimeout(()=>D.applyGender&&D.applyGender(),0);return c};
/* where: the screen to put the card in (default: the screen on display). quiet: no scrolling and no focus (when a screen opens) */
D.needKey=(where,{quiet=false}={})=>{
  if(S.key)return;
  const sec=where||D.overTop&&D.overTop()||document.querySelector('main > section:not([hidden])');if(!sec)return;
  let c=sec.querySelector(':scope > .needkey');
  const mini=quiet&&keySnoozed();
  if(!c||!quiet)D.trk('blocked',{why:'key',shown:quiet,mini}); // shown: the card came with the screen, nothing was tapped yet; mini: only the one-line reminder
  if(c&&!mini&&c.classList.contains('nk-mini')){c.remove();c=null} // she tapped something that needs the key: the whole card
  if(!c){const alt=altOf(sec);c=mini?keyMini(alt):keyCard(alt);sec.prepend(c);D.applyGender&&D.applyGender()}
  if(quiet)return;
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  c.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'});
  c.classList.remove('nk-pulse');void c.offsetWidth;c.classList.add('nk-pulse');
  const b=c.querySelector('.btn');if(b)b.focus({preventScroll:true});
};
/* ---------- an empty list says why it is empty and offers one next step ---------- */
/* where (js/track.js): empty_seen once per visit of the screen, empty_go when its button is tapped */
const emptySeen={};
D.emptyBox=(text,label,fn,where)=>{
  if(where&&emptySeen[where]!==D.viewSeq){emptySeen[where]=D.viewSeq;D.trk('empty_seen',{where})}
  return h('div',{class:'empty'},h('p',{text}),label&&fn?h('div',{class:'acts',style:'justify-content:center'},h('button',{class:'btn',type:'button',text:label,onclick:()=>{if(where)D.trk('empty_go',{where});fn()}})):null)};
/* the next lesson of the path, from anywhere (an empty list, «اليوم») */
D.goNextLesson=()=>{if(D.pathBegin)D.pathBegin();else D.show('path')};
function keyCardsClear(){for(const c of document.querySelectorAll('.needkey'))c.remove()}
D.keyCardsClear=keyCardsClear;

/* ---------- backup: ask the browser to keep the data, and remind her to save a copy ---------- */
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persisted().then(p=>{if(!p)navigator.storage.persist()}).catch(()=>{})}catch{}
const activeDays=()=>Object.values(S.days||{}).filter(d=>d&&((d.sent||0)+(d.mins||0)+(d.rev||0)>0||Object.keys(d).length)).length;
const backupDue=()=>{
  const last=store.get('dt_backup_last',0),snooze=store.get('dt_backup_snooze',0);
  return activeDays()>=7&&Date.now()-last>30*DAY&&Date.now()>snooze;
};
D.backupDue=()=>backupDue();
const lastLine=()=>{const last=store.get('dt_backup_last',0);return last?'آخر نسخة: '+new Date(last).toLocaleDateString(D.lang&&D.lang()==='de'?'de':D.lang&&D.lang()==='en'?'en':'ar'):'لم تحفظي نسخة بعد.'};
function doExport(after){D.exportAll();toast('تمّ تنزيل ملف النسخة ✓ احتفظي به في مكان آمن');for(const el of document.querySelectorAll('[data-backupline]'))el.textContent=lastLine();if(after)after()}
/* «اليوم» shows one suggestion card at a time: the backup first, then «خصّصي خطتكِ», then (in app.js) the Latin name */
const planDue=()=>{const p=S.profile;return!!p&&!p.planSet&&!(p.goals&&p.goals.length)&&activeDays()>=1&&Date.now()>store.get('dt_plan_snooze',0)};
function planCard(){
  const nf=$('#nameFix');if(nf)nf.remove();
  const card=h('div',{id:'planCard',class:'card namefix'},
    h('p',{style:'margin:0 0 4px;font-weight:700',text:'خصّصي خطتكِ'}),
    h('p',{class:'why',style:'margin:0 0 8px',text:'لماذا تتعلّمين الألمانية؟ امتحان، عمل، حياة يومية… أخبرينا لنقترح عليكِ المواضيع والتمارين المناسبة.'}),
    h('div',{class:'acts'},
      h('button',{class:'btn',type:'button',text:'خصّصي الآن',onclick:()=>{card.remove();D.openOnboarding('plan')}}),
      h('button',{class:'btn ghost',type:'button',text:'لاحقاً',onclick:()=>{store.set('dt_plan_snooze',Date.now()+7*DAY);card.remove()}})));
  if(!D.todaySlot||!$('#t-next'))return false;
  D.todaySlot(card);D.applyGender&&D.applyGender();return true;
}
D.todayCard=()=>{for(const id of['backupCard','planCard']){const o=$('#'+id);if(o)o.remove()}
  if(D.track&&D.track.card())return true;
  if(backupDue())return D.backupCard();
  if(planDue())return planCard();
  return false};
D.backupCard=()=>{
  const old=$('#backupCard');if(old)old.remove();
  if(!backupDue())return false;
  const nf=$('#nameFix');if(nf)nf.remove();
  const card=h('div',{id:'backupCard',class:'card namefix'},
    h('p',{style:'margin:0 0 4px;font-weight:700',text:'احفظي نسخة من تقدّمكِ'}),
    h('p',{class:'why',style:'margin:0 0 8px',text:'كل تقدّمكِ محفوظ في هذا المتصفح فقط. نسخة في ملف تحميه إذا مُسحت بيانات المتصفح أو غيّرتِ الجهاز.'}),
    h('div',{class:'acts'},
      h('button',{class:'btn',type:'button',text:'تنزيل نسخة',onclick:()=>doExport(()=>card.remove())}),
      h('button',{class:'btn ghost',type:'button',text:'لاحقاً',onclick:()=>{store.set('dt_backup_snooze',Date.now()+7*DAY);card.remove()}})));
  if(!D.todaySlot||!$('#t-next'))return false;
  D.todaySlot(card);D.applyGender&&D.applyGender();return true;
};
/* «اليوم» was drawn before this file loaded */
if(!$('#v-today').hidden)D.todayCard();
/* «تقدّمي»: the same backup, where she looks at what she has achieved */
{const sec=$('#v-progress');if(sec){
  const line=h('p',{class:'hint',style:'margin:6px 0 0','data-backupline':''});
  const card=h('div',{class:'card backup2'},
    h('h3',{style:'margin:0 0 4px;font-size:16px',text:'احفظي تقدّمكِ'}),
    h('p',{class:'why',style:'margin:0 0 8px',text:'كل تقدّمكِ محفوظ في هذا المتصفح فقط. خذي نسخة كل شهر، أو قبل تغيير الجهاز. تستعيدينها من الإعدادات ← «نسخة احتياطية».'}),
    h('button',{class:'btn ghost',type:'button',text:'تنزيل نسخة',onclick:()=>doExport(()=>{line.textContent=lastLine()})}),line);
  sec.append(card);
  const upd=()=>{line.textContent=lastLine()};upd();D.on(upd);
}}

/* ---------- the level: one line «مستواكِ: A2 · غيّري», the menu only when she wants to change it ---------- */
const lvLines=[];
function levelLine(sel){
  const lab=sel&&sel.closest('label');if(!lab||lab.dataset.lvline)return;lab.dataset.lvline='1';
  const val=h('b',{class:'lv-v de'}),hint=h('span',{class:'hint'});
  const line=h('div',{class:'lvline'},
    h('span',{text:'مستوى التمرين:'}),val,hint,
    h('button',{type:'button',class:'linkbtn',text:'غيّري',onclick:()=>{lab.hidden=false;line.hidden=true;sel.focus()}}));
  const sync=()=>{const o=sel.selectedOptions&&sel.selectedOptions[0];val.textContent=o?o.textContent:'';const pl=D.S.profile&&D.P().level;
    if(sel.id==='s-level'){const b=document.querySelector('[data-s][aria-pressed=true]'),r=b&&D.skillLevel(b.dataset.s);
      hint.textContent=pl&&sel.value===pl?(r&&r!==pl?`مستوى مساركِ. نتائجكِ في هذه المهارة تناسب ${r}`:'مستوى مساركِ'):pl?`مستوى مساركِ ${pl}`:'';return}
    hint.textContent=pl&&sel.value&&sel.value!==pl?`مساركِ ${pl}: هنا تتبع الصعوبة نتائجكِ في هذه المهارة`:'يتكيّف تلقائياً مع أدائكِ'};
  lab.before(line);lab.hidden=true;
  sel.addEventListener('change',()=>{sync();lab.hidden=true;line.hidden=false;const b=line.querySelector('.linkbtn');if(b)b.focus()});
  new MutationObserver(sync).observe(sel,{childList:true});
  lvLines.push(sync);sync();
}
for(const id of['level','l-level','s-level'])levelLine($('#'+id));
D.on(()=>{for(const f of lvLines)f()});
D.levelLinesSync=()=>{for(const f of lvLines)f()};


/* ---------- a lesson is a screen of its own: header with ✕, the lesson title and how far she is (sections seen / all) ---------- */
/* cards: a storage key. Then the lesson shows one section at a time, as a card (Ammar, 2026-12-21):
   «السابقة / التالية» at the bottom, a swipe, or a tap on the bar; the card she stopped at opens next time. */
const CPOS='dt_cardpos_v1';
D.focusOn=(area,{kicker='',title='',close=null,cards=null,share=null,keep=false}={})=>{
  if(area._focusOff)area._focusOff(); // what was open here ends now, not after the new header stands
  const old=area.querySelector(':scope > .focus-head');if(old)old.remove();
  const oldNav=area.querySelector(':scope > .fc-nav');if(oldNav)oldNav.remove();
  const secs=()=>[...area.querySelectorAll('details.lsec')];
  const bar=h('div',{class:'fh-bar'}),cnt=h('small',{class:'fh-n'});
  const t=h('div',{class:'fh-t',tabindex:'-1'},h('small',{text:kicker}),h('b',{text:title}));
  const x=h('button',{class:'fh-x',type:'button','aria-label':'رجوع',title:'رجوع',onclick:()=>{if(!D.back())leave()}},$('#backbtn svg').cloneNode(true));
  const leave=()=>{D.quiet();D.talkHome&&D.talkHome();off();if(!keep)area.replaceChildren();if(close)close();else window.scrollTo({top:0})};
  const fb=D.feedback&&S.prefs.reportBtn!==false?h('button',{class:'fh-fb',type:'button','aria-label':'أبلغي عن مشكلة في هذا الدرس',title:'أبلغي عن مشكلة في هذا الدرس',onclick:()=>D.feedback.open()}):null; // the header with «؟» is hidden while a lesson is open
  if(fb)fb.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 22V4"/><path d="M4 4h13l-2 4 2 4H4"/></svg>';
  const head=h('div',{class:'focus-head'},x,t,h('div',{class:'fh-acts'},share&&D.shareBtn?D.shareBtn(share,{icon:true}):null,fb,cnt),bar);
  area.prepend(head);
  let cur=0,nav=null,prev=null,next=null;
  const S0=secs();
  const lid=cards?cards.replace(/^course_/,''):'';let trkI=-1,over=!cards; // js/track.js: the card on display; the lesson was finished or closed
  const trkCard=s=>{if(trkI===cur||!s[cur])return;trkI=cur;D.trk('lesson_card',{id:lid,card:s[cur].dataset.k,i:cur+1,n:s.length})};
  const trkOff=()=>{if(over)return;over=true;D.trk('lesson_leave',{id:lid,i:cur+1,n:S0.length})};
  if(cards){
    area.classList.add('cards');
    const pos=store.get(CPOS,{});const saved=pos[cards];
    if(saved&&saved.i>0&&saved.i<S0.length){cur=saved.i;setTimeout(()=>toast('تابعتِ من حيث توقّفتِ'),300)}
    S0.forEach(d=>{const sm=d.querySelector(':scope > summary');if(sm){sm.tabIndex=-1;sm.addEventListener('click',e=>{if(area.classList.contains('cards'))e.preventDefault()})}});
    prev=h('button',{class:'btn ghost',type:'button',text:'السابقة',onclick:()=>go(cur-1)});
    next=h('button',{class:'btn',type:'button',text:'التالية',onclick:()=>{if(cur<secs().length-1)go(cur+1);else leave()}});
    nav=h('div',{class:'fc-nav'},prev,next);area.append(nav);
    /* swipe: in Arabic the next card lies to the left, so the finger moves to the right */
    let sx=0,sy=0,ok=false;
    area.addEventListener('touchstart',e=>{const el=e.target;ok=!el.closest('input,textarea,select,.gtable-wrap,.focus-head,.talkin');const p=e.touches[0];sx=p.clientX;sy=p.clientY},{passive:true});
    area.addEventListener('touchend',e=>{if(!ok||!area.classList.contains('cards'))return;const p=e.changedTouches[0],dx=p.clientX-sx,dy=p.clientY-sy;
      if(Math.abs(dx)<70||Math.abs(dx)<2*Math.abs(dy))return;const rtl=getComputedStyle(area).direction==='rtl';go(cur+((dx>0)===rtl?1:-1))},{passive:true});
    /* a finished quiz moves on by itself; the final test ends the lesson and the next visit starts from the beginning */
    area.addEventListener('card-done',e=>{const s=secs(),d=e.target.closest&&e.target.closest('details.lsec');const i=s.indexOf(d);
      if(i<0)return;d.dataset.seen='1';if(i===s.length-1){over=true;const p=store.get(CPOS,{});delete p[cards];store.set(CPOS,p);upd();return}
      setTimeout(()=>{if(cur===i&&area.isConnected)go(i+1)},1400)});
  }
  function go(i){const s=secs();if(i<0||i>=s.length)return;cur=i;
    if(cards){const p=store.get(CPOS,{});if(i>0)p[cards]={i,t:Date.now()};else delete p[cards];store.set(CPOS,p)}
    upd();window.scrollTo({top:0});const sm=s[i].querySelector(':scope > summary');(sm||t).focus({preventScroll:true})}
  const upd=()=>{const s=secs();
    if(cards){trkCard(s);s.forEach((d,i)=>{d.hidden=i!==cur;if(i===cur){d.open=true;d.dataset.seen='1'}});
      const hero=area.querySelector(':scope > .lvlhero');if(hero)hero.hidden=cur!==0;
      cnt.textContent=(cur+1)+' / '+s.length;prev.disabled=cur===0;next.textContent=cur===s.length-1?'إغلاق الدرس':'التالية';
      bar.replaceChildren(...s.map((d,i)=>{const sm=d.querySelector(':scope > summary');return h('button',{type:'button',class:i===cur?'cur':d.dataset.seen?'on':'','aria-label':(i+1)+'. '+(sm?sm.textContent.replace(/^\S+\s*/,''):''),'aria-current':i===cur?'step':null,onclick:()=>go(i)})}));
      return}
    let c=-1;s.forEach((d,i)=>{if(d.open){d.dataset.seen='1';c=i}});
    const seenN=s.filter(d=>d.dataset.seen).length;cnt.textContent=s.length?seenN+' / '+s.length:'';bar.hidden=!s.length;
    bar.setAttribute('aria-hidden','true');bar.replaceChildren(...s.map((d,i)=>h('i',{class:i===c?'cur':d.dataset.seen?'on':''})))};
  if(!cards)area.addEventListener('toggle',upd,true);upd();
  const set=()=>{if(head.isConnected&&!head.closest('[hidden]'))document.body.dataset.focus='lesson';else delete document.body.dataset.focus};
  const mo=new MutationObserver(()=>{if(!head.isConnected)off()});mo.observe(area,{childList:true});
  const mv=new MutationObserver(()=>requestAnimationFrame(set));mv.observe(document.body,{attributes:true,attributeFilter:['data-view']});
  function off(){if(area._focusOff!==off)return;area._focusOff=null;trkOff();delete document.body.dataset.focus;area.classList.remove('cards');mo.disconnect();mv.disconnect();area.removeEventListener('toggle',upd,true)}
  area._focusOff=off;set();D.applyGender&&D.applyGender();
  requestAnimationFrame(()=>{window.scrollTo({top:0});t.focus({preventScroll:true})});
};

/* ---------- sheets and the keyboard: Escape closes, Tab stays inside, focus goes back to where she was ---------- */
const openSheet=()=>[...document.querySelectorAll('.sheet:not([hidden])')].filter(s=>s.id!=='onb').pop();
const opener=new WeakMap();
const FOC='a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const watch=new MutationObserver(ms=>{for(const m of ms){const s=m.target;if(!s.classList||!s.classList.contains('sheet'))continue;
  if(!s.hidden){if(!opener.has(s)){const a=document.activeElement;if(a&&!s.contains(a))opener.set(s,a)}}
  else{const a=opener.get(s);opener.delete(s);if(a&&a.isConnected&&!openSheet())try{a.focus({preventScroll:true})}catch{}}}});
const track=s=>watch.observe(s,{attributes:true,attributeFilter:['hidden']});
for(const s of document.querySelectorAll('.sheet'))track(s);
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1&&n.classList.contains('sheet')){track(n);if(!n.hidden){const a=document.activeElement;if(a&&!n.contains(a))opener.set(n,a)}}}).observe(document.body,{childList:true});
document.addEventListener('keydown',e=>{
  const s=openSheet();if(!s)return;
  if(e.key==='Escape'){e.preventDefault();D.closeSheet(s);return}
  if(e.key==='Tab'){const f=[...s.querySelectorAll(FOC)].filter(el=>el.offsetParent!==null);if(!f.length)return;
    const first=f[0],last=f[f.length-1],a=document.activeElement;
    if(!s.contains(a)){e.preventDefault();first.focus();return}
    if(e.shiftKey&&a===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&a===last){e.preventDefault();first.focus()}}
});
})();

/* developer tools (voice studio, dictionary source) only with ?dev in the address; ?dev=0 turns it off */
(()=>{const q=new URLSearchParams(location.search);if(q.has('dev')){if(q.get('dev')==='0')localStorage.removeItem(window.DT.SK('dt_dev_v1'));else localStorage.setItem(window.DT.SK('dt_dev_v1'),'1')}
  document.body.classList.toggle('dev',localStorage.getItem(window.DT.SK('dt_dev_v1'))==='1')})();

/* the service worker (sw.js); not in index.html, because its content policy allows no inline scripts */
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});

/* ---------- settings in five groups (ux-evolution 05, Ammar 2026-12-22): which ones are open is a setting of this device;
   «الحساب والبيانات» starts open, so account and privacy are never hidden. A search opens every group and shows only what matches.
   D.settingsOpen(group) opens one, e.g. from a link to #settings-ai ---------- */
(()=>{
const D=window.DT,{$,S}=D;
const sec=$('#v-settings');if(!sec)return;
const groups=[...sec.querySelectorAll('details.sgroup')];
const saved=()=>(S.prefs&&S.prefs.setOpen)||null;
/* without a Gemini key, «الذكاء الاصطناعي» opens too: that is where the key goes */
function restore(){const o=saved();if(o)for(const g of groups)g.open=!!o[g.dataset.sg];if(!S.key){const a=groups.find(x=>x.dataset.sg==='ai');if(a)a.open=true}}
restore();
let searching=false;
for(const g of groups)g.addEventListener('toggle',()=>{if(searching)return;const o={};for(const x of groups)o[x.dataset.sg]=x.open;D.savePrefs({setOpen:o})});
D.settingsOpen=k=>{const g=groups.find(x=>x.dataset.sg===k);if(!g)return;g.open=true;requestAnimationFrame(()=>g.scrollIntoView({block:'start'}))};
const inp=$('#setSearch'),none=$('#setNone');
const norm=t=>(t||'').toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
const items=()=>groups.flatMap(g=>[...g.querySelectorAll(':scope > .card, :scope > .acts')]);
const parts=c=>[...c.querySelectorAll(':scope > label.acts, :scope > .grid2 > label, :scope > h2, :scope > h3')];
function search(){
  const q=norm(inp.value.trim());searching=!!q;let hits=0;
  for(const c of items()){
    if(!q){c.classList.remove('s-off');parts(c).forEach(p=>p.classList.remove('s-off'));continue}
    const all=norm(c.textContent).includes(q);c.classList.toggle('s-off',!all);if(all)hits++;
    const ps=parts(c),any=ps.some(p=>norm(p.textContent).includes(q));
    ps.forEach(p=>p.classList.toggle('s-off',all&&any&&!/^H/.test(p.tagName)&&!norm(p.textContent).includes(q)));
  }
  for(const g of groups){const has=!q||g.querySelector(':scope > .card:not(.s-off):not([hidden]), :scope > .acts:not(.s-off)');g.classList.toggle('s-off',!has);if(q)g.open=!!has}
  if(!q)restore();
  none.hidden=!q||hits>0;
}
if(inp)inp.addEventListener('input',search);
})();
