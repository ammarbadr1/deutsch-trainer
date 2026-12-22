/* notify.js — notifications inside the app (docs/accounts.md). They are not stored: they are worked out from the follow requests, follows,
   posts and devices the learner may read anyway. So there are no duplicates, nobody can send one, and a block or an ended follow
   takes them away. Stored is only accounts/{uid}/inbox/main: what was read, deleted or switched off. */
(()=>{
'use strict';
const D=window.DT,{h,toast,$}=D,A=D.acct,Y=D.sync,U=D.acctUI,C=D.social,H=D.achievements;
const {view,acts,why,hint,msg,btn}=U,{who,mini}=C.ui;
const KINDS={request:'طلبات المتابعة',follow:'متابعون جدد',accepted:'قبول طلباتي',security:'أمان الحساب',post:'إنجازات من أتابعهم'};
const uid=()=>(A.user()||{}).uid,P=()=>`accounts/${uid()}/inbox/main`;
/* posts are off until somebody wants them: no pressure */
const EMPTY={seen:0,cleared:0,read:[],gone:[],off:['post'],hid:[],mute:[]};
let st=null,forWho='',items=[];
async function state(){if(st&&forWho===uid())return st;const u=uid(),d=await A.get(P());st={...EMPTY,...(d?d.data:{})};forWho=u;return st}
async function save(x){await state();const n={...st,...x};for(const k of['read','gone','hid','mute'])n[k]=n[k].slice(-300);
  const o={};for(const k in EMPTY)if(!((k==='seen'||k==='cleared')&&!n[k]))o[k]=n[k];await A.commit([A.set(P(),o)]);
  if(x.seen===A.NOW)n.seen=new Date();if(x.cleared===A.NOW)n.cleared=new Date();st=n;paint()}
const add=async(k,v)=>{await state();if(!st[k].includes(v))await save({[k]:[...st[k],v]})};

async function collect(){
  const N=await state(),me=uid(),months=[H.month(),H.month(1)],on=k=>!N.off.includes(k),out=[],T=d=>+new Date(d);
  const[ask,mine,made,dev,acc]=await Promise.all([on('request')?A.query('requests',[['to','EQUAL',me]]):[],on('follow')?A.query('follows',[['to','EQUAL',me],['m','IN',months]]):[],
    on('accepted')?A.query('follows',[['from','EQUAL',me],['m','IN',months]]):[],on('security')?Y.devices():[],A.get('accounts/'+me)]);
  const start=acc?T(acc.data.created):0;
  for(const d of ask)out.push({id:'r_'+d.data.from+'_'+T(d.data.created),kind:'request',who:d.data.from,at:T(d.data.created)});
  for(const d of mine)if(!d.data.ok)out.push({id:'f_'+d.data.from+'_'+T(d.data.created),kind:'follow',who:d.data.from,at:T(d.data.created)}); // those she approved herself are no news
  for(const d of made)if(d.data.ok)out.push({id:'a_'+d.data.to+'_'+T(d.data.created),kind:'accepted',who:d.data.to,at:T(d.data.created)});
  if(on('security')){for(const d of dev)if(!d.me&&d.first&&T(d.first)>start+6e5)out.push({id:'d_'+d.id,kind:'security',device:d.name,at:T(d.first)});
    if(acc&&T(acc.data.validAfter)>start+6e4)out.push({id:'s_'+T(acc.data.validAfter),kind:'security',at:T(acc.data.validAfter)})}
  if(on('post')){const ids=(await C.people('following')).filter(x=>!N.mute.includes(x));for(const p of await H.postsOf(ids,months[0]))if(!N.hid.includes(p.id))out.push({id:'p_'+p.id,kind:'post',who:p.by,post:p,at:T(p.created)})}
  if(me!==uid())return[];
  items=out.filter(x=>x.at>T(N.cleared)&&!N.gone.includes(x.id)).sort((a,b)=>b.at-a.at);paint();return items;
}
const unread=()=>st&&forWho===uid()?items.filter(x=>x.at>+new Date(st.seen)&&!st.read.includes(x.id)&&!st.gone.includes(x.id)):[];
const TEXT={request:'طلب متابعة جديد',follow:'متابعة جديدة لملفكِ',accepted:'قُبل طلب متابعتكِ',post:'إنجاز جديد:'};

/* ---------- screens ---------- */
async function open(){
  const title='الإشعارات';view(title,h('div',{class:'typing',text:'لحظة من فضلكِ…'}));
  try{
    const l=(await collect()).slice(0,50),fresh=new Set(unread().map(x=>x.id)),names=new Map();
    await Promise.all([...new Set(l.map(x=>x.who).filter(Boolean))].map(async x=>names.set(x,await C.person(x).catch(()=>null))));
    const read=x=>fresh.delete(x.id)?save({read:[...st.read,x.id]}).catch(()=>{}):null;
    const row=x=>{const p=x.who&&names.get(x.who);if(x.who&&!p)return null;
      const text=x.kind==='security'?h('span',{},h('span',{text:x.device?'دخول إلى حسابكِ من جهاز جديد:':'خرجت كل الأجهزة الأخرى من حسابكِ، أو تغيّرت كلمة السر.'}),x.device?h('bdi',{dir:'ltr',text:' '+x.device}):null):h('span',{},h('span',{text:TEXT[x.kind]}),x.post?h('b',{},' ',h('span',{text:H.title(x.post.type)})):null);
      const li=h('li',{class:fresh.has(x.id)?'new':'','data-kind':x.kind},h('button',{class:'soopen',type:'button',onclick:()=>{read(x);li.classList.remove('new');if(p)C.open(p);else D.show('settings'),U.close()}},p?who(p):null,text,h('small',{class:'hint',text:new Date(x.at).toLocaleString(D.locale?D.locale():'ar',{dateStyle:'medium',timeStyle:'short'})})),
        mini('حذف',async()=>{await save({gone:[...st.gone,x.id]});li.remove()}));return li};
    const rows=l.map(row).filter(Boolean),N=await state();
    const pref=k=>h('label',{class:'acts acok'},h('input',{type:'checkbox','data-kind':k,checked:!N.off.includes(k),onchange:async e=>{const i=e.currentTarget;i.disabled=true;try{await save({off:i.checked?st.off.filter(x=>x!==k):[...st.off.filter(x=>x!==k),k]});await collect()}catch(x){i.checked=!i.checked;toast(msg(x))}i.disabled=false}}),h('span',{text:KINDS[k]}));
    view(title,rows.length?acts(mini('الكل مقروء',async()=>{await save({seen:A.NOW,read:[]});open()}),mini('حذف الكل',async()=>{await save({seen:A.NOW,cleared:A.NOW,read:[],gone:[]});open()})):null,rows.length?h('ul',{class:'aclist acnews'},rows):why('لا إشعارات.'),
      h('details',{class:'solist'},h('summary',{text:'ما الذي يصلني؟'}),...Object.keys(KINDS).map(pref),hint('تظهر الإشعارات داخل التطبيق فقط. حذف إشعار لا يحذف الطلب نفسه.')));
  }catch(e){view(title,why(msg(e)),acts(btn('حاولي مرة أخرى',open)))}
}
const bell=()=>h('button',{class:'btn ghost acbell',type:'button',onclick:open},h('span',{text:'الإشعارات'}),h('span',{class:'account-n'}));
function paint(){
  const n=unread().length,b=document.querySelector('[data-g="friends"]');if(b)n?b.dataset.count=n:delete b.dataset.count;
  for(const x of document.querySelectorAll('.account-n')){x.textContent=n||'';x.hidden=!n}
  const t=$('#t-hello');if(t){const old=t.querySelector('.acbell');if(old)old.remove();if(n){const x=bell();x.classList.add('small');x.lastChild.textContent=n;t.append(x);D.applyGender&&D.applyGender()}}
}
/* «اليوم» redraws its first line: put the bell back. It is there only when something is new */
const other=D.todayCard;D.todayCard=()=>{paint();return other?other():false};
/* looked for at most once an hour, and only for people with a profile */
const LAST='acct_looked',ready=()=>{const u=A.user();return u&&u.verified&&!u.expired&&C.known()&&navigator.onLine};
async function look(){if(!ready())return;let l=null;try{l=JSON.parse(localStorage.getItem(LAST)||'null')}catch{}
  if(l&&l.uid===uid()&&Date.now()-l.at<36e5&&l.n===0)return;
  try{await collect();localStorage.setItem(LAST,JSON.stringify({uid:uid(),at:Date.now(),n:unread().length}))}catch{}}
setTimeout(look,6000);
A.on(()=>{if(uid()!==forWho){st=null;items=[];forWho='';paint();if(!uid())try{localStorage.removeItem(LAST)}catch{}}});
D.notify={open,collect,unread,state,save,add,bell,paint};
})();
