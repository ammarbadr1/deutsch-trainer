/* stats.js — the owner's page of the usage numbers (docs/analytics.md). It reads only daily totals, never the events of a person.
   Few data are shown as few data: counts always, a percentage only from MIN on. */
(()=>{
'use strict';
const $=s=>document.querySelector(s),EMU=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&localStorage.getItem('trk_emu')==='1';
const C=EMU?{apiKey:'demo',projectId:'demo-analytics'}:{apiKey:'AIzaSyBf0FoyDNAGdpP364CMOEnV2zsGo4SfDRM',projectId:'app-usage-6fea9'};
const AUTH=(EMU?'http://127.0.0.1:9099/':'https://')+'identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+C.apiKey;
const TOKEN=(EMU?'http://127.0.0.1:9099/':'https://')+'securetoken.googleapis.com/v1/token?key='+C.apiKey;
const ROOT=`projects/${C.projectId}/databases/(default)/documents`,DB=(EMU?'http://127.0.0.1:8080':'https://firestore.googleapis.com')+'/v1/'+ROOT;
const MIN={people:20,tries:30}; // the limits of the plan: below them a percentage says more about chance than about the app
const h=(t,a={},...kids)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(a)){if(v==null||v===false)continue;if(k==='text')e.textContent=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else e.setAttribute(k,v===true?'':v)}e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e};
const S=(t,a={},...kids)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const[k,v]of Object.entries(a))if(k==='text')e.textContent=v;else e.setAttribute(k,v);e.append(...kids);return e};

/* ---------- names ---------- */
const APPS={dt:'الألمانية',en:'الإنجليزية',ar:'العربية',he:'العبرية'};
const VIEWS={today:'اليوم',learnhub:'أتعلّم',path:'مساري',grammar:'القواعد',learn:'من أي محتوى',stories:'القصص',chat:'محادثة مكتوبة',live:'مكالمة',exam:'الامتحان',pron:'النطق',genus:'جنس الكلمة',verbs:'الأفعال',skills:'المهارات',bridge:'تعابير',review:'أراجع',book:'دفتري',graph:'خريطة الكلمات',progress:'تقدّمي',settings:'الإعدادات'};
const CARDS={goals:'الأهداف',text:'النص',questions:'أسئلة الفهم',chunks:'التعابير',grammar:'القواعد',exercises:'التمارين',write:'الكتابة',talk:'التحدّث',test:'الاختبار'};
const JOURNEYS={
  start:{t:'البداية',p:'من يفتح التطبيق أول مرة. تُسجَّل لمن فتح رابط المختبِرين فقط، لأن غيره يُسأل عن الموافقة بعد أول درس.',s:['شاشة الاسم','شاشة المستوى','أنهى الإعداد','بدأ أول درس','أكمل الدرس']},
  lesson:{t:'الدرس',p:'كل محاولة درس، وما وصلت إليه خلال 24 ساعة. العودة إلى الدرس نفسه في هذه المدة تُحسب من المحاولة نفسها.',s:['فتح الدرس','أجاب عن أول سؤال','أنهى التمارين','أكمل الدرس','بدأ الخطوة التالية']},
  key:{t:'مفتاح Gemini',p:'من وصل إلى ميزة تحتاج المفتاح وهو بلا مفتاح.',s:['ظهر له أن المفتاح مطلوب','فتح نافذة المفتاح','حفظ مفتاحاً','حصل على ردّ من Gemini']}
};
const SIGNALS={op:'عملية فشلت',js:'خطأ برمجي',rage:'نقر متكرر سريع',dead:'نقر بلا أثر',onb:'خطأ في شاشة البداية',key:'مفتاح مرفوض'};
const name=(m,k)=>Object.hasOwn(m,k)?m[k]:k;

