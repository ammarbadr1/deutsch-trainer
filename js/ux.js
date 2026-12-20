/* ux.js — the Gemini key in context (an in-screen card + one sheet to add the key), the backup reminder,
   the level shown as one line instead of a menu, and keyboard support for every sheet (Escape, focus kept inside, focus returned). */
(()=>{
'use strict';
const D=window.DT,{$,h,S,store,toast}=D;
const DAY=864e5;

/* ---------- the key sheet: the one place to add the key from anywhere ---------- */
let keyAfter=null;
function keySheet(after){
  keyAfter=after||null;
  const pop=$('#keysheet')||document.body.appendChild(h('div',{id:'keysheet',class:'sheet',role:'dialog','aria-modal':'true','aria-labelledby':'ks-h',hidden:true,onclick:e=>{if(e.target.id==='keysheet')close()}}));
  const close=()=>{pop.hidden=true};
  const inp=h('input',{type:'text',dir:'ltr',placeholder:'AIza… أو AQ.…',autocomplete:'off',spellcheck:'false','aria-label':'مفتاح Gemini'});
  const msg=h('p',{class:'hint keymsg',role:'status'});
  const say=(t,ok)=>{msg.textContent=t;msg.className='hint keymsg '+(ok?'ok':'no')};
  const save=async k=>{
    say('أتحقّق من المفتاح…',true);
    const r=await D.setKey(k);
    if(!r.ok&&r.err&&r.err.code==='bad_key'){say('لم يقبل Google هذا المفتاح. انسخيه من جديد من AI Studio وحاولي مرة أخرى.',false);return}
    close();keyCardsClear();
    toast(r.ok?'تمّ حفظ المفتاح ✓ يمكنكِ المتابعة الآن':D.failMsg(r.err));
    const f=keyAfter;keyAfter=null;if(f)try{f()}catch(e){console.error(e)}
  };
  const form=h('form',{class:'keyrow',onsubmit:e=>{e.preventDefault();const k=inp.value.trim().replace(/\s+/g,'');if(!k){inp.focus();return}if(!D.KEY_RE.test(k)){say(D.KEY_BAD,false);return}save(k)}},
    inp,h('button',{class:'btn',type:'submit',text:'حفظ'}));
  pop.replaceChildren(h('div',{class:'sheet-in'},
    h('div',{class:'sheet-top'},h('h3',{id:'ks-h',text:'مفتاح Gemini المجاني'}),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:close})),
    h('p',{class:'why',text:'إعداد لمرة واحدة، دقيقتان تقريباً. المفتاح يُحفظ في هذا الجهاز فقط، ولا يُرسل إلا إلى Google.'}),
    h('ol',{class:'ksteps'},
      h('li',{text:'اضغطي «احصلي على المفتاح» وسجّلي الدخول بحساب Google.'}),
      h('li',{text:'في الصفحة التي تفتح اضغطي «Create API key» ثم «Copy».'}),
      h('li',{text:'ارجعي إلى هنا واضغطي «الصقي المفتاح».'})),
    D.keyTools(inp,save,say),form,msg,
    h('p',{class:'hint',text:'بلا مفتاح تعمل: دروس المسار والقواعد، تمارين الاستماع والقراءة، المراجعة، المعجم، واختبار المستوى.'})));
  D.applyGender&&D.applyGender();
  pop.hidden=false;
  setTimeout(()=>{const b=pop.querySelector('.keypaste');if(b)b.focus()},50);
}
D.keySheet=keySheet;

/* ---------- «this needs a key»: a card that stays in the screen, instead of a message that disappears ---------- */
const KC_T='هذه الميزة تحتاج مفتاح Gemini المجاني';
function keyCard(){
  return h('div',{class:'needkey',role:'group','aria-label':KC_T},
    h('p',{class:'nk-t',text:KC_T}),
    h('p',{class:'why',text:'إعداد لمرة واحدة، دقيقتان تقريباً، والمفتاح يبقى في جهازكِ. حتى ذلك الحين تعمل بلا مفتاح: الدروس، الاستماع والقراءة، المراجعة، والمعجم.'}),
    h('div',{class:'acts'},
      h('button',{class:'btn',type:'button',text:'أضيفي المفتاح الآن',onclick:()=>keySheet()}),
      h('button',{class:'btn ghost',type:'button',text:'لاحقاً',onclick:e=>{const c=e.currentTarget.closest('.needkey');if(c)c.remove()}})));
}
D.keyCard=()=>{const c=keyCard();setTimeout(()=>D.applyGender&&D.applyGender(),0);return c};
/* where: the screen to put the card in (default: the screen on display). quiet: no scrolling and no focus (when a screen opens) */
D.needKey=(where,{quiet=false}={})=>{
  if(S.key)return;
  const sec=where||document.querySelector('main > section:not([hidden])');if(!sec)return;
  let c=sec.querySelector(':scope > .needkey');
  if(!c){c=keyCard();sec.prepend(c);D.applyGender&&D.applyGender()}
  if(quiet)return;
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  c.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'});
  c.classList.remove('nk-pulse');void c.offsetWidth;c.classList.add('nk-pulse');
  const b=c.querySelector('.btn');if(b)b.focus({preventScroll:true});
};
function keyCardsClear(){for(const c of document.querySelectorAll('.needkey'))c.remove()}
D.keyCardsClear=keyCardsClear;

