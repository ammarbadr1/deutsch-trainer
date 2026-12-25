/* achievements.js — achievements a learner chooses to show: to followers, to every member, or by a public link (docs/accounts.md).
   Nothing is posted by itself. A post says only which achievement it is: the text is made here, never sent, so no other number can slip out.
   The feed («جديد من أتابعهم») goes month by month, newest first, without likes or comments. */
(()=>{
'use strict';
const D=window.DT,{h,S,store,toast}=D,A=D.acct,U=D.acctUI,C=D.social;
const {view,close,btn,acts,why,hint,msg}=U,{who,mini,APPS,VIS,quiet,counted}=C.ui;
const APP=LANG.app.store,uid=()=>(A.user()||{}).uid;
const month=(back=0)=>{const d=new Date();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-back);return d.getUTCFullYear()*100+d.getUTCMonth()+1};

/* ---------- which achievements there are ---------- */
const LV=['A2','B1','B2','C1','C2'],done=()=>store.get('dt_units_done_v1',0)|0;
const MORE=[...[100,250,500,1000,2000].map(n=>['w'+n,n+' كلمة',()=>S.words.size>=n]),...[10,25,50].map(n=>['unit'+n,n+' وحدة',()=>done()>=n]),
  ...LV.map(l=>['lv'+l,'الوصول إلى '+l,()=>(S.profile||{}).level===l&&(done()>0||S.scores.some(s=>s.skill==='placement'))])];
const ALL=[...D.BADGES,...MORE],TITLE=Object.fromEntries(ALL.map(([k,t])=>[k,t]));
Object.assign(TITLE,{m10:'إتقان 10 أخطاء',place:'معرفة المستوى',unit10:'10 وحدات'}); // said about somebody, not to the learner
const title=t=>Object.hasOwn(TITLE,t)?TITLE[t]:'';
const id=(type,app=APP)=>`${uid()}_${app}_${type}`;

/* ---------- posting ---------- */
const own=async()=>(await A.query('posts',[['by','EQUAL',uid()]])).map(d=>({...d.data,id:d.id}));
const links=async()=>(await A.list(`accounts/${uid()}/shares`)).map(d=>({...d.data,token:d.id}));
const endLink=t=>A.commit([A.del('shares/'+t),A.del(`accounts/${uid()}/shares/${t}`)]);
/* vis 'me' takes the achievement back everywhere: the post and its public links */
async function setVis(type,vis,app=APP){
  const p='posts/'+id(type,app);
  if(vis==='me'){for(const l of await links())if(l.type===type&&l.app===app)await endLink(l.token);await A.commit([A.del(p)]);return}
  try{await A.commit([A.set(p,{vis},{only:true,when:{exists:true}})])}
  catch(e){if(e.code!=='conflict'&&e.code!=='denied')throw e;await A.commit([A.set(p,{by:uid(),app,type,vis,m:month(),created:A.NOW},{when:{exists:false}})])}
}
const token=()=>{const a='abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';while(s.length<24)for(const x of crypto.getRandomValues(new Uint8Array(40)))if(x<a.length*4&&s.length<24)s+=a[x%a.length];return s};
async function makeLink(type,name,app=APP){const t=token();
  await counted(t,[A.set('shares/'+t,{app,type,name:String(name||'').trim().slice(0,40),created:A.NOW},{when:{exists:false}}),A.set(`accounts/${uid()}/shares/${t}`,{app,type,created:A.NOW})]);return t}
const url=t=>location.origin+location.pathname+'?a='+t;

/* ---------- the card: on the screen, and as a picture ---------- */
const cardBox=(type,app,name)=>h('div',{class:'achcard'},h('span',{class:'achstar','aria-hidden':'true',text:'★'}),h('b',{text:title(type)}),h('span',{text:APPS[app]||''}),name?h('bdi',{class:'achname',text:name}):null);
async function picture(type,app,name){
  const W=1080,H=1080,c=document.createElement('canvas'),x=c.getContext('2d'),F='"IBM Plex Sans Arabic","IBM Plex Sans",system-ui,sans-serif',T=s=>D.t(D.masc&&D.lang()==='ar'?D.masc(s):s);
  c.width=W;c.height=H;try{await document.fonts.load('700 40px "IBM Plex Sans Arabic"')}catch{}
  x.fillStyle='#fffdf5';x.fillRect(0,0,W,H);x.fillStyle='#ffcc00';x.fillRect(0,0,W,150);x.beginPath();x.arc(W/2,410,130,0,7);x.fill();
  x.textAlign='center';x.textBaseline='middle';x.direction=D.lang()==='ar'?'rtl':'ltr';x.fillStyle='#1d1d1f';
  const put=(t,y,size,w=600)=>{do x.font=`${w} ${size}px ${F}`;while(x.measureText(t).width>W-120&&(size-=4)>20);x.fillText(t,W/2,y)};
  put(T(LANG.app.title),76,48,700);put('★',416,150,700);put(T(title(type)),660,92,700);put(T(APPS[app]||''),770,48);if(name)put(name,870,48);x.direction='ltr';put(location.host+location.pathname,1010,30,400);
  return new Promise(r=>c.toBlob(r,'image/jpeg',.9));
}
async function sendPicture(type,app,name){
  const b=await picture(type,app,name),f=new File([b],'achievement.jpg',{type:'image/jpeg'});
  try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e.name==='AbortError')return}
  const a=h('a',{href:URL.createObjectURL(b),download:'achievement.jpg'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast('حُفظت الصورة');
}

/* one achievement: who sees it, and what leaves the app */
async function show(type,app=APP){
  const wait=()=>view('مشاركة إنجاز',h('div',{class:'typing',text:'لحظة من فضلكِ…'}));wait();
  try{
    const[posts,all,me]=await Promise.all([own(),links(),A.profile()]);if(!me){close();return C.setup()}
    const p=posts.find(x=>x.type===type&&x.app===app),mine=all.filter(x=>x.type===type&&x.app===app),out=h('p',{class:'hint keymsg',role:'status'}),shown=me.name||me.username;
    const say=(t,ok)=>{out.textContent=t;out.className='hint keymsg '+(ok?'ok':'no');D.applyGender&&D.applyGender()},again=async t=>{await show(type,app);toast(t);paint()};
    let vis=p?p.vis:'followers';
    const pick=h('div',{class:'achvis',role:'radiogroup','aria-label':'من يرى هذا الإنجاز؟'},['followers','everyone'].map(v=>h('label',{class:'acts acok'},h('input',{type:'radio',name:'achvis',value:v,checked:v===vis,onchange:()=>{vis=v;if(p)setVis(type,v,app).then(()=>say('حُفظ ✓',true),e=>say(msg(e),false))}}),h('span',{text:VIS[v]}))));
    const nm=h('input',{type:'checkbox',onchange:()=>{pic.replaceWith(pic=cardBox(type,app,nm.checked?shown:''));D.applyGender&&D.applyGender()}});let pic=cardBox(type,app,'');
    view('مشاركة إنجاز',h('h4',{text:'داخل التطبيق'}),h('div',{class:'achpost'},who({username:me.username,name:me.name}),h('b',{text:title(type)}),h('span',{class:'hint',text:APPS[app]||''})),
      hint('هذا كل ما يراه الآخرون. لا تظهر أرقامكِ الأخرى.'),pick,
      vis==='everyone'||!me.find?hint('«كل المسجّلين» يفيد فقط إن كان ملفكِ ظاهراً لمن يبحث عنكِ.'):null,out,
      acts(p?mini('إلغاء النشر',async()=>{await setVis(type,'me',app);await again('أُلغي النشر، وتوقفت الروابط')}):btn('انشري الإنجاز',async e=>{const b=e.currentTarget;b.disabled=true;try{await setVis(type,vis,app);await again('نُشر الإنجاز')}catch(x){say(msg(x),false);b.disabled=false}})),
      h('h4',{text:'خارج التطبيق'}),pic,h('label',{class:'acts acok'},nm,h('span',{text:'أظهري اسمي على البطاقة وفي الرابط'})),
      acts(mini('إرسال كصورة',()=>sendPicture(type,app,nm.checked?shown:'')),mini('إنشاء رابط',async()=>{const t=await makeLink(type,nm.checked?shown:'',app);await show(type,app);await copy(t)})),
      hint('يفتح الرابط أي شخص يصل إليه، حتى بلا حساب. لا يظهر فيه حسابكِ، وتستطيعين إيقافه في أي وقت.'),
      mine.length?h('ul',{class:'aclist'},mine.map((l,i)=>h('li',{},h('span',{},h('span',{text:'رابط'}),' '+(i+1)),h('span',{class:'acts'},mini('نسخ',()=>copy(l.token)),mini('إيقاف',async()=>{await endLink(l.token);await again('توقف الرابط')}))))):null);
  }catch(e){view('مشاركة إنجاز',why(msg(e)),acts(btn('حاولي مرة أخرى',()=>show(type,app))))}
}
const copy=async t=>{try{await navigator.clipboard.writeText(url(t));toast('نُسخ الرابط')}catch{toast(url(t))}};

/* ---------- on the page: my achievements, and the feed ---------- */
let mineBox=null;
async function paint(){
  if(!mineBox||!mineBox.isConnected)return;
  try{const posts=await own(),here=posts.filter(p=>p.app===APP),on=new Map(here.map(p=>[p.type,p.vis])),types=[...new Set([...here.map(p=>p.type),...ALL.filter(([,,f])=>{try{return f()}catch{return false}}).map(([k])=>k)])].filter(title);
    mineBox.replaceChildren(types.length?h('div',{class:'achlist'},types.map(t=>h('button',{class:'mini achbtn'+(on.has(t)?' on':''),type:'button',onclick:()=>show(t)},h('span',{text:title(t)}),h('small',{text:on.has(t)?VIS[on.get(t)]:VIS.me})))):why('إنجازكِ الأول في الطريق. تابعي التعلّم.'))}
  catch(e){mineBox.replaceChildren(why(msg(e)))}
  D.applyGender&&D.applyGender();
}
const ago=t=>new Date(t).toLocaleDateString(D.locale?D.locale():'ar',{day:'numeric',month:'long'});
const line=p=>h('div',{class:'achpost'},h('b',{text:title(p.type)}),h('span',{class:'hint'},h('span',{text:APPS[p.app]||''}),' · ',h('time',{text:ago(p.created)})));
/* the rules answer for a whole question or not at all, and look up 9 documents for 4 people (10 are allowed). One paused person
   closes a group of 4: then everybody is asked for alone */
async function postsOf(ids,m){
  const ask=l=>A.query('posts',[['by','IN',l],['m','EQUAL',m]]),out=[];
  await Promise.all(Array.from({length:Math.ceil(ids.length/4)},(_,i)=>ids.slice(i*4,i*4+4)).map(async g=>{
    const r=await quiet(ask(g))||(g.length>1?(await Promise.all(g.map(x=>quiet(ask([x]))))).flatMap(x=>x||[]):[]);out.push(...r)}));
  return out.map(d=>({...d.data,id:d.id})).filter(p=>title(p.type)).sort((a,b)=>b.created-a.created);
}
async function feed(box){
  box.replaceChildren(h('div',{class:'typing',text:'لحظة من فضلكِ…'}));
  try{
    const N=await D.notify.state(),ids=(await C.people('following')).filter(x=>!N.mute.includes(x)),list=h('div',{}),names=new Map();let back=0;
    if(!ids.length&&!N.mute.length){box.replaceChildren(why('لا تتابعين أحداً بعد. هذا الجزء اختياري.'));return}
    const more=mini('الأقدم',()=>load()),end=why('لا يوجد أقدم من ذلك.');end.hidden=true;
    async function load(){let got=[];do got=(await postsOf(ids,month(back++))).filter(p=>!N.hid.includes(p.id));while(!got.length&&back%3&&back<24);
      const people=[...new Set(got.map(p=>p.by))].filter(x=>!names.has(x));await Promise.all(people.map(async x=>names.set(x,await C.person(x).catch(()=>null))));
      for(const p of got){const n=names.get(p.by);if(!n)continue;const row=h('div',{class:'achrow'},h('button',{class:'soopen',type:'button',onclick:()=>C.open(n)},who(n)),line(p),
        h('div',{class:'acts'},mini('إخفاء',async()=>{await D.notify.add('hid',p.id);row.remove()}),mini('إخفاء منشورات هذا الحساب',async()=>{await D.notify.add('mute',p.by);ids.splice(ids.indexOf(p.by),1);for(const r of [...list.children])if(r.dataset.by===p.by)r.remove()})));row.dataset.by=p.by;list.append(row)}
      if(!list.children.length&&!got.length&&back<=3&&!list.dataset.none){list.dataset.none='1';list.append(why('لا جديد في الأشهر الأخيرة.'))}
      more.hidden=back>=24;end.hidden=!more.hidden;D.applyGender&&D.applyGender()}
    await load();box.replaceChildren(list,more,end,N.mute.length?h('div',{class:'acts'},mini('إظهار كل المنشورات من جديد',async()=>{await D.notify.save({mute:[]});feed(box)})):null);
  }catch(e){box.replaceChildren(why(msg(e)))}
  D.applyGender&&D.applyGender();
}
/* called by social.js when the page is drawn for somebody with a profile */
function cards(){
  const f=h('div',{});mineBox=h('div',{},h('div',{class:'typing',text:'لحظة من فضلكِ…'}));setTimeout(paint,0);
  return[h('div',{class:'card',id:'achMine'},h('h3',{text:'إنجازاتي',style:'margin:0 0 6px'}),why('لا يُنشر شيء وحده. اختاري إنجازاً لتري ما سيظهر قبل نشره.'),mineBox),
    h('div',{class:'card',id:'achFeed'},h('details',{class:'solist first',ontoggle:e=>{if(e.currentTarget.open)feed(f)}},h('summary',{text:'جديد من أتابعهم'}),f))];
}
/* what one person shows, for the profile screen */
const shownBy=async(x,follower)=>(await quiet(A.query('posts',follower?[['by','EQUAL',x]]:[['by','EQUAL',x],['vis','EQUAL','everyone']]))||[]).map(d=>d.data).filter(p=>title(p.type)).sort((a,b)=>b.created-a.created);

/* ---------- a public link: ?a=token. No account needed, and nothing is asked before the lesson page can be used ---------- */
{const q=new URLSearchParams(location.search),t=q.get('a');if(t){q.delete('a');const r=q.toString();history.replaceState(history.state,'',location.pathname+(r?'?'+r:'')+location.hash);
  if(/^[A-Za-z0-9]{24}$/.test(t))A.open('shares/'+t).then(d=>{const p=d&&d.data;if(!p||!title(p.type))view('إنجاز',why('هذا الرابط لم يعد يعمل. ربما أوقفه صاحبه.'),acts(btn('تابعي التعلّم',close)));
    else view('إنجاز',cardBox(p.type,p.app,String(p.name||'')),why('شاركه معكِ شخص يتعلّم بهذا التطبيق.'),acts(btn('تابعي التعلّم',close)))}).catch(()=>toast('تعذّر فتح الرابط'))}}

D.achievements={cards,show,setVis,own,links,makeLink,endLink,postsOf,shownBy,line,picture,title,month,types:()=>ALL.map(x=>x[0])};
})();
