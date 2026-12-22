/* social.js — for learners who want it: a profile made of parts, following with requests, blocking, reporting (docs/accounts.md).
   Every part (level, streak, …) is a document of its own, and «only me» means that there is no document: what is private is never sent.
   The numbers come from the learning engine and are copied only while their part is shown. Who may read what is decided by
   docs/firestore.rules; the screens here only show the answers. A refusal looks the same for hidden, paused, blocked and missing. */
(()=>{
'use strict';
const D=window.DT,{h,S,store,toast}=D,A=D.acct,Y=D.sync,U=D.acctUI;
const {view,close,form,field,btn,acts,why,hint,msg}=U;
const APP=LANG.app.store,CACHE='acct_social'; // shared by all apps under this address, like the account
const APPS={dt:'الألمانية',en:'الإنجليزية',ar:'العربية',he:'العبرية'};
const PARTS={bio:'نبذة عني',level:'المستوى',streak:'الأيام المتتالية',time:'وقت التعلّم',words:'الكلمات المحفوظة',units:'الوحدات المكتملة'};
const VIS={me:'أنا فقط',followers:'متابعوني',everyone:'كل المسجّلين'};
const uid=()=>(A.user()||{}).uid;
const pair=(a,b)=>a+'_'+b,path=(u,p)=>`profiles/${u}/sections/${p}`;

/* ---------- the parts of the own profile ---------- */
const cache=()=>{try{const c=JSON.parse(localStorage.getItem(CACHE)||'null');return c&&c.uid===uid()?c:null}catch{return null}};
const keep=c=>{try{c?localStorage.setItem(CACHE,JSON.stringify(c)):localStorage.removeItem(CACHE)}catch{}};
A.on(()=>{if(!A.user())keep(null)});
const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return D.today(d)};
/* only when the progress on this device is the account's own */
const joined=()=>{const s=Y.state();return!!s.on&&s.owner===uid()&&!s.left};
function value(part){
  if(part==='level'){const l=(S.profile||{}).level;return/^[ABC][12]$/.test(l||'')?l:null}
  if(part==='streak'){const n=D.streak();return n?{n,day:D.today()}:null} // day: it held then; a reader leaves out an old one
  if(part==='time')return Math.round(Object.values(S.days).reduce((s,d)=>s+(d.mins||0),0));
  if(part==='words')return S.words.size;
  if(part==='units')return store.get('dt_units_done_v1',0)|0;
}
async function sections(){const o={};for(const d of await A.list(`profiles/${uid()}/sections`))o[d.id]=d.data;
  const old=cache();keep({uid:uid(),vis:Object.fromEntries(Object.entries(o).map(([k,d])=>[k,d.vis])),sent:(old||{}).sent||{}});return o}
async function setPart(part,vis,text){
  const p=path(uid(),part);
  if(vis==='me')await A.commit([A.del(p)]);
  else if(part==='bio')await A.commit([A.set(p,{vis,text:String(text||'').trim().slice(0,160)})]);
  else{const v=joined()?value(part):null;await A.commit([A.set(p,{vis,...(v==null?{}:{[APP]:v})},{only:true})])}
  return sections();
}
/* after a sync: the shown numbers follow the progress. A part that was hidden on another device must not come back: it has to exist */
async function publish(){
  const c=cache();if(!c||!joined())return;
  for(const part of Object.keys(c.vis)){if(part==='bio'||!PARTS[part])continue;const v=value(part),k=APP+'.'+part,j=JSON.stringify(v);if(v==null||c.sent[k]===j)continue;
    try{await A.commit([A.set(path(c.uid,part),{[APP]:v},{only:true,when:{exists:true}})]);const n=cache();if(!n)return;n.sent[k]=j;keep(n)}
    catch(e){if(e.code==='conflict'){await sections();return}throw e}}
}
let lastAt=0;Y.on(()=>{const s=Y.state();if(!s.busy&&s.at&&s.at!==lastAt){lastAt=s.at;publish().catch(()=>{})}});

/* ---------- other people ---------- */
const quiet=p=>p.catch(e=>{if(e.code==='denied')return null;throw e}); // refused = as if it did not exist
async function find(name){name=String(name).trim().toLowerCase().replace(/^@/,'');if(!A.NAME_RE.test(name))return null;const d=await quiet(A.get('usernames/'+name));return d?person(d.data.uid):null}
async function person(id){const d=await quiet(A.get('profiles/'+id));return d&&{uid:id,username:String(d.data.username),name:String(d.data.name||''),open:!!d.data.open}}
async function relation(id){const me=uid(),[f,b,r,q]=await Promise.all([['follows',me,id],['follows',id,me],['requests',me,id],['requests',id,me]].map(([c,x,y])=>quiet(A.get(c+'/'+pair(x,y)))));return{follows:!!f,followed:!!b,asked:!!r,asks:!!q}}
const parts=async(id,follower)=>{const o={};for(const d of await quiet(A.query('sections',[['vis','IN',follower?['everyone','followers']:['everyone']]],{parent:'profiles/'+id}))||[])o[d.id]=d.data;return o};
/* follows, requests and reports are counted in the same commit (the rules allow 40 a day) */
const LIMIT=864e5;
async function counted(id,writes){
  const p=`accounts/${uid()}/limits/social`,l=await A.get(p),old=l&&l.data,fresh=!old||Date.now()-old.start>LIMIT+6e4;
  if(old&&!fresh&&old.n>=40)throw A.fail('daily');
  await A.commit([...writes,A.set(p,{start:fresh?A.NOW:old.start,n:fresh?1:old.n+1,last:id,at:A.NOW},{when:l?{updateTime:l.updateTime}:{exists:false}})]);
}
const month=()=>{const d=new Date();return d.getUTCFullYear()*100+d.getUTCMonth()+1};
const link=(from,to)=>({from,to,m:month(),created:A.NOW});
const follow=(p,again)=>{const id=pair(uid(),p.uid),c=p.open?'follows':'requests';return counted(id,[A.set(c+'/'+id,link(uid(),p.uid),{when:{exists:false}})]).catch(async e=>{ // changed to «with approval» meanwhile
  if(e.code==='denied'&&!again){const n=await person(p.uid);if(n&&n.open!==p.open)return follow(n,true)}throw e})};
const drop=(c,from,to)=>A.commit([A.del(c+'/'+pair(from,to))]);
const accept=id=>A.commit([A.set('follows/'+pair(id,uid()),{...link(id,uid()),ok:true}),A.del('requests/'+pair(id,uid()))]);
const blockId=id=>{const me=uid();return A.commit([A.set('blocks/'+pair(me,id),link(me,id)),...['follows','requests'].flatMap(c=>[A.del(c+'/'+pair(me,id)),A.del(c+'/'+pair(id,me))])])};
const unblock=id=>drop('blocks',uid(),id);
const rid=()=>[...crypto.getRandomValues(new Uint8Array(10))].map(x=>x.toString(16).padStart(2,'0')).join('');
const report=(p,reason,text)=>{const id=rid();return counted(id,[A.set('user_reports/'+id,{from:uid(),about:p.uid,username:p.username,reason,text:String(text||'').trim().slice(0,500),created:A.NOW})])};
const LISTS={requests:['requests','to','from'],followers:['follows','to','from'],following:['follows','from','to'],sent:['requests','from','to'],blocks:['blocks','from','to']};
const people=async k=>{const[c,f,o]=LISTS[k];return(await A.query(c,[[f,'EQUAL',uid()]],{max:500})).sort((a,b)=>b.data.created-a.data.created).map(d=>d.data[o])};
async function exported(){const o={parts:await sections()};for(const k in LISTS)o[k]=(await A.query(LISTS[k][0],[[LISTS[k][1],'EQUAL',uid()]],{max:5000})).map(d=>d.data);const H=D.achievements;o.achievements=await H.own();o.links=await H.links();o.notifications=await D.notify.state();return o}

/* ---------- screens ---------- */
const mini=(text,run,cls='')=>h('button',{class:'mini '+cls,type:'button',text,onclick:async e=>{const b=e.currentTarget;b.disabled=true;try{await run()}catch(x){if(!x.code)console.error(x);toast(msg(x))}finally{b.disabled=false}}});
const at=p=>h('bdi',{dir:'ltr',class:'sohandle',text:'@'+p.username});
const who=p=>h('div',{class:'sowho'},h('bdi',{class:'soname',text:p.name||p.username}),at(p));
const amount=(part,v)=>{
  if(part==='level')return/^[ABC][12]$/.test(v)?v:'';
  if(part==='streak')return v&&v.n>0&&String(v.day)>=day(-1)?D.n(v.n|0,'yawm'):''; // broken since: not shown
  v=Math.max(0,Math.round(+v||0));return part==='time'?(v>=60?D.n(Math.round(v/60),'saa'):D.n(v,'daqiqa')):D.n(v,part==='words'?'kalima':'wahda')};
function shownParts(o){
  const out=[];if(o.bio&&o.bio.text)out.push(h('p',{class:'sobio',dir:'auto',text:String(o.bio.text)}));
  for(const app in APPS){const rows=Object.keys(PARTS).filter(p=>p!=='bio'&&o[p]&&o[p][app]!=null).map(p=>[PARTS[p],amount(p,o[p][app])]).filter(r=>r[1]);
    if(rows.length)out.push(h('div',{class:'acbox'},h('b',{text:APPS[app]}),h('dl',{class:'sodl'},rows.flatMap(([a,b])=>[h('dt',{text:a}),h('dd',{text:b})]))))}
  return out.length?out:[why('لا شيء ظاهر هنا.')];
}
const achieved=l=>l.length?[h('h4',{text:'إنجازات'}),...l.slice(0,12).map(D.achievements.line)]:[];
const wait=t=>view(t,h('div',{class:'typing',text:'لحظة من فضلكِ…'}));

async function open(p){ // one person
  if(p.uid===uid())return preview();
  wait('الملف التعليمي');
  try{
    const now=await person(p.uid);if(!now)return gone();
    const r=await relation(p.uid),[o,ach]=await Promise.all([parts(p.uid,r.follows),D.achievements.shownBy(p.uid,r.follows)]),again=()=>{open(p);refresh()},me=uid();
    const main=r.follows?btn('إلغاء المتابعة',()=>run(()=>drop('follows',me,p.uid)),'btn ghost'):r.asked?btn('إلغاء الطلب',()=>run(()=>drop('requests',me,p.uid)),'btn ghost'):btn(now.open?'متابعة':'طلب متابعة',()=>run(()=>follow(now)));
    const run=async f=>{main.disabled=true;try{await f();again()}catch(e){toast(msg(e));main.disabled=false}};
    view('الملف التعليمي',who(now),r.asked?hint('أُرسل طلبكِ. ينتظر الموافقة.'):r.followed?hint('يتابعكِ'):null,
      r.asks?h('div',{class:'acwarn'},why('يطلب متابعتكِ.'),acts(mini('قبول',async()=>{await accept(p.uid);again()}),mini('رفض',async()=>{await drop('requests',p.uid,me);again()}))):null,
      ...(ach.length&&!Object.keys(o).length?[]:shownParts(o)),...achieved(ach),acts(main),
      h('div',{class:'acts acmenu'},r.followed?mini('إزالة من متابعيّ',async()=>{await drop('follows',p.uid,me);again()}):null,mini('حجب',()=>askBlock(now)),mini('إبلاغ',()=>askReport(now))));
  }catch(e){view('الملف التعليمي',why(msg(e)),acts(btn('حاولي مرة أخرى',()=>open(p))))}
}
const gone=()=>view('الملف التعليمي',why('لا يوجد ملف ظاهر بهذا الاسم.'),hint('قد يكون الاسم مكتوباً بشكل مختلف، أو أن صاحبه لا يريد الظهور.'));
function askBlock(p){
  view('حجب هذا الحساب؟',who(p),h('ul',{},...['لن يرى ملفكِ ولن يستطيع متابعتكِ.','تنتهي المتابعة والطلبات بينكما في الاتجاهين.','لن نخبره بذلك.','تستطيعين إلغاء الحجب في أي وقت.'].map(t=>h('li',{text:t}))),
    form([],'حجب',async()=>{await block(p.uid);close();toast('تمّ الحجب');refresh()},'btn acdanger'),acts(btn('رجوع',()=>open(p),'btn ghost')));
}
const REASONS={name:'اسم أو نبذة مسيئة',harass:'مضايقة',spam:'إزعاج أو إعلانات',child:'خطر على قاصر',other:'سبب آخر'};
function askReport(p){
  const s=h('select',{required:true},h('option',{value:'',text:'اختاري السبب'}),Object.entries(REASONS).map(([k,t])=>h('option',{value:k,text:t}))),t=h('textarea',{maxlength:'500',rows:'3',dir:'auto'});
  view('إبلاغ عن حساب',who(p),why('يصل البلاغ إلى المشرف فقط. لا يعرف صاحب الحساب من أبلغ عنه.'),
    form([h('label',{class:'fld'},h('span',{text:'السبب'}),s),h('label',{class:'fld'},h('span',{text:'تفاصيل (اختياري)'}),t)],'أرسلي البلاغ',async()=>{await report(p,s.value,t.value);
      view('وصل بلاغكِ',why('شكراً. سنراجعه. هل تريدين حجب هذا الحساب أيضاً؟'),acts(btn('حجب',()=>askBlock(p)),btn('إغلاق',close,'btn ghost')))}),acts(btn('رجوع',()=>open(p),'btn ghost')));
}

/* own profile */
async function preview(){
  wait('كيف يراني الآخرون');
  try{const me=await A.profile(),o=await sections(),posts=await D.achievements.own(),only=v=>Object.fromEntries(Object.entries(o).filter(([,d])=>v.includes(d.vis))),p={username:me.username,name:me.name||''};
    view('كيف يراني الآخرون',who(p),h('h4',{text:'متابعوني'}),...shownParts(only(['followers','everyone'])),...achieved(posts),h('h4',{text:'كل المسجّلين'}),...(me.find?[...shownParts(only(['everyone'])),...achieved(posts.filter(p=>p.vis==='everyone'))]:[why('لا شيء: ملفكِ غير ظاهر لمن لا يتابعكِ.')]),
      hint('الزوار بلا حساب لا يرون شيئاً أبداً.'),acts(btn('تعديل ما يظهر',edit)));
  }catch(e){view('كيف يراني الآخرون',why(msg(e)))}
}
function setup(){
  const u=field('اسم المستخدم',{type:'text',autocomplete:'username',minlength:'3',maxlength:'20','data-first':true}),n=field('الاسم الظاهر (اختياري)',{type:'text',dir:'auto',autocapitalize:'words',maxlength:'40',required:false}),f=h('input',{type:'checkbox'});
  view('ملف تعليمي',why('هذا الجزء اختياري. كل أرقامكِ مخفية حتى تختاري إظهارها واحدة واحدة.'),
    form([u,n,h('label',{class:'acts acok'},f,h('span',{text:'يستطيع المسجّلون العثور عليّ باسم المستخدم الكامل. يرون الاسمين فقط.'}))],'أنشئي الملف',async()=>{await A.setProfile(u.input.value.trim().toLowerCase(),n.input.value,{find:f.checked});U.card();refresh();edit()}));
}
async function edit(){
  wait('ملفي والخصوصية');
  try{
    const me=await A.profile();let o=await sections();
    const out=h('p',{class:'hint keymsg',role:'status'}),tell=(t,ok)=>{out.textContent=t;out.className='hint keymsg '+(ok?'ok':'no');D.applyGender&&D.applyGender()};
    let q=Promise.resolve();const save=(f,undo)=>{tell('أحفظ…',true);q=q.then(f).then(()=>{tell('حُفظ ✓',true);refresh()},e=>{undo();tell(msg(e),false)})};
    const check=(key,text,note)=>{const i=h('input',{type:'checkbox',onchange:()=>save(async()=>{await A.setProfile(me.username,me.name,{[key]:i.checked});me[key]=i.checked},()=>{i.checked=!!me[key]})});i.checked=!!me[key];return h('div',{},h('label',{class:'acts acok'},i,h('span',{text})),hint(note))};
    const bio=h('textarea',{maxlength:'160',rows:'2',dir:'auto','aria-label':PARTS.bio,onchange:()=>{const d=o.bio;if(d)save(async()=>{o=await setPart('bio',d.vis,bio.value)},()=>{})}});bio.value=o.bio?o.bio.text||'':'';
    const row=part=>{const now=()=>o[part]?o[part].vis:'me',s=h('select',{'aria-label':PARTS[part],'data-part':part,onchange:()=>save(async()=>{o=await setPart(part,s.value,bio.value)},()=>{s.value=now()})},Object.entries(VIS).map(([k,t])=>h('option',{value:k,text:t})));s.value=now();
      const v=part==='bio'?null:value(part);return h('div',{class:'sorow'},h('div',{},h('b',{text:PARTS[part]}),part==='bio'?null:h('p',{class:'hint',text:v==null?'لا يوجد بعد':amount(part,v)})),s)};
    view('ملفي والخصوصية',h('div',{class:'acrow'},who({username:me.username,name:me.name||''}),h('button',{class:'mini',type:'button',text:'تغيير',onclick:()=>U.username(me)})),
      out,h('h4',{text:'من يرى ماذا؟'}),row('bio'),bio,...Object.keys(PARTS).filter(p=>p!=='bio').map(row),hint('الاختيار يشمل كل تطبيقات اللغات في حسابكِ. ما هو «أنا فقط» لا يُرسل أصلاً.'),
      joined()?null:h('div',{class:'acwarn'},why('التقدّم على هذا الجهاز غير محفوظ في حسابكِ، لذلك لا تُنسخ أرقامه إلى الملف.')),
      h('h4',{text:'من يصل إليّ؟'}),check('find','يستطيع المسجّلون العثور عليّ باسم المستخدم الكامل','إن أُغلق، فلا يفتح ملفكِ إلا متابعوكِ ومن تطلبين متابعتهم.'),
      check('open','يتابعني أي مسجّل دون موافقتي','إن فُعّل، فخيار «متابعوني» يعني أي شخص يضغط «متابعة».'),
      h('div',{class:'acts acmenu'},mini('كيف يراني الآخرون',preview),mini('أخفي ملفي مؤقتاً',askPause)));
  }catch(e){view('ملفي والخصوصية',why(msg(e)),acts(btn('حاولي مرة أخرى',edit)))}
}
function askPause(){view('إخفاء الملف مؤقتاً',why('يختفي ملفكِ عن الجميع، حتى متابعيكِ، ولا تصلكِ طلبات. لا يُحذف شيء، ويستمر تعلّمكِ وحفظ تقدّمكِ كالمعتاد.'),hint('الروابط الخارجية لإنجازاتكِ تبقى مفتوحة حتى توقفيها.'),form([],'أخفي ملفي',async()=>{await A.setStatus('paused');close();refresh()}),acts(btn('رجوع',edit,'btn ghost')))}
async function share(p){const t=location.origin+location.pathname+'?u='+p.username;try{if(navigator.share){await navigator.share({url:t});return}}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(t);toast('نُسخ الرابط')}catch{toast(t)}}

