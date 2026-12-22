/* accountui.js — the screens of the optional account: a card in the settings, one sheet for everything else, and one offer on «اليوم».
   Nobody is asked for an account when the app opens: the offer comes after the first finished unit or three days of practice,
   and «لاحقاً» keeps it away for two weeks. The progress moves only after she said yes on a screen of its own. */
(()=>{
'use strict';
const D=window.DT,{$,h,S,store,toast}=D,A=D.acct,Y=D.sync;
const OFFER='dt_sync_offer';
/* the one switch for everything about accounts, the parts in social.js too: false hides it again from whoever is not signed in */
const OPEN=true,shown=()=>OPEN||document.body.classList.contains('dev')||!!A.user();
const MSG={login:'البريد أو كلمة السر غير صحيحة.',weak:'كلمة السر ضعيفة. استخدمي 10 أحرف على الأقل.',email:'عنوان البريد غير صالح.',exists:'تعذّر إنشاء حساب بهذا البريد. إن كان لديكِ حساب، فسجّلي الدخول أو استعيدي كلمة السر.',
  many:'محاولات كثيرة. انتظري بضع دقائق ثم حاولي مرة أخرى.',network:'لا يوجد اتصال بالإنترنت. تقدّمكِ محفوظ على هذا الجهاز.',expired:'انتهت جلستكِ. سجّلي الدخول مرة أخرى.',unverified:'أكّدي بريدكِ أولاً.',taken:'هذا الاسم محجوز. جرّبي اسماً آخر.',
  name:'الاسم من 3 إلى 20 حرفاً: أحرف إنجليزية صغيرة وأرقام و _ ويبدأ بحرف.',full:'ذاكرة المتصفح ممتلئة، فلم نغيّر شيئاً على هذا الجهاز.',big:'تقدّمكِ أكبر من الحد المسموح للمزامنة. لم يُحذف شيء من جهازكِ.',newer:'حسابكِ محفوظ بنسخة أحدث من التطبيق. أعيدي تحميل الصفحة.',daily:'وصلتِ إلى الحد اليومي للطلبات. حاولي غداً.',off:'الدخول بحساب Google غير متاح الآن. استخدمي البريد وكلمة السر.',link:'لهذا البريد حساب بكلمة سر. ادخلي بها.',other:'هذا حساب Google آخر. اختاري الحساب الذي دخلتِ به.',again:'أكّدي أولاً أن الحساب لكِ.',
  denied:'لم يعد هذا ممكناً. أعيدي فتح الصفحة.',conflict:'جهاز آخر يحفظ الآن. حاولي بعد لحظات.'};
const msg=e=>MSG[e&&e.code||e]||'حدث خطأ. حاولي مرة أخرى.';
const when=t=>t?new Date(t).toLocaleString(D.locale?D.locale():'ar',{dateStyle:'medium',timeStyle:'short'}):'';

/* ---------- the sheet ---------- */
const close=()=>{const s=$('#acctsheet');if(s)s.hidden=true};
function view(title,...kids){
  const s=$('#acctsheet')||document.body.appendChild(h('div',{id:'acctsheet',class:'sheet',role:'dialog','aria-modal':'true','aria-labelledby':'ac-h',hidden:true,onclick:e=>{if(e.target.id==='acctsheet')close()}}));
  s.replaceChildren(h('div',{class:'sheet-in'},h('div',{class:'sheet-top'},h('h3',{id:'ac-h',tabindex:'-1',text:title}),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:close})),...kids));
  s.hidden=false;D.applyGender&&D.applyGender();setTimeout(()=>{const f=s.querySelector('[data-first]')||$('#ac-h');if(f)f.focus()},50);
}
const why=t=>h('p',{class:'why',text:t}),hint=t=>h('p',{class:'hint',text:t});
const btn=(text,onclick,cls='btn')=>h('button',{class:cls,type:'button',text,onclick,'data-back':text==='رجوع'?'':null}); // data-back: the phone's back button takes it (back.js)
const acts=(...b)=>h('div',{class:'acts'},...b);
const field=(label,attrs)=>{const i=h('input',{dir:'ltr',autocapitalize:'none',spellcheck:'false',required:true,...attrs});return Object.assign(h('label',{class:'fld'},h('span',{text:label}),i),{input:i})};
const mail=v=>field('البريد الإلكتروني',{type:'email',autocomplete:'email',maxlength:'200',value:v||'','data-first':true});
const pass=(label,auto,more={})=>field(label,{type:'password',autocomplete:auto,maxlength:'200',...more});
/* a form that shows that it works and says what went wrong, next to the button */
function form(kids,label,run,cls='btn'){
  const out=h('p',{class:'hint keymsg no',role:'alert'}),b=h('button',{class:cls,type:'submit',text:label});
  const say=(t,ok)=>{out.textContent=t;out.className='hint keymsg '+(ok?'ok':'no');D.applyGender&&D.applyGender()};
  return h('form',{class:'acform',onsubmit:async e=>{e.preventDefault();if(b.disabled)return;b.disabled=true;say('لحظة من فضلكِ…',true);
    try{await run(say)}catch(x){if(!x.code)console.error(x);say(msg(x),false)}finally{b.disabled=false}}},...kids,out,acts(b));
}

