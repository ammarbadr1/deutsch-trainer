/* totals.mjs — turns the recorded events of single devices into daily totals without identifiers (docs/analytics.md).
   Pure functions: no database, no clock. nightly.mjs reads and writes; tests/analytics-totals.test.mjs checks them against numbers worked out by hand. */
import fs from 'node:fs';

/* the table of events is read from the app itself, so there is only one */
export function loadEvents(file=new URL('../../js/track.js',import.meta.url)){
  const s=fs.readFileSync(file,'utf8'),a=s.indexOf('const EV={'),b=s.indexOf('\n};',a);if(a<0||b<0)throw Error('EV not found in js/track.js');
  return Function('return '+s.slice(a+9,b+2))();
}
export const DAY=864e5;
export const dayOf=t=>new Date(t).toISOString().slice(0,10); // days are UTC everywhere
export const addDays=(d,n)=>dayOf(Date.parse(d+'T00:00:00Z')+n*DAY);

/* times as counts per class, because medians of days cannot be added up but counts can. Upper limits in seconds */
export const EDGES=[1,2,3,5,8,12,20,30,45,60,90,120,180,300,480,720,1200,1800,3600];
const put=(h,ms)=>{const s=ms/1000;let i=EDGES.findIndex(e=>s<=e);if(i<0)i=EDGES.length;h[i]=(h[i]||0)+1;return h};

