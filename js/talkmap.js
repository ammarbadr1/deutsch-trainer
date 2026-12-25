/* talkmap.js — «تكلّم» as a walk through the town of js/skillmap.js instead of menus (Ammar, 2026-12-24): every situation is a person
   (LANG.MAP.people in pack/map.js). The written chat and the call each have the map, with ticks of their own.
   Everybody is open at every level. It starts at the level of her path, at the last conversation (Ammar, 2026-12-25).
   Without LANG.MAP.people the two screens keep their menus.
     dt_talk_v1   {'chat|A2|arzt': 1 = done, 't|chat|A2|arzt': time of the last conversation there}. 'live' for the calls. Synced.
     D.talkMapOn()               is there such a map
     D.talkShow(mode)            called by show(): the open conversation, or the map
     D.talkBegin(mode, fold)     a conversation begins on its own screen (app.js, live.js): it takes the place of the map
     D.talkSaid(mode, id, lv, n) she has said n sentences to that person, wherever it was
     D.talkNext(log)             the way back to the map under a summary */
(()=>{
'use strict';
const D=window.DT,{$,h,store,S}=D,KEY='dt_talk_v1',MODES=['chat','live'],NEED={chat:5,live:3},LVS=Object.keys(D.LEVELS);
const PPL=()=>LANG.MAP&&LANG.MAP.people,EXAMS=()=>LANG.has.exam!==false&&LANG.MAP.exam?(LANG.EXAM||[]):[];
D.talkMapOn=()=>!!(PPL()&&D.mapArt);
if(!D.talkMapOn()){D.talkBegin=D.talkSaid=D.talkNext=D.talkShow=()=>{};return}
const{HOUSE,tree,scene,plate,GLOW,LOOK,esc,sheet,still}=D.mapArt;
const root={chat:$('#c-map'),live:$('#l-map')},sec={chat:$('#v-chat'),live:$('#v-live')},sel={chat:['#topic','#level'],live:['#l-topic','#l-level']};
const pathLv=()=>LVS.includes(D.P().level)?D.P().level:'A2';
const STAGES=LANG.MAP.stages.map(s=>({...s,ids:s.topics.filter(t=>PPL()[t])})).filter(s=>s.ids.length),IDS=STAGES.flatMap(s=>s.ids);
let lvl='';const open={chat:false,live:false},aim={},parked={chat:false}; // parked: she left a chat that goes on, for the map

/* ---------- progress ---------- */
/* what she talked about before there was a map: the summaries of her chats name the topic */
function load(){let m=store.get(KEY,null);if(m)return m;m={};
  for(const s of S.scores)if(s.skill==='speak'&&s.local&&PPL()[s.topic]&&s.lvl){m[`chat|${s.lvl}|${s.topic}`]=1;m[`t|chat|${s.lvl}|${s.topic}`]=s.t||0}
  store.set(KEY,m);return m}
const isDone=(m,mode,id,lv=lvl)=>!!m[`${mode}|${lv}|${id}`];
const examIds=()=>EXAMS().filter(x=>x.n).map(x=>x.id),examDone=(m,lv=lvl)=>examIds().every(id=>isDone(m,'live',id,lv));
D.talkSaid=(mode,id,lv,n)=>{
  if(!PPL()[id]&&!EXAMS().some(x=>x.id===id))return;
  const m=load(),k=`${mode}|${lv}|${id}`;m['t|'+k]=Date.now();
  if(n>=NEED[mode]&&!m[k]){m[k]=1;D.trk('map_stop',{level:lv,kind:mode,score:0});if(PPL()[id])D.toast('أضاء بيت جديد على خريطتكِ')}
  store.set(KEY,m)};
/* the last conversation at this level while it is not done; then the next person along the way who is new */
function target(mode,m){
  let last='',t=0;for(const id of IDS){const x=m[`t|${mode}|${lvl}|${id}`]||0;if(x>t){t=x;last=id}}
  if(last&&!isDone(m,mode,last))return last;
  const i=IDS.indexOf(last)+1;return[...IDS.slice(i),...IDS.slice(0,i)].find(id=>!isDone(m,mode,id))||last||IDS[0]}

/* ---------- people ---------- */
const SKIN={a:'#f6cfae',b:'#e3ab80',c:'#b97a4f',d:'#7d4e32'};
const HAIR={ // behind the head, in front of it
  short:c=>['',`<path d="M-21-6C-24-34 24-36 21-6 17-16 10-20 0-19-10-20-17-16-21-6z" fill="${c}"/>`],
  bald:c=>[`<path d="M-23 2c-3-12 0-16 3-18h40c3 2 6 6 3 18z" fill="${c}"/>`,''],
  bun:c=>[`<circle cy="-33" r="11" fill="${c}"/>`,`<path d="M-22 0C-26-34 26-34 22 0 19-12 12-17 3-19-6-14-18-12-22 0z" fill="${c}"/>`],
  bob:c=>[`<path d="M-26 14C-30-36 30-36 26 14z" fill="${c}"/>`,`<path d="M-21-2C-24-32 24-32 21-2 17-10 8-13-6-17-10-12-18-10-21-2z" fill="${c}"/>`],
  long:c=>[`<path d="M-27 40C-32-38 32-38 27 40z" fill="${c}"/>`,`<path d="M-21-2C-24-32 24-32 21-2 18-12 10-16 0-18-10-16-18-12-21-2z" fill="${c}"/>`],
  curly:c=>['',[[-18,-12,8],[-13,-21,9],[-2,-25,10],[10,-22,9],[18,-12,8]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('')],
  afro:c=>[`<circle cy="-10" r="33" fill="${c}"/>`,`<path d="M-20-6C-20-28 20-28 20-6 12-15-12-15-20-6z" fill="${c}"/>`]};
const WEAR={ // on the clothes
  steth:'<path d="M-12 29q-6 22 6 24t6-8M12 29q4 12 2 20" fill="none" stroke="#2c4262" stroke-width="3.500" stroke-linecap="round"/><circle cx="14" cy="51" r="4.500" fill="#2c4262"/>',
  cross:'<path d="M11 36h5v-5h5v5h5v5h-5v5h-5v-5h-5z" fill="#e2231a"/><path d="M-10 28l10 14 10-14" fill="none" stroke="#c9d3df" stroke-width="3"/>',
  tie:'<path d="M-9 29l9 8 9-8" fill="none" stroke="#fff" stroke-width="5"/><path d="M-4 37h8l3 20H-7z" fill="#e2231a"/>',
  collar:'<path d="M-10 28L0 46l10-18 6 4L0 58-16 32z" fill="#fff"/>',
  letter:'<g transform="translate(2 34)"><rect width="26" height="18" rx="2" fill="#fff"/><path d="M1 2l12 9 12-9" fill="none" stroke="#8b95a3" stroke-width="2"/></g>'};
const ON={ // on the head
  glasses:'<g fill="none" stroke="#151515" stroke-width="2.200"><circle cx="-8" r="6.500"/><circle cx="8" r="6.500"/><path d="M-1.500 0h3M-14.500-1l-6-2M14.500-1l6-2"/></g>',
  cap:'<path d="M-22-9C-22-36 22-36 22-9z" fill="#fff"/><path d="M-24-12h48v7h-48z" fill="#14a873"/>',
  helmet:'<path d="M-23-9C-23-38 23-38 23-9z" fill="#ffcc00"/><path d="M-28-11h56v5h-56z" fill="#e0a800"/><path d="M-5-31h10v20h-10z" fill="#e0a800"/>',
  headset:'<path d="M-23 1C-26-34 26-34 23 1" fill="none" stroke="#151515" stroke-width="3.500"/><rect x="-28" y="-5" width="9" height="15" rx="4" fill="#151515"/><rect x="19" y="-5" width="9" height="15" rx="4" fill="#151515"/><path d="M-23 9q2 12 14 10" fill="none" stroke="#151515" stroke-width="2.500"/>'};
const CLIP='<clipPath id="tm-c"><path d="M-46-90h92V0A46 43 0 0 1-46 0z"/></clipPath>';
const shine=R=>`<path d="M${9-R}-7a${R-9} ${R-12} 0 0 1 ${R-9} ${16-R}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".4"/>`;
const disc=(c,R)=>`<ellipse cy="9" rx="${R}" ry="${R-3}" fill="${c}"/><ellipse cy="9" rx="${R}" ry="${R-3}" fill="#000" opacity=".32"/>`;
function person(x,R=46){
  const L=x.look,sk=SKIN[L.s],[back,front]=HAIR[L.h](L.hc),brow=L.h==='afro'||L.h==='curly'&&L.s!=='a'?'#17100d':L.hc;
  return`${disc(x.c,R)}<g class="sm-face"><ellipse rx="${R}" ry="${R-3}" fill="${x.c}"/>${shine(R)}<g transform="scale(${R/46})" clip-path="url(#tm-c)"><g transform="translate(0 -8)">${back}<path d="M-9 14h18v18h-18z" fill="${sk}"/><path d="M-9 20q9 8 18 0v5q-9 8-18 0z" opacity=".12"/><path d="M-38 62C-38 34-22 29-10 28q10 10 20 0C22 29 38 34 38 62z" fill="${L.top}"/>${WEAR[L.x]||''}
  <circle cx="-21" cy="1" r="5" fill="${sk}"/><circle cx="21" cy="1" r="5" fill="${sk}"/><path d="M-20-6C-20-26 20-26 20-6V3C20 28-20 28-20 3z" fill="${sk}"/><circle cx="-8" r="2.600" fill="#1b1512"/><circle cx="8" r="2.600" fill="#1b1512"/><path d="M-12-6.500q4-3 7-1M12-6.500q-4-3-7-1" fill="none" stroke="${brow}" stroke-width="2.200" stroke-linecap="round"/>
  <path d="M-7 9.500q7 8.500 14 0z" fill="#fff" stroke="#7a2e22" stroke-width="1.800" stroke-linejoin="round"/>${L.m?`<path d="M-9 8q4.500-6 9-2.500Q4.500 2 9 8 4 7 0 8q-4-1-9 0z" fill="${L.hc}"/>`:''}<circle cx="-13" cy="7" r="3.400" fill="#e0533c" opacity=".22"/><circle cx="13" cy="7" r="3.400" fill="#e0533c" opacity=".22"/>${front}${ON[L.x]||''}</g></g></g>`}
const PHONE='<path d="M22 16.900v3a2 2 0 0 1-2.200 2 19.800 19.800 0 0 1-8.600-3.100 19.500 19.500 0 0 1-6-6A19.800 19.800 0 0 1 2.100 4.200 2 2 0 0 1 4.100 2h3a2 2 0 0 1 2 1.700c.1.900.4 1.800.7 2.700a2 2 0 0 1-.5 2.100L8 9.800a16 16 0 0 0 6 6l1.300-1.300a2 2 0 0 1 2.100-.4c.9.3 1.800.6 2.700.7a2 2 0 0 1 1.700 2z" fill="#fff"/>';

/* ---------- the map ---------- */
const XS=[258,132],STEP=206,TOP=262;
function stop(id,x,y,mode,m,isAim){
  const X=id==='exam'?null:PPL()[id],R=isAim?52:46,c=X?X.c:'#ffcc00',name=X?X.ar:LANG.MAP.exam.ar,done=X?isDone(m,mode,id):examDone(m);
  const say=X&&X.say,bw=say?say.length*9.600+30:0,bx=Math.min(Math.max(x,bw/2+10),380-bw/2);
  return`<g class="sm-stop" tabindex="0" role="button" data-id="${id}" aria-label="${esc(name)}">${isAim?`<circle class="sm-halo" cx="${x}" cy="${y+4}" r="${R+13}" fill="${c}" opacity=".32"/>`:''}
  <g transform="translate(${x} ${y})">${X?person(X,R):`${disc(c,R)}<g class="sm-face"><ellipse rx="${R}" ry="${R-3}" fill="${c}"/>${shine(R)}<svg x="-22" y="-22" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#151515" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.500h6V4M8.500 10l1.500 1.500 2.500-3M14.500 10h1.500M8.500 16l1.500 1.500 2.500-3M14.500 16h1.500"/></svg></g>`}</g>
  ${mode==='live'&&X?`<circle cx="${x-34}" cy="${y+26}" r="15" fill="#0f9a68" stroke="#fff" stroke-width="2.500"/><svg x="${x-42}" y="${y+18}" width="16" height="16" viewBox="0 0 24 24">${PHONE}</svg>`:''}
  ${done?`<g class="tm-ok"><circle cx="${x+35}" cy="${y+26}" r="14" fill="#fff"/><path d="M${x+28} ${y+26}l5 6 9-11" fill="none" stroke="#0f9a68" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`:''}
  <foreignObject x="${x-85}" y="${y+R+4}" width="170" height="32"><div class="tm-lab"><span>${esc(name)}</span></div></foreignObject>
  ${isAim&&say?`<g class="sm-bub"><path d="M${x-12} ${y-R-24}h24l-12 15z" fill="#fff"/><rect x="${bx-bw/2}" y="${y-R-64}" width="${bw}" height="42" rx="15" fill="#fff"/><text class="sm-de" x="${bx}" y="${y-R-36}" text-anchor="middle" font-size="20" fill="#151515">${esc(say)}</text></g>`:''}</g>`}
function stage(s,si,from,mode,m){
  const at=s.ids.map((_,j)=>[XS[(from+j)%2],TOP+j*STEP]),H=TOP+(at.length-1)*STEP+150,pts=[[195,-10],...at,[195,H+10]],{rails,cut,back,sky}=scene(si);
  const way=pts.slice(1).reduce((d,p,i)=>{const a=pts[i],k=(p[1]-a[1])/2;return d+`C${a[0]} ${a[1]+k} ${p[0]} ${p[1]-k} ${p[0]} ${p[1]}`},`M${pts[0]}`),line=(w,c,x='')=>`<path d="${way}" fill="none" stroke="var(--m-${c})" stroke-width="${w}"${x}/>`;
  return`<svg class="sm-stage" viewBox="0 0 390 ${H}" role="group" aria-label="${esc(s.ar)}"><rect y="${sky?96:0}" width="390" height="${H}" fill="var(--m-gr)"/>${back}
  ${at.map(([x,y])=>`<ellipse cx="${x>195?60:335}" cy="${y+60}" rx="100" ry="50" fill="var(--m-gr2)"/>`).join('')}${rails?'':cut}${line(50,'curb')}${line(40,'pave')}${line(40,'curb',' stroke-dasharray="2.500 17"')}${line(2.5,'curb')}${rails?cut:''}
  ${s.ids.map((id,j)=>{const[x,y]=at[j],left=x>195,bx=left?18:246,o=id==='exam'?examDone(m):isDone(m,mode,id),[shape,t,c]=id==='exam'?LANG.MAP.exam.house:((LANG.MAP.houses||{})[id]||[['timber','','#7a4a2c']])[0];
    return(o?`<ellipse class="sm-night" cx="${bx+62}" cy="${y+30}" rx="112" ry="76" fill="url(#sm-lg)"/>`:'')+tree(left?366:20,y-70,.85)+`<g transform="translate(${bx} ${y-54})"><ellipse cx="62" cy="118" rx="72" ry="9" fill="#0b1a33" opacity=".15"/>${(HOUSE[shape]||HOUSE.timber)(o,t,c)}</g>`}).join('')}
  ${plate(s)}${s.ids.map((id,j)=>stop(id,...at[j],mode,m,id===aim[mode])).join('')}</svg>`}
const stopEl=(mode,id)=>[...root[mode].querySelectorAll('.sm-stop')].find(e=>e.dataset.id===id);
const see=(mode,id,smooth)=>{const g=stopEl(mode,id);if(!g)return;const r=g.querySelector('.sm-face').getBoundingClientRect(),y=window.scrollY+r.top+r.height/2-innerHeight*.55;window.scrollTo({top:y<200?0:y,behavior:smooth&&!still()?'smooth':'auto'})};
function draw(mode){
  const m=load(),n=IDS.filter(id=>isDone(m,mode,id)).length,R=root[mode];aim[mode]=target(mode,m);
  const L=mode==='live'&&EXAMS().length?[...STAGES,{...LANG.MAP.exam,ids:['exam']}]:STAGES;let k=0;
  R.innerHTML=`${GLOW}<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${CLIP}</defs></svg><div class="sm-town">${L.map((s,i)=>{const t=stage(s,i,k,mode,m);k+=s.ids.length;return t}).join('')}</div>`;
  const bar=h('i');bar.style.width=n/IDS.length*100+'%';
  R.prepend(h('div',{class:'sm-head'},h('button',{class:'sm-lv',type:'button','aria-label':'غيّري المستوى',onclick:()=>levels(mode)},h('span',{class:'sm-de',dir:'ltr',text:lvl}),h('span',{'aria-hidden':'true',text:'▾'})),
    h('div',{},h('p',{},h('b',{text:mode==='chat'?'محادثاتكِ المكتوبة':'مكالماتكِ'}),h('small',{text:`${n} من ${IDS.length}`})),h('div',{class:'sm-bar'},bar))));
  /* a call whose correction failed waits on the screen behind the map (live.js) */
  if(mode==='live'&&$('#l-log .lastcall'))R.prepend(h('div',{class:'note'},h('p',{style:'margin:0 0 8px',text:'لديكِ مكالمة سابقة لم تُحلَّل، وكلامكِ فيها محفوظ.'}),h('button',{class:'btn ghost',type:'button',text:'إلى المكالمة السابقة',onclick:()=>begin('live',{title:'مكالمة سابقة لم تُحلَّل'})})));
  const j=h('button',{class:'sm-jump',type:'button','aria-label':'إلى الشخص المقترح',hidden:true,onclick:()=>see(mode,aim[mode],true)});
  j.innerHTML='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v15M5 12l7 7 7-7"/></svg>';R.append(j);
  D.applyGender&&D.applyGender();
  const seq=D.viewSeq;requestAnimationFrame(()=>requestAnimationFrame(()=>{if(D.viewSeq===seq&&document.body.dataset.view===mode&&!open[mode])see(mode,aim[mode])}))}
for(const mode of MODES){
  sec[mode].classList.add('talkmode');
  root[mode].addEventListener('click',e=>{const g=e.target.closest('.sm-stop');if(g)tap(mode,g.dataset.id)});
  root[mode].addEventListener('keydown',e=>{const g=e.target.closest('.sm-stop');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();tap(mode,g.dataset.id)}})}
window.addEventListener('scroll',()=>{const mode=document.body.dataset.view;if(!root[mode]||open[mode])return;const b=root[mode].querySelector('.sm-jump'),g=b&&stopEl(mode,aim[mode]);if(!g)return;
  const r=g.getBoundingClientRect(),up=r.bottom<110;b.hidden=!(up||r.top>innerHeight-90);b.classList.toggle('up',up)},{passive:true});

/* ---------- the sheets ---------- */
const running=mode=>mode==='chat'?D.chatRuns():D.liveRuns();
function setUp(mode,id){
  const[t,l]=sel[mode].map(s=>$(s));if(t.querySelector(`option[value="${id}"]`))t.value=id;l.value=lvl;D.levelLinesSync&&D.levelLinesSync();
  if(mode==='chat')D.savePrefs({topic:id})}
async function go(mode,id){
  if(document.body.dataset.view!==mode)D.show(mode,'map');
  if(!S.key){D.needKey(sec[mode]);return}
  if(mode==='chat'){await D.chatEnd();setUp(mode,id);$('#start').click()}else{setUp(mode,id);D.liveStart()}}
function tap(mode,id){
  if(id==='exam')return exams();
  const x=PPL()[id],m=load(),on=mode==='chat'&&D.chatOn()&&$('#topic').value===id&&$('#level').value===lvl,other=mode==='chat'?'live':'chat';
  const o=mode==='chat'&&D.pathOpenFor('chat'),face=h('span',{'aria-hidden':'true'});face.innerHTML=`<svg width="112" height="112" viewBox="-54 -62 108 116">${CLIP}${person(x)}</svg>`;
  const s=sheet(mode==='chat'?'محادثة مكتوبة':'مكالمة صوتية',
    h('div',{class:'tm-who'},face.firstChild,h('div',{},h('h3',{class:'sm-t',text:x.ar}),h('p',{class:'why',dir:'auto',text:x.name}))),
    D.de('p',x.say,'tm-say'),h('p',{text:x.do}),
    h('p',{class:'why',text:isDone(m,mode,id)?`تكلّمتما بمستوى ${lvl}، ويمكنكِ الإعادة متى شئتِ.`:mode==='chat'?`يضيء البيت بعد ${NEED.chat} جمل منكِ.`:`يضيء البيت بعد ${NEED.live} ردود منكِ.`}),
    o&&o.level===lvl?h('p',{class:'sm-credit',text:`كل 8 جمل تُحسب لمساركِ: ${o.label}.`}):null,
    on?h('button',{class:'btn sm-go',type:'button',text:'تابعي المحادثة',onclick:()=>{s.close();begin('chat')}}):null,
    h('button',{class:on?'btn ghost tm-alt':'btn sm-go'+(mode==='live'?' tm-call':''),type:'button',text:mode==='live'?'اتصلي':on?'ابدئي من جديد':'ابدئي المحادثة',onclick:()=>{s.close();go(mode,id)}}),
    h('button',{class:'linkbtn tm-other',type:'button',text:mode==='chat'?'أو اتصلي بدل الكتابة':'أو اكتبي بدل الاتصال',onclick:()=>{s.close();go(other,id)}}));
  s.el.style.setProperty('--k',mode==='live'?'#0a6646':'#0f62b8')}
function exams(){
  const m=load(),s=sheet(LANG.MAP.exam.ar,EXAMS().map(x=>h('div',{class:'part'},h('div',{class:'num',text:isDone(m,'live',x.id)?'✓':x.n||'?'}),h('div',{},h('h3',{text:x.ar}),h('p',{text:x.d})),
    h('button',{class:'btn',type:'button',text:'اتصلي',onclick:()=>{s.close();go('live',x.id)}}))))}
/* every level is open; the choice is for this visit, the path and the level of her results stay as they are */
function levels(mode){
  const m=load(),sug=D.skillLevel('speak'),s=sheet('المستوى',h('div',{class:'sm-lvs'},LVS.map(l=>h('button',{type:'button',class:'sm-lvb','aria-pressed':String(l===lvl),onclick:()=>{s.close();lvl=l;setUp(mode,$(sel[mode][0]).value);draw(mode)}},h('span',{class:'sm-de',dir:'ltr',text:l}),h('small',{text:l===pathLv()?'مستوى مساركِ':`${IDS.filter(id=>isDone(m,mode,id,l)).length} من ${IDS.length}`})))),
    sug!==pathLv()?h('p',{class:'why',text:`المحادثة: نتائجكِ تناسب ${sug}`}):null)}

/* ---------- map or conversation ---------- */
const headOff=mode=>{const v=sec[mode];if(v._focusOff)v._focusOff();for(const e of v.querySelectorAll(':scope > .focus-head'))e.remove()};
function begin(mode,{title}={}){
  open[mode]=true;parked[mode]=false;sec[mode].classList.add('talking');
  const id=$(sel[mode][0]).value,ex=mode==='chat'?D.chatExam():LANG.EXAM.find(e=>e.id===id),x=!title&&!ex&&PPL()[id],t=D.TOPICS[id];
  D.focusOn(sec[mode],{kicker:x?`${x.name} (${$(sel[mode][1]).value})`:'',title:title||(ex?ex.ar:x?x.ar:t?t[0]:''),keep:true})}
function toMap(mode){open[mode]=false;parked[mode]=true;sec[mode].classList.remove('talking');headOff(mode);draw(mode)}
D.talkBegin=(mode,fold)=>{
  const log=$(mode==='chat'?'#log':'#l-log');parked[mode]=false;if(log.closest('section')!==sec[mode])return; // inside a lesson or a step of the path
  if(fold&&mode==='chat'){ // earlier conversations stay in reach, folded
    let old=log.querySelector(':scope > .tm-old');const rest=[...log.children].filter(e=>e!==old&&!e.matches('.tm-how'));
    if(rest.length){if(!old){old=h('details',{class:'tm-old'},h('summary',{text:'محادثات سابقة'}));log.prepend(old)}old.append(...rest)}}
  begin(mode)};
D.talkShow=(mode,sub)=>{
  if(!root[mode])return;
  if(sub!=='map'&&running(mode)&&!parked[mode])return begin(mode);
  if(sub!=='keep'){lvl=pathLv();for(const s of MODES)$(sel[s][1]).value=lvl;D.levelLinesSync&&D.levelLinesSync()}
  open[mode]=false;sec[mode].classList.remove('talking');headOff(mode);draw(mode)};
D.talkNext=log=>{const mode=log===$('#log')?'chat':'live';if(!open[mode]||log.closest('section')!==sec[mode])return;
  log.append(h('div',{class:'acts tm-next'},h('button',{class:'btn',type:'button',text:'إلى الخريطة',onclick:()=>{D.back()}})))};
/* «رجوع» during a call hangs up and stays for the correction; once more leads to the map */
D.inner.chat=()=>open.chat?{fn:()=>toMap('chat')}:null;
D.inner.live=()=>open.live?{fn:()=>{const on=D.liveRuns()==='on';D.liveEnd();if(!on)toMap('live')}}:null;
})();