/* ---------- register, sign in, forgotten password ---------- */
let mailNow='';
const NOTE=['بريدكِ وكلمة سر مشفّرة، عند خدمة Firebase من Google.','تقدّمكِ: الاسم والأهداف، الكلمات، الأخطاء، الدرجات، وأيام التدريب.','لا نحفظ مفتاح Gemini، ولا يرى أحد غيركِ من حسابكِ إلا ما تختارين إظهاره.','تستطيعين تنزيل بياناتكِ أو حذف الحساب نهائياً في أي وقت.'];
const what=(first=NOTE[0])=>h('details',{},h('summary',{text:'ماذا نحفظ، وأين؟'}),h('ul',{},...[first,...NOTE.slice(1)].map(t=>h('li',{text:t}))));
const policy=()=>h('p',{class:'why'},h('a',{href:D.shared.builtin.privacy,target:'_blank',rel:'noopener',text:'سياسة الخصوصية'}));
const yes=()=>h('label',{class:'acts acok'},h('input',{type:'checkbox',required:true}),h('span',{text:'عمري 16 سنة أو أكثر، وأوافق على حفظ بريدي وبيانات التعلّم في حسابي.'}));
const google=()=>A.google?h('div',{class:'acgoogle'},form([],'المتابعة بحساب Google',()=>A.goGoogle(),'btn ghost'),h('p',{class:'hint acor',text:'أو بالبريد وكلمة السر'})):null;
/* a Google account has no password here: Google confirms who it is, and the same screen opens again */
const proof=(then,text)=>h('div',{},why(text),form([],'التأكيد بحساب Google',()=>A.goGoogle(then)));
/* first visit with Google: the account is made only after this yes */
function newGoogle(email){
  view('إنشاء حساب',why('لا يوجد حساب بهذا البريد بعد. هل ننشئه؟'),h('p',{class:'why'},h('bdi',{dir:'ltr',text:email})),
    form([yes(),policy(),what('بريدكِ فقط من حساب Google، عند خدمة Firebase من Google. لا نأخذ اسمكِ ولا صورتكِ.')],'أنشئي الحساب',async()=>{await A.agree();after()}),
    acts(btn('لا، شكراً',()=>{A.refuse().catch(()=>{});close()},'btn ghost')));
}
async function returned(){
  let r;try{r=await A.backFromGoogle()}catch(e){view('الدخول بحساب Google',why(msg(e)),acts(btn('رجوع',()=>A.user()&&!A.user().expired?close():signin())));return}
  if(!r)return;
  if(r.cancelled){toast('لم يكتمل الدخول بحساب Google');return}
  if(r.isNew)newGoogle(r.email);else if(r.then==='remove')remove();else if(r.then==='devices')devices(true);else after();
}
function register(){
  const m=mail(mailNow),p=pass('كلمة السر (10 أحرف على الأقل)','new-password',{minlength:'10'});
  view('إنشاء حساب',why('الحساب اختياري ومجاني. فائدته أن تقدّمكِ لا يضيع، وأنكِ تجدينه على كل أجهزتكِ. كل الدروس تعمل بلا حساب.'),google(),
    form([m,p,yes(),policy(),what()],'أنشئي الحساب',async()=>{mailNow=m.input.value.trim();if(p.input.value.length<10)throw{code:'weak'};await A.signUp(mailNow,p.input.value);after()}),
    acts(btn('لديّ حساب',signin,'btn ghost')));
}
function signin(){
  const m=mail(mailNow||(A.user()||{}).email),p=pass('كلمة السر','current-password');
  view('تسجيل الدخول',google(),form([m,p],'دخول',async()=>{mailNow=m.input.value.trim();await A.signIn(mailNow,p.input.value);after()}),
    acts(btn('نسيتُ كلمة السر',forgot,'btn ghost'),btn('إنشاء حساب',register,'btn ghost')));
}
function forgot(){
  const m=mail(mailNow);
  view('استعادة كلمة السر',form([m],'أرسلي الرابط',async say=>{mailNow=m.input.value.trim();await A.resetPw(mailNow);say('إن كان لهذا البريد حساب، فستصلكِ رسالة فيها رابط. تفقّدي أيضاً مجلد الرسائل غير المرغوبة.',true)}),acts(btn('رجوع',signin,'btn ghost')));
}
/* signed in: what happens with the progress on this device? Nothing is uploaded before she chose */
async function after(){
  const u=A.user(),s=Y.state();
  if(u.status==='deleting')return remove(true);
  if(s.owner===u.uid){Y.resume();Y.now();close();toast('أهلاً بعودتكِ! تقدّمكِ يُزامَن الآن');return}
  view('تقدّمكِ',h('div',{class:'typing',text:'أتحقّق من حسابكِ…'}));
  try{consent(await Y.remoteCounts(),Y.localCounts(),!!s.owner)}catch(e){view('تقدّمكِ',why(msg(e)),acts(btn('حاولي مرة أخرى',after)))}
}
const sumUp=c=>[c.days&&D.n(c.days,'yawm'),c.words&&D.n(c.words,'kalima'),c.units&&D.n(c.units,'wahda'),c.xp&&D.n(c.xp,'nuqta')].filter(Boolean);
const box=(t,c)=>{const x=sumUp(c);return h('div',{class:'acbox'},h('b',{text:t}),x.length?h('ul',{},...x.map(v=>h('li',{text:v}))):h('p',{class:'why',text:'لا يوجد تقدّم بعد.'}))};
function consent(there,here,foreign){
  const has=sumUp(here).length>0||!!S.profile;
  const go=async mode=>{view('تقدّمكِ',h('div',{class:'typing',text:'أنقل تقدّمكِ… لا تغلقي الصفحة'}));
    const ok=await Y.join(mode);if(ok)done();else view('لم يكتمل النقل',why(msg(Y.state().error)),why('لم يضع شيء: تقدّمكِ ما زال على هذا الجهاز، وسيكتمل النقل من حيث توقف.'),acts(btn('أكملي الآن',async()=>{if(await Y.now())done();else toast(msg(Y.state().error))}),btn('لاحقاً',close,'btn ghost')))};
  const later=btn('ليس الآن',close,'btn ghost');
  if(!there)return view('هل ننقل تقدّمكِ إلى حسابكِ؟',box('على هذا الجهاز',here),foreign?why('التقدّم على هذا الجهاز كان مرتبطاً بحساب آخر. انقليه فقط إن كان لكِ.'):null,
    why('بعد موافقتكِ يُحفظ هذا التقدّم في حسابكِ ويُزامَن تلقائياً. ويبقى على هذا الجهاز أيضاً.'),acts(btn('نعم، انقلي التقدّم',()=>go('merge')),later));
  if(!has)return view('تقدّمكِ محفوظ في حسابكِ',box('في حسابكِ',there),acts(btn('حمّليه إلى هذا الجهاز',()=>go('merge')),later));
  view('أيّ تقدّم نستخدم؟',h('div',{class:'acboxes'},box('على هذا الجهاز',here),box('في حسابكِ',there)),
    foreign?why('التقدّم على هذا الجهاز كان مرتبطاً بحساب آخر. ادمجيه فقط إن كان لكِ.'):null,
    h('div',{class:'acchoice'},btn('ادمجي الاثنين',()=>go('merge'),foreign?'btn ghost':'btn'),hint('تُجمع الكلمات والدرجات والأيام دون تكرار.'),
      btn('استخدمي تقدّم الحساب فقط',()=>go('account'),foreign?'btn':'btn ghost'),hint('تقدّم هذا الجهاز لا يدخل حسابكِ. نحتفظ بنسخة منه هنا، وتستطيعين استعادتها من الإعدادات.')),acts(later));
}
function done(){store.set(OFFER,{done:true});const u=A.user();
  view('تقدّمكِ في أمان ✓',why('يُحفظ من الآن في حسابكِ، وتجدينه على أي جهاز تسجّلين الدخول منه.'),u&&!u.verified?why('بقيت خطوة: أرسلنا رسالة إلى بريدكِ. اضغطي الرابط فيها لتأكيده، حتى تستطيعي استعادة الحساب إن نسيتِ كلمة السر.'):null,
    hint('النصوص والفيديوهات التي أضفتِها للقراءة تبقى على هذا الجهاز فقط.'),acts(h('button',{class:'btn',type:'button',text:'تابعي التعلّم','data-first':true,onclick:close})))}