/* ---------- numbers ---------- */
const nf=new Intl.NumberFormat('en'),num=n=>nf.format(n),df=d=>{const[,m,x]=d.split('-');return`${+x}/${+m}`};
const addDays=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
const sum=(xs,f)=>xs.reduce((a,x)=>a+f(x),0);
const EDGES=[1,2,3,5,8,12,20,30,45,60,90,120,180,300,480,720,1200,1800,3600]; // the same as in tools/analytics/totals.mjs
const addH=(a,b)=>{for(const[k,v]of Object.entries(b||{}))a[k]=(a[k]||0)+v;return a},cnt=hh=>sum(Object.values(hh),x=>x);
/* the median from classes, seconds: an estimate within the class, so it is written with ≈ */
function median(hh){const n=cnt(hh);if(!n)return null;let c=0;for(let i=0;i<=EDGES.length;i++){const k=hh[i]||0;if(c+k>=n/2&&k){const lo=i?EDGES[i-1]:0;if(i===EDGES.length)return Infinity;return lo+(EDGES[i]-lo)*(n/2-c)/k}c+=k}return null}
const time=s=>s==null?'–':s===Infinity?'أكثر من ساعة':s<60?`≈ ${Math.max(1,Math.round(s))} ث`:`≈ ${Math.round(s/60)} د`;
const enough=(n,people)=>n>=MIN.tries&&people>=MIN.people;
const pct=(a,b)=>Math.round(a/b*100)+'%';
const share=(a,b,people)=>!b?'–':enough(b,people)?pct(a,b):`${num(a)} من ${num(b)}`;
/* difference of two shares with its 95 % margin (normal approximation) */
const diff=(a,n,b,m)=>{const p=a/n,q=b/m;return{d:q-p,e:1.96*Math.sqrt(p*(1-p)/n+q*(1-q)/m)}};

/* ---------- sign-in: only for this tab ---------- */
let ses=null;try{ses=JSON.parse(sessionStorage.getItem('stats_ses'))}catch{}
const keep=x=>{ses=x;if(x)sessionStorage.setItem('stats_ses',JSON.stringify(x));else sessionStorage.removeItem('stats_ses')};
async function signIn(email,password){
  const r=await fetch(AUTH,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})}),j=await r.json();
  if(!r.ok)throw{code:/INVALID|NOT_FOUND|MISSING/.test(j.error&&j.error.message)?'wrong':/TOO_MANY/.test(j.error&&j.error.message)?'many':'other'};
  keep({id:j.idToken,re:j.refreshToken,end:Date.now()+(+j.expiresIn-60)*1000});
}
async function bearer(){if(Date.now()<ses.end)return ses.id;
  const r=await fetch(TOKEN,{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:ses.re})});if(!r.ok)throw{code:'out'};const j=await r.json();keep({id:j.id_token,re:j.refresh_token,end:Date.now()+(+j.expires_in-60)*1000});return ses.id}
async function api(path,body){const r=await fetch(DB+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+await bearer(),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)});
  if(r.status===404&&!body)return null;if(r.status===401)throw{code:'out'};if(r.status===403)throw{code:'denied'};if(!r.ok)throw{code:'other'};return r.json()}
const doc=async id=>{const d=await api('/totals/'+id);return d&&{d:JSON.parse(d.fields.d.stringValue),last:d.fields.last&&d.fields.last.stringValue}};
async function rows(env,cut,from,to){
  const ref=d=>({referenceValue:`${ROOT}/totals/${env}_${cut}_${d}`}),f=(op,d)=>({fieldFilter:{field:{fieldPath:'__name__'},op,value:ref(d)}});
  const a=await api(':runQuery',{structuredQuery:{from:[{collectionId:'totals'}],where:{compositeFilter:{op:'AND',filters:[f('GREATER_THAN_OR_EQUAL',from),f('LESS_THAN_OR_EQUAL',to)]}},orderBy:[{field:{fieldPath:'__name__'}}],limit:400}});
  return a.filter(x=>x.document).map(x=>{const v=x.document.fields;return{day:v.day.stringValue,users:+v.users.integerValue,...JSON.parse(v.d.stringValue)}});
}