/* ---------- backup: ask the browser to keep the data, and remind her to save a copy ---------- */
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persisted().then(p=>{if(!p)navigator.storage.persist()}).catch(()=>{})}catch{}
const activeDays=()=>Object.values(S.days||{}).filter(d=>d&&((d.sent||0)+(d.mins||0)+(d.rev||0)>0||Object.keys(d).length)).length;
const backupDue=()=>{
  const last=store.get('dt_backup_last',0),snooze=store.get('dt_backup_snooze',0);
  return activeDays()>=7&&Date.now()-last>30*DAY&&Date.now()>snooze;
};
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
  const hero=$('#v-today .hero');if(!hero)return false;
  hero.insertAdjacentElement('afterend',card);D.applyGender&&D.applyGender();return true;
}
D.todayCard=()=>{for(const id of['backupCard','planCard']){const o=$('#'+id);if(o)o.remove()}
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
  const hero=$('#v-today .hero');if(!hero)return false;
  hero.insertAdjacentElement('afterend',card);D.applyGender&&D.applyGender();return true;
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
  const val=h('b',{class:'lv-v de'});
  const line=h('div',{class:'lvline'},
    h('span',{text:'مستواكِ:'}),val,h('span',{class:'hint',text:'يتكيّف تلقائياً مع أدائكِ'}),
    h('button',{type:'button',class:'linkbtn',text:'غيّري',onclick:()=>{lab.hidden=false;line.hidden=true;sel.focus()}}));
  const sync=()=>{const o=sel.selectedOptions&&sel.selectedOptions[0];val.textContent=o?o.textContent:''};
  lab.before(line);lab.hidden=true;
  sel.addEventListener('change',()=>{sync();lab.hidden=true;line.hidden=false;const b=line.querySelector('.linkbtn');if(b)b.focus()});
  new MutationObserver(sync).observe(sel,{childList:true});
  lvLines.push(sync);sync();
}
for(const id of['level','l-level','s-level'])levelLine($('#'+id));
D.on(()=>{for(const f of lvLines)f()});
D.levelLinesSync=()=>{for(const f of lvLines)f()};


/* ---------- a lesson is a screen of its own: header with ✕, the lesson title and how far she is (sections seen / all) ---------- */
D.focusOn=(area,{kicker='',title='',close=null}={})=>{
  const old=area.querySelector(':scope > .focus-head');if(old)old.remove();
  const secs=()=>[...area.querySelectorAll('details.lsec')];
  const bar=h('div',{class:'fh-bar','aria-hidden':'true'}),cnt=h('small',{class:'fh-n'});
  const t=h('div',{class:'fh-t',tabindex:'-1'},h('small',{text:kicker}),h('b',{text:title}));
  const x=h('button',{class:'fh-x',type:'button','aria-label':'إغلاق الدرس',title:'إغلاق الدرس',text:'✕',onclick:()=>{off();area.replaceChildren();if(close)close();else window.scrollTo({top:0})}});
  const head=h('div',{class:'focus-head'},x,t,cnt,bar);
  area.prepend(head);
  const upd=()=>{const s=secs();let cur=-1;s.forEach((d,i)=>{if(d.open){d.dataset.seen='1';cur=i}});
    const seenN=s.filter(d=>d.dataset.seen).length;cnt.textContent=seenN+' / '+s.length;
    bar.replaceChildren(...s.map((d,i)=>h('i',{class:i===cur?'cur':d.dataset.seen?'on':''})))};
  area.addEventListener('toggle',upd,true);upd();
  const set=()=>{if(head.isConnected&&!head.closest('[hidden]'))document.body.dataset.focus='lesson';else delete document.body.dataset.focus};
  const mo=new MutationObserver(()=>{if(!head.isConnected)off()});mo.observe(area,{childList:true});
  const mv=new MutationObserver(()=>requestAnimationFrame(set));mv.observe(document.body,{attributes:true,attributeFilter:['data-view']});
  function off(){delete document.body.dataset.focus;mo.disconnect();mv.disconnect();area.removeEventListener('toggle',upd,true)}
  set();D.applyGender&&D.applyGender();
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
  if(e.key==='Escape'){e.preventDefault();const x=s.querySelector('.sheet-top button:not(.tourq)')||[...s.querySelectorAll('button')].find(b=>b.textContent.trim()==='إغلاق');if(x)x.click();else s.hidden=true;return}
  if(e.key==='Tab'){const f=[...s.querySelectorAll(FOC)].filter(el=>el.offsetParent!==null);if(!f.length)return;
    const first=f[0],last=f[f.length-1],a=document.activeElement;
    if(!s.contains(a)){e.preventDefault();first.focus();return}
    if(e.shiftKey&&a===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&a===last){e.preventDefault();first.focus()}}
});
})();

/* developer tools (voice studio, dictionary source) only with ?dev in the address; ?dev=0 turns it off */
(()=>{const q=new URLSearchParams(location.search);if(q.has('dev')){if(q.get('dev')==='0')localStorage.removeItem('dt_dev_v1');else localStorage.setItem('dt_dev_v1','1')}
  document.body.classList.toggle('dev',localStorage.getItem('dt_dev_v1')==='1')})();