/* the lists: names are loaded 20 at a time, and only when a list is opened */
const TITLES={following:'أتابعهم',followers:'متابعوني',sent:'طلباتي المرسلة',blocks:'المحجوبون'},EMPTY='لا أحد هنا.';
function rows(kind,ids,box){
  const ul=h('ul',{class:'aclist'});let n=0;const me=uid();
  const more=h('button',{class:'mini',type:'button',text:'المزيد',onclick:()=>load()});
  const act=(id,li)=>{const done=f=>async()=>{await f();li.remove();if(kind==='requests')refresh()};
    return kind==='requests'?[mini('قبول',done(()=>accept(id))),mini('رفض',done(()=>drop('requests',id,me)))]:kind==='followers'?[mini('إزالة',done(()=>drop('follows',id,me)))]:kind==='following'?[mini('إلغاء المتابعة',done(()=>drop('follows',me,id)))]:kind==='sent'?[mini('إلغاء الطلب',done(()=>drop('requests',me,id)))]:[mini('إلغاء الحجب',done(()=>unblock(id)))]};
  async function load(){more.disabled=true;const some=ids.slice(n,n+20);n+=some.length;
    const ps=await Promise.all(some.map(id=>kind==='blocks'?blockedName(id):person(id).catch(()=>null)));
    some.forEach((id,i)=>{const p=ps[i],li=h('li',{});li.append(p&&!p.locked?h('button',{class:'soopen',type:'button',onclick:()=>open(p)},who(p)):p?who(p):h('span',{class:'why',text:'حساب غير متاح الآن'}),h('span',{class:'acts'},...act(id,li)));ul.append(li)});
    more.disabled=false;more.hidden=n>=ids.length;D.applyGender&&D.applyGender()}
  box.replaceChildren(ids.length?ul:why(EMPTY),more);more.hidden=true;return ids.length?load():null;
}
/* the rules close a blocked profile for the one who blocked, too: the name is remembered on this device only */
const NAMES='acct_blocked';
const names=()=>{try{const n=JSON.parse(localStorage.getItem(NAMES)||'{}');return n&&n.me===uid()?n:{me:uid()}}catch{return{me:uid()}}};
const block=async id=>{const p=await person(id);await blockId(id);if(p){const n=names();n[id]=[p.username,p.name];try{localStorage.setItem(NAMES,JSON.stringify(n))}catch{}}};
const blockedName=id=>{const n=names()[id];return n?{uid:id,username:n[0],name:n[1],locked:true}:null};
A.on(()=>{if(!A.user())try{localStorage.removeItem(NAMES)}catch{}});
const list=kind=>{const box=h('div',{});return h('details',{class:'solist','data-list':kind,ontoggle:async e=>{if(!e.currentTarget.open)return;box.replaceChildren(h('div',{class:'typing',text:'أحمّل القائمة…'}));try{await rows(kind,await people(kind),box)}catch(x){box.replaceChildren(why(msg(x)))}}},h('summary',{text:TITLES[kind]}),box)};