/* ---------- a period as one: counts and time classes are added up ---------- */
function merge(rs){
  const m={sessions:0,use:{},f:{},ft:{},les:{},scr:{},sig:{},maxUsers:0},at=(o,k,f)=>Object.hasOwn(o,k)?o[k]:(o[k]=f());
  for(const j in JOURNEYS){m.f[j]=JOURNEYS[j].s.map(()=>0);m.ft[j]=JOURNEYS[j].s.map(()=>({}))}
  for(const r of rs){m.sessions+=r.sessions;m.maxUsers=Math.max(m.maxUsers,r.users);addH(m.use,r.use);
    for(const j in JOURNEYS){r.f[j].forEach((n,i)=>m.f[j][i]+=n);r.ft[j].forEach((x,i)=>addH(m.ft[j][i],x))}
    for(const[k,x]of Object.entries(r.les)){const l=at(m.les,k,()=>({s:0,d:0,sc:0,ms:{},stop:{}}));l.s+=x.s;l.d+=x.d;l.sc+=x.sc;addH(l.ms,x.ms);addH(l.stop,x.stop)}
    for(const[k,x]of Object.entries(r.scr)){const l=at(m.scr,k,()=>({v:0,x:0,ms:{}}));l.v+=x.v;l.x+=x.x;addH(l.ms,x.ms)}
    for(const[k,x]of Object.entries(r.sig)){const l=at(m.sig,k,()=>[0,0]);l[0]+=x[0];l[1]+=x[1]}}
  return m;
}