const TOKEN=/^[A-Za-z0-9_.:|#+-]{1,60}$/;
/* anybody can write to the database: what the app would never send is left out */
export function validEvent(EV,e){
  if(!e||typeof e!=='object'||!Object.hasOwn(EV,e.n)||!Number.isFinite(e.t)||!Number.isInteger(e.q)||e.q<1||typeof e.s!=='string'||(e.s&&!TOKEN.test(e.s)))return false;
  const f=EV[e.n],p=e.p||{};
  return typeof p==='object'&&Object.entries(p).every(([k,v])=>{if(!Object.hasOwn(f,k))return false;const t=f[k];return t==='n'?Number.isFinite(v)&&Math.abs(v)<1e9:t==='b'?v===0||v===1:t==='s'?typeof v==='string'&&TOKEN.test(v):t.includes(v)});
}
/* batches of one identifier → its sessions, each with its events in order. created: when the database received the batch (ms) */
export function sessionsOf(EV,batches){
  const by=new Map();
  for(const b of batches){
    let ev;try{ev=JSON.parse(b.events)}catch{continue}if(!Array.isArray(ev))continue;
    ev=ev.filter(e=>validEvent(EV,e)&&e.t<=b.created+DAY&&e.t>b.created-90*DAY); // a clock that is wrong by days
    if(!ev.length)continue;
    const k=b.env+'|'+b.sid,s=by.get(k)||by.set(k,{sid:b.sid,env:b.env,app:b.app,ev:new Map(),first:Infinity}).get(k);
    for(const e of ev)if(!s.ev.has(e.q))s.ev.set(e.q,e);
    if(ev[0].q<s.first){s.first=ev[0].q;Object.assign(s,{ver:b.ver||'-',plat:b.plat||'-',level:b.level||'-'})}
  }
  return[...by.values()].map(s=>{const ev=[...s.ev.values()].sort((a,b)=>a.q-b.q);return{...s,ev,start:ev[0].t,day:dayOf(ev[0].t)}}).sort((a,b)=>a.start-b.start);
}

/* ---------- the three journeys. An attempt belongs to the day it began; every stage must follow the one before within 24 hours ---------- */
export const STAGES={start:['name','level','ready','lesson','done'],lesson:['open','first','last','done','next'],key:['blocked','open','saved','used']};
const own=(id,set)=>set===id||String(set||'').startsWith(id+'.');
export function attempts(sessions){
  const ev=sessions.flatMap(s=>s.ev.map(e=>({...e,ses:s}))).sort((a,b)=>a.t-b.t||a.q-b.q),out=[];
  const begin=(j,e,x={})=>{const a={j,at:[e.t],ses:e.ses,day:dayOf(e.t),...x};out.push(a);return a};
  const step=(a,i,e)=>{if(!a||a.at.length>i||e.t-a.at[0]>DAY)return;while(a.at.length<i)a.at.push(null);a.at.push(e.t)}; // a stage that was skipped counts as passed, without a time
  let start=null,les=null,key=null;
  for(const e of ev){const p=e.p||{};
    /* opened again shortly before the 24 hours were over: what follows belongs to a new attempt that began then */
    if(les&&les.re&&!les.done&&e.ses===les.re.ses&&e.t-les.at[0]>DAY)les=begin('lesson',les.re,{id:les.id,card:les.card});
    if(e.n==='onb_step'&&p.mode==='new'){if(p.step===0&&!start)start=begin('start',e);if(p.step===3)step(start,1,e)}
    if(e.n==='onb_done'&&p.mode==='new')step(start,2,e);
    if(e.n==='lesson_start'){step(start,3,e);
      /* opened again within a day and not finished: she goes on with the same attempt */
      if(!(les&&les.id===p.id&&!les.done&&e.t-les.at[0]<=DAY))les=begin('lesson',e,{id:p.id||'other',card:''});else les.re=e}
    if(e.n==='lesson_card'&&les&&les.id===p.id&&!les.done)les.card=p.card||'';
    if(e.n==='exercise_start'&&les&&own(les.id,p.set))step(les,1,e);
    if(e.n==='exercise_done'&&les&&(p.set===les.id||p.set===les.id+'.exercises'))step(les,2,e);
    if(e.n==='lesson_done'){step(start,4,e);if(les&&les.id===p.id&&!les.done&&e.t-les.at[0]<=DAY){les.done=e.t;les.score=p.score;step(les,3,e)}}
    if(e.n==='step_start')step(les,4,e);
    if(e.n==='blocked'&&!(key&&e.t-key.at[0]<=DAY))key=begin('key',e);
    if(e.n==='key_open')step(key,1,e);if(e.n==='key_saved')step(key,2,e);if(e.n==='ai_ok')step(key,3,e);
  }
  return out;
}

/* ---------- one line of totals ---------- */
const row=()=>({users:0,fresh:0,sessions:0,use:{},scr:{},nav:{},f:Object.fromEntries(Object.entries(STAGES).map(([k,v])=>[k,v.map(()=>0)])),ft:Object.fromEntries(Object.entries(STAGES).map(([k,v])=>[k,v.map(()=>({}))])),les:{},ex:{},sig:{}});
const at=(o,k,f)=>Object.hasOwn(o,k)?o[k]:(o[k]=f());
/* time in front of the screens: a screen reports its whole time when it is left; one that was never left counts up to the last time the app was hidden */
export function screenTimes(ev){
  const out=[];let hid=null;
  for(const e of ev){if(e.n==='screen_view')hid=null;
    if(e.n==='app_hide')hid={s:e.s,ms:e.p?.ms||0};
    if(e.n==='screen_leave'){out.push({s:e.s,ms:e.p?.ms||0});hid=null}}
  if(hid)out.push(hid);return out;
}
const SIG={op_fail:e=>'op:'+(e.p?.code||'other'),js_error:e=>'js:'+(e.p?.at||'?'),rage_click:e=>`rage:${e.s}:${e.p?.el||'?'}`,dead_click:e=>`dead:${e.s}:${e.p?.el||'?'}`,onb_error:e=>'onb:'+(e.p?.why||'?'),key_error:e=>'key:'+(e.p?.why||'?')};
function addSession(r,s,seen){
  r.sessions++;const times=screenTimes(s.ev);put(r.use,times.reduce((a,x)=>a+x.ms,0));
  for(const x of times)put(at(r.scr,x.s||'?',()=>({v:0,x:0,ms:{}})).ms,x.ms);
  let last='';
  for(const e of s.ev){const p=e.p||{};
    if(e.n==='screen_view'){last=e.s;at(r.scr,e.s||'?',()=>({v:0,x:0,ms:{}})).v++;if(p.from){const k=p.from+'>'+e.s;r.nav[k]=(r.nav[k]||0)+1}}
    if(e.n==='answer'){const x=at(r.ex,p.set||'other',()=>({n:0,ok:0,h:0,done:0,ms:{}}));x.n++;x.ok+=p.ok||0;x.h+=p.hint||0;if(p.ms!=null)put(x.ms,p.ms)}
    if(e.n==='exercise_done')at(r.ex,p.set||'other',()=>({n:0,ok:0,h:0,done:0,ms:{}})).done++;
    if(SIG[e.n]){const k=SIG[e.n](e),g=at(r.sig,k,()=>[0,0]);g[0]++;if(!seen.has(k)){seen.add(k);g[1]++}} // [times, people]
  }
  if(last)r.scr[last].x++;
}
function addAttempt(r,a){
  a.at.forEach((t,i)=>{r.f[a.j][i]++;if(i&&t!=null&&a.at[i-1]!=null)put(r.ft[a.j][i],t-a.at[i-1])});
  if(a.j!=='lesson')return;
  const l=at(r.les,a.id,()=>({s:0,d:0,sc:0,ms:{},stop:{}}));l.s++;
  if(a.done){l.d++;l.sc+=a.score||0;put(l.ms,a.done-a.at[0])}else if(a.card)l.stop[a.card]=(l.stop[a.card]||0)+1;
}
/* the parts one can look at: everything, one app, and within an app one version, platform or level */
export const cutsOf=s=>['all',s.app,`${s.app}.ver.${s.ver}`,`${s.app}.plat.${s.plat}`,`${s.app}.level.${s.level}`];
export const isSmall=(cut,users)=>cut.includes('.')&&users<5;

/* people: Map identifier → {batches:[…], prod?:{first,days,vers}, test?:{…}} (what the nightly job remembers about the days before)
   days: the days to work out. Returns {rows: Map 'env_cut_day' → row, people: Map identifier → new memory, versions} */
export function totals(EV,people,days,{keepFrom=''}={}){
  const rows=new Map(),memory=new Map(),want=new Set(days),lastDay=days[days.length-1];
  const get=(env,cut,day)=>{const k=`${env}_${cut}_${day}`;return rows.get(k)||rows.set(k,Object.assign(row(),{env,cut,day,_u:new Set()})).get(k)};
  for(const env of['prod','test'])for(const d of days)get(env,'all',d);
  for(const[aid,p]of people){
    const sessions=sessionsOf(EV,p.batches),mem={};
    for(const env of['prod','test']){
      const mine=sessions.filter(s=>s.env===env),old=p[env];if(!mine.length&&!old)continue;
      const ds=new Set(old?old.days:[]);for(const s of mine)if(s.day<=lastDay)ds.add(s.day);
      const list=[...ds].filter(d=>d>=keepFrom).sort(),vers={...(old&&old.vers)};for(const s of mine)if(!vers[s.ver]||s.day<vers[s.ver])vers[s.ver]=s.day;
      const first=[old&&old.first,...ds].filter(Boolean).sort()[0]||'';
      if(list.length)mem[env]={app:mine[0]?mine[0].app:old.app,first,days:list,vers};
      const seen=new Map();
      for(const s of mine){if(!want.has(s.day))continue;for(const c of cutsOf(s)){const r=get(env,c,s.day);r._u.add(aid);if(s.day===first)(r._n||=new Set()).add(aid);const k=c+s.day;addSession(r,s,seen.get(k)||seen.set(k,new Set()).get(k))}}
      for(const a of attempts(mine))if(want.has(a.day))for(const c of cutsOf(a.ses))addAttempt(get(env,c,a.day),a);
    }
    memory.set(aid,mem);
  }
  for(const r of rows.values()){r.users=r._u.size;r.fresh=r._n?r._n.size:0;delete r._u;delete r._n}
  /* people within 7 and 30 days, up to and including the day */
  for(const r of rows.values()){if(r.cut.includes('.'))continue;r.wau=r.mau=0;const w=addDays(r.day,-6),m=addDays(r.day,-29);
    for(const mem of memory.values()){const x=mem[r.env];if(!x||(r.cut!=='all'&&x.app!==r.cut))continue;if(x.days.some(d=>d>=w&&d<=r.day))r.wau++;if(x.days.some(d=>d>=m&&d<=r.day))r.mau++}}
  return{rows,people:memory};
}
/* who came back exactly 1, 7 and 30 days after the first day. {env_cut: {day: [people, d1, d7, d30]}}; null = that day is not over yet */
export function returned(people,from,lastDay){
  const out={};
  for(const mem of people.values())for(const env of['prod','test']){const x=mem[env];if(!x||x.first<from||x.first>lastDay)continue;
    for(const cut of['all',x.app]){const o=at(at(out,env+'_'+cut,()=>({})),x.first,()=>[0,...[1,7,30].map(n=>addDays(x.first,n)<=lastDay?0:null)]);o[0]++;[1,7,30].forEach((n,i)=>{if(o[i+1]!=null&&x.days.includes(addDays(x.first,n)))o[i+1]++})}}
  return out;
}
/* people per version, over the days that are remembered */
export function versions(people){
  const out={prod:{},test:{}};
  for(const mem of people.values())for(const env of['prod','test']){const x=mem[env];if(x)for(const[v,d]of Object.entries(x.vers)){const o=at(at(out[env],x.app,()=>({})),v,()=>({users:0,first:d}));o.users++;if(d<o.first)o.first=d}}
  return out;
}