let slot=null,run=0;
const card=(...k)=>slot.replaceChildren(h('div',{class:'card'},...k));
async function refresh(){
  if(!slot||!slot.isConnected)return;const u=A.user(),mine=++run,T=t=>h('h3',{text:t,style:'margin:0 0 6px'});
  if(!u)card(T('التعلّم مع الآخرين'),why('اختياري تماماً. بحساب مجاني تتابعين من تعرفين، ويرى كلٌّ منكما ما اختار الآخر إظهاره فقط.'),acts(btn('إنشاء حساب',U.register),btn('لديّ حساب',U.signin,'btn ghost')));
  else if(u.expired)card(T('التعلّم مع الآخرين'),why('انتهت جلستكِ. سجّلي الدخول مرة أخرى.'),acts(btn('سجّلي الدخول',U.signin)));
  else if(!u.verified)card(T('التعلّم مع الآخرين'),why('أكّدي بريدكِ أولاً. تجدين ذلك في بطاقة «الحساب» في الإعدادات.'),acts(btn('افتحي الإعدادات',()=>D.show('settings'))));
  else{
    if(!slot.firstChild)card(h('div',{class:'typing',text:'لحظة من فضلكِ…'}));
    try{
      const[me,acc]=await Promise.all([A.profile(),A.get('accounts/'+u.uid)]),status=acc?acc.data.status:'active';if(mine!==run)return;
      if(status==='suspended')card(T('ملفكِ موقوف'),why('أوقف المشرف ملفكِ بعد بلاغ. تعلّمكِ وتقدّمكِ لا يتأثران.'));
      else if(!me)card(T('التعلّم مع الآخرين'),why('اختياري تماماً. اختاري اسماً، ثم قرّري ما يظهر منكِ ولمن.'),acts(btn('أنشئي الملف',setup)));
      else if(status==='paused')card(T('ملفكِ مخفي مؤقتاً'),why('لا يراه أحد الآن، ولا تصلكِ طلبات.'),acts(btn('أظهريه من جديد',async()=>{try{await A.setStatus('active')}catch(e){toast(msg(e))}refresh()})));
      else{
        if(!cache())await sections();const ask=await people('requests');if(mine!==run)return;const box=h('div',{});
        const s=field('اسم المستخدم الكامل',{type:'text',maxlength:'21',autocomplete:'off',enterkeyhint:'search'});
        slot.replaceChildren(h('div',{class:'card'},who({username:me.username,name:me.name||''}),acts(btn('ملفي والخصوصية',edit),btn('كيف يراني الآخرون',preview,'btn ghost'),me.find?btn('إرسال رابط ملفي',()=>share(me),'btn ghost'):null,D.notify.bell())),
          ...(ask.length?[h('div',{class:'card',id:'soAsk'},T('طلبات متابعة'),box)]:[]),
          ...D.achievements.cards(),
          h('div',{class:'card'},T('البحث عن شخص'),form([s],'بحث',async()=>{const p=await find(s.input.value);p?open(p):gone()}),...Object.keys(TITLES).map(list)));
        D.notify.collect().catch(()=>{});if(ask.length)await rows('requests',ask,box);
      }
    }catch(e){if(mine===run)card(T('التعلّم مع الآخرين'),why(msg(e)),acts(btn('حاولي مرة أخرى',refresh)))}
  }
  D.applyGender&&D.applyGender();
}
D.friendsTop=a=>{if(!U.shown())return;slot=h('div',{id:'social'});a.append(slot);refresh()};
let last=uid();A.on(()=>{if(uid()!==last){last=uid();if(slot)slot.replaceChildren()}refresh()});
/* a link to a profile: ?u=name */
{const q=new URLSearchParams(location.search),n=q.get('u');if(n){q.delete('u');const r=q.toString();history.replaceState(history.state,'',location.pathname+(r?'?'+r:'')+location.hash);
  if(U.shown()&&A.NAME_RE.test(n)){const u=A.user();if(u&&u.verified&&!u.expired){wait('الملف التعليمي');find(n).then(p=>p?open(p):gone()).catch(e=>view('الملف التعليمي',why(msg(e))))}
    else view('الملف التعليمي',why('لرؤية هذا الملف يلزم حساب ببريد مؤكّد. كل الدروس تعمل بلا حساب.'),u?null:acts(btn('إنشاء حساب',U.register),btn('لديّ حساب',U.signin,'btn ghost')))}}}

D.social={ui:{who,mini,APPS,VIS,quiet,counted},known:()=>!!cache(),refresh,sections,setPart,publish,find,person,relation,parts,follow,drop,accept,block,unblock,report,people,exported,open,edit,preview,setup};
})();