/* ---------- pieces ---------- */
const table=(head,body,wide=[])=>h('div',{class:'t'},h('table',{},h('thead',{},h('tr',{},head.map(x=>h('th',{scope:'col',text:x})))),h('tbody',{},body.map(r=>h('tr',{},r.map((c,i)=>h('td',{class:wide.includes(i)?'w':null},c instanceof Node?c:String(c))))))));
const tile=(t,v,sub,few)=>h('div',{},h('span',{text:t}),h('b',{class:few?'no':null,text:v}),sub?h('small',{text:sub}):null);
const tip=$('#tip'),showTip=(e,t)=>{tip.textContent=t;tip.hidden=false;const w=tip.offsetWidth;tip.style.left=Math.min(innerWidth-w-8,Math.max(8,e.clientX-w/2))+'px';tip.style.top=(e.clientY-44)+'px'},hideTip=()=>{tip.hidden=true};
/* one line over the days; time runs from right to left as the page reads */
function line(days,vals,label){
  const W=Math.max(320,Math.min(1000,$('#main').clientWidth-32)),H=220,L=44,B=26,T=10,max=Math.max(4,...vals),step=[1,2,5,10,20,25,50,100,200,250,500,1000,2000,5000,10000].find(s=>max/s<=4)||20000,top=Math.ceil(max/step)*step;
  const x=i=>W-L-(days.length<2?0:i*(W-L-16)/(days.length-1)),y=v=>T+(H-T-B)*(1-v/top),svg=S('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':label,direction:'ltr'});
  for(let v=0;v<=top;v+=step)svg.append(S('line',{x1:8,x2:W-L,y1:y(v),y2:y(v),stroke:'var(--line)','stroke-width':1}),S('text',{x:W-L+8,y:y(v)+4,'text-anchor':'start',text:num(v)}));
  const every=Math.ceil(days.length/(W<500?4:7));days.forEach((d,i)=>{if(i%every===0)svg.append(S('text',{x:x(i),y:H-6,'text-anchor':'middle',text:df(d)}))});
  svg.append(S('path',{d:vals.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)).join(''),fill:'none',stroke:'var(--s1)','stroke-width':2,'stroke-linejoin':'round','stroke-linecap':'round'}));
  const cur=S('line',{y1:T,y2:H-B,stroke:'var(--mut)','stroke-width':1,visibility:'hidden'}),dot=S('circle',{r:5,fill:'var(--s1)',stroke:'var(--bg)','stroke-width':2,cx:x(vals.length-1),cy:y(vals[vals.length-1])});svg.append(cur,dot);
  svg.addEventListener('pointermove',e=>{const b=svg.getBoundingClientRect(),px=(e.clientX-b.left)*W/b.width,i=Math.max(0,Math.min(days.length-1,Math.round((W-L-px)/((W-L-16)/Math.max(1,days.length-1)))));cur.setAttribute('x1',x(i));cur.setAttribute('x2',x(i));cur.setAttribute('visibility','visible');dot.setAttribute('cx',x(i));dot.setAttribute('cy',y(vals[i]));showTip(e,`${df(days[i])}: ${num(vals[i])}`)});
  svg.addEventListener('pointerleave',()=>{hideTip();cur.setAttribute('visibility','hidden')});return svg;
}
function funnel(j,m,people){
  const J=JOURNEYS[j],f=m.f[j],n=f[0];
  return[h('h3',{text:J.t}),h('p',{class:'mut',text:J.p}),!n?h('p',{text:'لا توجد محاولات في هذه الفترة.'}):h('ol',{class:'fun','data-j':j},f.map((v,i)=>{const t=median(m.ft[j][i]);
    return h('li',{},h('span',{text:J.s[i]}),h('span',{class:'b'},v?h('i',{style:`width:${v/n*75}%`}):null,h('b',{text:num(v)})),
      i?h('span',{class:'d',text:[enough(n,people)?`${pct(v,n)} من البداية`:'',f[i-1]-v?`توقّف قبلها ${num(f[i-1]-v)}`:'',t!=null?`الزمن المعتاد ${time(t)}`:''].filter(Boolean).join('، ')}):null)})),
    n&&!enough(n,people)?h('p',{class:'mut',text:`بيانات غير كافية للنسب: نحتاج ${MIN.tries} محاولة و${MIN.people} شخصاً على الأقل.`}):null];
}
function compare(env,app,vers){
  const vs=Object.entries(vers).sort((a,b)=>b[1].first.localeCompare(a[1].first)||b[0].localeCompare(a[0],'en',{numeric:true})),out=h('div',{'aria-live':'polite'});
  if(vs.length<2)return h('p',{text:'تظهر المقارنة عندما يستخدم الناس إصدارين على الأقل.'});
  const sel=(l,i)=>{const s=h('select',{onchange:go},vs.map(([v,x],k)=>h('option',{value:v,selected:k===i,text:`${v} (${num(x.users)})`})));return[h('label',{},l,s),s]},[la,a]=sel('قبل',1),[lb,b]=sel('بعد',0);
  let run=0;
  async function go(){const me=++run;out.replaceChildren(h('p',{class:'mut',text:'يحمّل…'}));
    try{const[ra,rb]=await Promise.all([a.value,b.value].map(v=>rows(env,`${app}.ver.${v}`,vers[v].first,F.last)));if(me!==run)return;
      const A=merge(ra),B=merge(rb),pa=vers[a.value].users,pb=vers[b.value].users,les=x=>[sum(Object.values(x.les),l=>l.d),x.f.lesson[0]],key=x=>[x.f.key[2],x.f.key[0]],
        prop=(t,[p,n],[q,m],up)=>{let r='بيانات غير كافية';if(enough(n,pa)&&enough(m,pb)){const x=diff(p,n,q,m);r=Math.abs(x.d)<=x.e?'لا فرق واضح (ضمن هامش الخطأ)':`${x.d>0?'أعلى':'أقل'} بـ ${Math.abs(Math.round(x.d*100))} نقطة (±${Math.round(x.e*100)})`}return[t,share(p,n,pa),share(q,m,pb),r]};
      out.replaceChildren(table(['المقياس',a.value,b.value,'الفرق'],[prop('إكمال الدرس',les(A),les(B)),prop('حفظ مفتاح Gemini',key(A),key(B)),['مدة الجلسة',time(median(A.use)),time(median(B.use)),'للاطلاع فقط'],['عدد الجلسات',num(A.sessions),num(B.sessions),'']]),
        h('p',{class:'mut',text:'هذه المقارنة تُظهر ارتباطاً ولا تثبت السبب: قد يتغيّر غير الإصدار في الفترة نفسها، كنوع المستخدمين.'}))}catch(e){if(me===run)out.replaceChildren(h('p',{text:fail(e)}))}}
  go();return[h('div',{class:'filters'},la,lb),out];
}
const fail=e=>e&&e.code==='denied'?'هذا الحساب لا يملك صلاحية رؤية الأرقام.':e&&e.code==='out'?'انتهت جلسة الدخول. سجّل الدخول من جديد.':'تعذّر تحميل الأرقام. تحقّق من الاتصال ثم حاول مرة أخرى.';