/* ---------- inside the account ---------- */
const again=label=>pass(label||'كلمة السر الحالية','current-password',{'data-first':true});
function username(p){
  const u=field('اسم المستخدم',{type:'text',autocomplete:'username',minlength:'3',maxlength:'20',value:p?p.username:'','data-first':true}),n=field('الاسم الظاهر (اختياري)',{type:'text',dir:'auto',autocapitalize:'words',maxlength:'40',required:false,value:p?p.name:''});
  view('اسم المستخدم',why('اسم فريد يميّزكِ. لا يراه أحد الآن، ولن يظهر لغيركِ إلا إذا سمحتِ بذلك.'),form([u,n],'حفظ',async()=>{await A.setProfile(u.input.value.trim().toLowerCase(),n.input.value);prof=undefined;close();toast('تمّ الحفظ');card();D.social&&D.social.refresh()}));
}
function password(){
  const o=again(),p=pass('كلمة السر الجديدة (10 أحرف على الأقل)','new-password',{minlength:'10'});
  view('تغيير كلمة السر',why('بعد التغيير تخرج كل الأجهزة الأخرى من الحساب.'),form([o,p],'غيّري كلمة السر',async()=>{if(p.input.value.length<10)throw{code:'weak'};await A.changePw(o.input.value,p.input.value);close();toast('تغيّرت كلمة السر')}));
}
async function devices(open){
  view('أجهزتكِ',h('div',{class:'typing',text:'أحمّل القائمة…'}));
  try{const l=await Y.devices(),p=again();
    view('أجهزتكِ',l.length?h('ul',{class:'aclist'},...l.map(d=>h('li',{},h('div',{},h('b',{dir:'ltr',text:d.name}),h('p',{class:'hint',text:d.me?'هذا الجهاز':'آخر مزامنة: '+when(d.last)})),d.me?null:h('button',{class:'mini',type:'button',text:'أخرجيه',onclick:async()=>{try{await Y.removeDevice(d.id);toast('سيخرج هذا الجهاز عند اتصاله القادم');devices()}catch(e){toast(msg(e))}}})))):why('لا توجد أجهزة بعد.'),
      h('details',open===true?{open:true}:{},h('summary',{text:'أخرجي كل الأجهزة الأخرى فوراً'}),why('إن فقدتِ جهازاً أو شككتِ أن أحداً يستخدم حسابكِ. يبقى هذا الجهاز وحده.'),A.mustAsk()?proof('devices','أكّدي أولاً أن الحساب لكِ.'):form(A.user().google?[]:[p],'أخرجيها كلها',async()=>{await A.signOutAll(p.input.value);for(const d of l)if(!d.me)await Y.removeDevice(d.id);devices();toast('خرجت كل الأجهزة الأخرى')})))}
  catch(e){view('أجهزتكِ',why(msg(e)),acts(btn('حاولي مرة أخرى',()=>devices())))}
}
async function download(){
  try{toast('أجهّز بياناتكِ…');const o=await Y.exportAccount();const a=h('a',{href:URL.createObjectURL(new Blob([JSON.stringify(o,null,1)],{type:'application/json'})),download:'account-'+D.today()+'.json'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast('تمّ تنزيل بياناتكِ')}catch(e){toast(msg(e))}
}
function signout(){
  const run=(wipe,b)=>async e=>{const x=e.currentTarget;x.disabled=true;try{const ok=await Y.leave({wipe});if(wipe){location.reload();return}close();toast(ok?'خرجتِ من الحساب. تقدّمكِ باقٍ على هذا الجهاز':'خرجتِ من الحساب. آخر ما تدرّبتِ عليه باقٍ على هذا الجهاز ولم يصل إلى الحساب بعد')}catch(e){toast(msg(e));x.disabled=false}};
  view('تسجيل الخروج',why('هل هذا جهازكِ أنتِ؟'),h('div',{class:'acchoice'},btn('جهازي: أبقي التقدّم هنا',run(false)),hint('تتابعين بلا حساب، وتكملين المزامنة عندما تعودين.'),btn('جهاز مشترك: امسحي بياناتي منه',run(true),'btn ghost'),hint('نتأكّد أولاً أن كل شيء وصل إلى حسابكِ، ثم نمسح بيانات هذا التطبيق كلها من هذا المتصفح، ومعها مفتاح Gemini.')));
}
function remove(resume){
  const p=again(),w=h('input',{type:'checkbox',required:true});
  view('حذف الحساب نهائياً',resume===true?why('بدأ حذف هذا الحساب ولم يكتمل. أدخلي كلمة السر لإكماله.'):why('يُحذف البريد واسم المستخدم وكل التقدّم المحفوظ في الحساب، لكل التطبيقات. لا يمكن التراجع عن ذلك.'),
    why('التقدّم على هذا الجهاز يبقى، وتستطيعين متابعة التعلّم بلا حساب.'),acts(btn('نزّلي بياناتي أولاً',download,'btn ghost')),
    A.mustAsk()?proof('remove','أكّدي أولاً أن الحساب لكِ. ثم نعود إلى هنا، ولا يُحذف شيء قبل موافقتكِ الأخيرة.'):form([A.user().google?null:p,h('label',{class:'acts acok'},w,h('span',{text:'أفهم أن الحذف نهائي.'}))],'احذفي الحساب',async()=>{await A.remove(p.input.value);await Y.detach();prof=undefined;close();toast('حُذف الحساب. تقدّمكِ باقٍ على هذا الجهاز')},'btn acdanger'));
}
async function copies(){
  const l=await Y.copies().catch(()=>[]);
  view('نسخ هذا الجهاز',why('قبل كل ربط بحساب نحفظ نسخة من تقدّم هذا الجهاز. استعادتها توقف المزامنة هنا، ولا تغيّر شيئاً في الحساب.'),l.length?h('ul',{class:'aclist'},...l.map(t=>h('li',{},h('b',{text:when(t)}),h('button',{class:'mini',type:'button',text:'استعيديها',onclick:async()=>{try{await Y.restore(t);location.reload()}catch(e){toast(msg(e))}}})))):why('لا توجد نسخ.'));
}

/* ---------- the card in the settings ---------- */
let prof,profFor='';
const loadProf=async u=>{if(profFor===u.uid&&prof!==undefined)return;profFor=u.uid;prof=null;try{prof=await A.profile();card()}catch{prof=undefined;profFor=''}};
function syncLine(s,u){
  if(s.owner!==u.uid||!s.on)return h('div',{},why('تقدّم هذا التطبيق على هذا الجهاز ليس محفوظاً في حسابكِ بعد.'),acts(btn('احفظي التقدّم في حسابي',after)));
  return h('div',{class:'acsync'},h('p',{class:'why',role:'status',text:s.busy?'أزامن تقدّمكِ…':s.error?msg(s.error):s.at?'آخر مزامنة: '+when(s.at):'لم تكتمل المزامنة بعد.'}),h('button',{class:'mini',type:'button',text:'زامني الآن',disabled:s.busy,onclick:()=>Y.now()}));
}
function card(){
  const c=$('#acctCard');if(!c)return;c.hidden=!shown();if(c.hidden)return;
  const u=A.user(),s=Y.state(),T=h('h2',{class:'h2',style:'margin-top:0',text:'الحساب'});
  if(!u)c.replaceChildren(T,why('تتعلّمين الآن بلا حساب، وكل شيء يعمل. الحساب يحفظ تقدّمكِ من الضياع وينقله بين أجهزتكِ.'),acts(btn('إنشاء حساب',register),btn('لديّ حساب',signin,'btn ghost')));
  else if(u.expired)c.replaceChildren(T,h('p',{class:'why',dir:'ltr',text:u.email}),why('انتهت جلستكِ. تقدّمكِ محفوظ على هذا الجهاز، وتكتمل المزامنة بعد الدخول.'),acts(btn('سجّلي الدخول',signin),btn('متابعة بلا حساب',()=>Y.leave(),'btn ghost')));
  else{
    c.replaceChildren(T,h('p',{class:'why acmail'},h('bdi',{dir:'ltr',text:u.email})),
      u.verified?null:h('div',{class:'acwarn'},why('بريدكِ غير مؤكّد. اضغطي الرابط في الرسالة التي أرسلناها.'),acts(h('button',{class:'mini',type:'button',text:'أكّدتُه',onclick:async()=>{try{toast(await A.refreshUser()?'تمّ تأكيد بريدكِ ✓':'لم يصلنا التأكيد بعد')}catch(e){toast(msg(e))}}}),h('button',{class:'mini',type:'button',text:'أرسليها مرة أخرى',onclick:async()=>{try{await A.sendVerify();toast('أرسلنا الرسالة')}catch(e){toast(msg(e))}}}))),
      syncLine(s,u),
      u.verified?h('div',{class:'acrow'},h('span',{text:prof?'اسم المستخدم: ':'لم تختاري اسم مستخدم بعد.'}),prof?h('bdi',{dir:'ltr',text:'@'+prof.username}):null,h('button',{class:'mini',type:'button',text:prof?'تغيير':'اختاري اسماً',onclick:()=>username(prof)}),h('button',{class:'mini',type:'button',text:'ملفي والمتابعة',onclick:()=>{D.show('progress');D.progressShow('friends')}})):null,
      h('div',{class:'acts acmenu'},...[['أجهزتي',devices],...(u.google?[]:[['كلمة السر',password]]),['تنزيل بياناتي',download],['نسخ هذا الجهاز',copies],['تسجيل الخروج',signout],['حذف الحساب',remove]].map(([t,f])=>h('button',{class:'mini'+(f===remove?' del':''),type:'button',text:t,onclick:()=>f()}))));
    if(u.verified)loadProf(u);
  }
  D.applyGender&&D.applyGender();
}
returned();
A.on(()=>{if(!A.user()){prof=undefined;profFor=''}card()});Y.on(card);card();

/* ---------- the offer on «اليوم»: after learning, never before ---------- */
const DAY=864e5;
function offerDue(){
  if(!shown()||A.user()||!S.profile)return false;const o=store.get(OFFER,{});if(o.done||Date.now()<(o.until||0))return false;
  return store.get('dt_units_done_v1',0)>=1||Object.values(S.days).filter(d=>(d.mins||0)>=3||(d.xp||0)>0).length>=3;
}
const other=D.todayCard;
D.todayCard=()=>{const old=$('#acctOffer');if(old)old.remove();
  if(!D.todaySlot||!$('#t-next')||!offerDue())return other?other():false;
  for(const id of['backupCard','planCard']){const x=$('#'+id);if(x)x.remove()} // one suggestion at a time
  const c=h('div',{id:'acctOffer',class:'card namefix'},h('b',{text:'هل نحفظ تقدّمكِ من الضياع؟'}),h('p',{class:'why',text:'تقدّمكِ على هذا الجهاز فقط. بحساب مجاني تجدينه على كل أجهزتكِ. الحساب اختياري.'}),
    acts(btn('إنشاء حساب',register),btn('لاحقاً',()=>{store.set(OFFER,{until:Date.now()+14*DAY});c.remove();D.todayCard()},'btn ghost')));
  D.todaySlot(c);D.applyGender&&D.applyGender();return true};
if($('#v-today')&&!$('#v-today').hidden&&S.profile)D.todayCard();
D.acctUI={card,register,signin,after,shown,username,view,close,form,field,btn,acts,why,hint,msg};
})();