/* ---------- the page ---------- */
const F={env:'prod',app:'all',days:30,part:'',last:''};let job=0;
function login(msg){$('#out').hidden=true;const e=h('p',{role:'alert',text:msg||''}),b=h('button',{class:'main',type:'submit',text:'دخول'});
  const f=h('form',{onsubmit:async ev=>{ev.preventDefault();b.disabled=true;e.textContent='';try{await signIn(f.elements.mail.value.trim(),f.elements.pw.value);draw()}catch(x){b.disabled=false;e.textContent=x&&x.code==='wrong'?'البريد أو كلمة السر غير صحيحة.':x&&x.code==='many'?'محاولات كثيرة. انتظر قليلاً ثم حاول مرة أخرى.':'تعذّر الدخول. تحقّق من الاتصال.'}}},
    h('p',{text:'هذه الصفحة لصاحب التطبيقات فقط.'}),h('label',{},'البريد',h('input',{name:'mail',type:'email',autocomplete:'username',dir:'ltr',required:true})),h('label',{},'كلمة السر',h('input',{name:'pw',type:'password',autocomplete:'current-password',dir:'ltr',required:true})),b,e);$('#main').replaceChildren(f)}
const pick=(l,k,opts)=>h('label',{},l,h('select',{'data-f':k,onchange:e=>{F[k]=k==='days'?+e.target.value:e.target.value;if(k==='app'||k==='env')F.part='';draw()}},opts.map(([v,t])=>h('option',{value:v,selected:String(F[k])===String(v),text:t}))));
async function draw(){
  if(!ses)return login();const me=++job,M=$('#main');$('#out').hidden=false;M.setAttribute('aria-busy','true');if(!M.children.length||M.querySelector('form'))M.replaceChildren(h('p',{class:'mut',text:'يحمّل…'}));
  try{
    const ix=await doc(F.env+'_index');if(me!==job)return;F.last=ix&&ix.last||'';
    const apps=ix?Object.keys(ix.d).sort():[],vers=ix&&ix.d[F.app]||{};if(F.app!=='all'&&!apps.includes(F.app))F.app='all';
    const bar=h('div',{class:'filters'},pick('التطبيق','app',[['all','كل التطبيقات'],...apps.map(a=>[a,name(APPS,a)])]),pick('الفترة','days',[[7,'آخر 7 أيام'],[30,'آخر 30 يوماً'],[90,'آخر 90 يوماً']]),
      F.app!=='all'?pick('الجزء','part',[['','الكل'],...Object.keys(vers).sort((a,b)=>b.localeCompare(a,'en',{numeric:true})).map(v=>['ver.'+v,'إصدار '+v]),['plat.web','الموقع'],['plat.android','تطبيق أندرويد'],...['A1','A2','B1','B2','C1','C2'].map(l=>['level.'+l,'مستوى '+l])]):null,
      pick('البيانات','env',[['prod','حقيقية'],['test','تجريبية']]));
    const head=[F.env==='test'?h('p',{class:'banner',text:'بيانات تجريبية من الاختبارات، وليست سلوك مستخدمين.'}):null,bar];
    if(!F.last||!apps.length){M.replaceChildren(...head.filter(Boolean),h('h2',{text:'لا توجد أرقام بعد'}),h('p',{text:'تظهر هنا في الصباح التالي لأول استخدام بعد الموافقة على التسجيل.'}));return}
    const cut=F.app+(F.part?'.'+F.part:''),from=addDays(F.last,1-F.days),all=await rows(F.env,cut,addDays(from,-F.days),F.last),back=F.part?null:await doc(`${F.env}_${cut}_back`);if(me!==job)return;
    const now=all.filter(r=>r.day>=from),m=merge(now),p=merge(all.filter(r=>r.day<from)),end=now.find(r=>r.day===F.last),days=Array.from({length:F.days},(_,i)=>addDays(from,i)),by=new Map(now.map(r=>[r.day,r]));
    /* people cannot be added up over days. Known: the last 30 days, or per version; else the day with the most is the least it can be */
    const people=!F.part?end&&end.mau||m.maxUsers:F.part.startsWith('ver.')?(vers[F.part.slice(4)]||{users:0}).users:m.maxUsers;
    const les=x=>[sum(Object.values(x.les),l=>l.d),x.f.lesson[0]],[d,n]=les(m),[pd,pn]=les(p),before=t=>'الفترة السابقة: '+t;
    M.replaceChildren(...[...head,h('p',{class:'mut',text:`حتى ${df(F.last)}، بتوقيت UTC. الأرقام لمن وافق على التسجيل فقط، وقد يختلف سلوكهم عن غيرهم.`}),
      F.part&&people<5?h('p',{class:'banner',text:'أقل من 5 أشخاص في هذا الجزء، فلا نعرض أرقامه حتى لا يُعرف أحد منها.'}):[
      h('div',{class:'tiles'},
        !F.part?[tile('نشطون في آخر 7 أيام',num(end?end.wau:0)),tile('نشطون في آخر 30 يوماً',num(end?end.mau:0))]:null,
        tile('الجلسات',num(m.sessions),before(num(p.sessions))),tile('مدة الجلسة المعتادة',time(median(m.use)),p.sessions?before(time(median(p.use))):''),
        tile('دروس اكتملت',share(d,n,people),n&&!enough(n,people)?'بيانات غير كافية لنسبة':pn?before(share(pd,pn,people)):'',!enough(n,people))),
      h('h2',{text:'المستخدمون النشطون كل يوم'}),line(days,days.map(x=>by.get(x)?by.get(x).users:0),'عدد المستخدمين النشطين كل يوم'),
      h('details',{},h('summary',{text:'الأرقام في جدول'}),table(['اليوم','نشطون','جدد','جلسات'],[...days].reverse().map(x=>{const r=by.get(x)||{users:0,fresh:0,sessions:0};return[df(x),num(r.users),num(r.fresh),num(r.sessions)]}))),
      !F.part?[h('h2',{text:'العودة إلى التطبيق'}),returnTable(back&&back.d||{},from)]:null,
      h('h2',{text:'الرحلات'}),Object.keys(JOURNEYS).map(j=>funnel(j,m,people)),
      h('h2',{text:'الدروس'}),lessons(m,people),
      F.app!=='all'&&!F.part?[h('h2',{text:'مقارنة إصدارين'}),h('p',{class:'mut',text:'بين القوسين عدد من استخدم الإصدار. كل إصدار محسوب منذ أول يوم ظهر فيه.'}),compare(F.env,F.app,vers)]:null,
      h('h2',{text:'الشاشات'}),screens(m),
      h('h2',{text:'أخطاء ونقرات بلا أثر'}),h('p',{class:'mut',text:'هذه ملاحظات خام، وليست مشاكل مؤكدة. عمود «شخص في اليوم» يحسب الشخص مرة كل يوم.'}),signals(m)]].flat(4).filter(Boolean));
  }catch(e){if(me!==job)return;if(e&&e.code==='out')keep(null);if(!ses)login(fail(e));else M.replaceChildren(h('p',{role:'alert',text:fail(e)}),h('button',{type:'button',text:'حاول مرة أخرى',onclick:draw}))}
  finally{if(me===job)M.removeAttribute('aria-busy')}
}
/* people who began in the period, by week; a day that is not over for everybody is counted only for those for whom it is */
function returnTable(b,from){const w=new Map();for(const[d,[n,...r]]of Object.entries(b)){if(d<from||d>F.last)continue;const k=addDays(F.last,-7*Math.floor((Date.parse(F.last)-Date.parse(d))/6048e5)-6),o=w.get(k)||w.set(k,{n:0,r:[[0,0],[0,0],[0,0]]}).get(k);o.n+=n;r.forEach((x,i)=>{if(x!=null){o.r[i][0]+=x;o.r[i][1]+=n}})}
  if(!w.size)return h('p',{text:'لا يوجد مستخدمون جدد في هذه الفترة.'});
  const c=([a,n])=>!n?'لم يحن بعد':n>=MIN.people?`${pct(a,n)} (${num(a)} من ${num(n)})`:`${num(a)} من ${num(n)}`;
  return[h('p',{class:'mut',text:'كم شخصاً من الجدد فتح التطبيق بعد يوم واحد، وبعد 7 أيام، وبعد 30 يوماً بالضبط.'}),table(['بدؤوا في الأسبوع من','جدد','بعد يوم','بعد 7 أيام','بعد 30 يوماً'],[...w].sort((x,y)=>y[0].localeCompare(x[0])).map(([k,o])=>[df(k),num(o.n),...o.r.map(c)]))]}
function lessons(m,people){const xs=Object.entries(m.les).sort((a,b)=>b[1].s-a[1].s);if(!xs.length)return h('p',{text:'لم يُفتح أي درس في هذه الفترة.'});
  const row=([k,l])=>{const st=Object.entries(l.stop).sort((a,b)=>b[1]-a[1])[0];return[k==='ai'?'درس من Gemini':h('code',{text:k}),num(l.s),share(l.d,l.s,people),l.d?Math.round(l.sc/l.d)+'%':'–',time(median(l.ms)),st?`${name(CARDS,st[0])} (${num(st[1])})`:'–']},H=['الدرس','محاولات','اكتملت','متوسط الاختبار','الزمن حتى الإكمال','أكثر بطاقة توقّفوا عندها'];
  return[table(H,xs.slice(0,10).map(row)),xs.length>10?h('details',{},h('summary',{text:`بقية الدروس (${num(xs.length-10)})`}),table(H,xs.slice(10).map(row))):null]}
const screens=m=>table(['الشاشة','مرات الفتح','زمن البقاء المعتاد','كانت آخر شاشة في الجلسة'],Object.entries(m.scr).sort((a,b)=>b[1].v-a[1].v).map(([k,s])=>[name(VIEWS,k),num(s.v),time(median(s.ms)),num(s.x)]));
function signals(m){const xs=Object.entries(m.sig).sort((a,b)=>b[1][1]-a[1][1]||b[1][0]-a[1][0]);if(!xs.length)return h('p',{text:'لا شيء في هذه الفترة.'});
  return table(['النوع','أين','مرات','شخص في اليوم'],xs.slice(0,40).map(([k,[n,u]])=>{const[t,...r]=k.split(':'),scr=t==='rage'||t==='dead'?r.shift():'';return[name(SIGNALS,t),h('span',{},scr?name(VIEWS,scr)+' ':'',h('code',{text:r.join(':')})),num(n),num(u)]}),[1])}
$('#out').addEventListener('click',()=>{keep(null);job++;login()});
draw();
})();
