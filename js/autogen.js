/* autogen.js — when the audio studio makes sounds by itself (Ammar, 2026-12-25), and what may be left out. No screen, no network:
   the same rules serve the app (js/audiogen.js) and the job on GitHub (tools/audio-auto.mjs, docs/audio-auto.md).
   A plan (auto.json on the branch «audio-pending»): {git, app, every: 24|12|6, at: 'HH:MM', tz, kinds: [...], saved, runNow} */
(root=>{
'use strict';
const KINDS=['start','abc','text','listen','read','phrase'];
/* the sections of a kind start with this (js/audiogen.js) */
const PREFIX={text:'t-',listen:'',read:'r-',phrase:'p-'};
const parts=(t,tz)=>Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:tz||undefined,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(new Date(t)).map(x=>[x.type,+x.value]));
const offset=(t,tz)=>{const p=parts(t,tz);return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-Math.floor(t/1e3)*1e3};
/* the times around now at which the plan starts, in the time zone of its owner, summer time included */
function slots(plan,now){
  const[h,m]=(/^\d{1,2}:\d\d$/.test(plan.at||'')?plan.at:'09:15').split(':').map(Number),every=[24,12,6].includes(+plan.every)?+plan.every:24,p=parts(now,plan.tz),out=[];
  for(let d=-2;d<=2;d++)for(let k=0;k<24/every;k++){const wall=Date.UTC(p.year,p.month-1,p.day+d,h+k*every,m);let t=wall-offset(wall,plan.tz);t=wall-offset(t,plan.tz);out.push(t)}
  return[...new Set(out)].sort((a,b)=>a-b);
}
const slotBefore=(plan,now)=>slots(plan,now).filter(t=>t<=now).pop()||0;
const slotAfter=(plan,now)=>slots(plan,now).find(t=>t>now);
/* last: when it ran last. A plan just saved begins with its next time, not with the one that has passed */
const due=(plan,last,now)=>{const from=Math.max(last||0,plan.saved||0);return slotBefore(plan,now)>from||(plan.runNow||0)>(last||0)};

/* ---------- the branch «audio-pending»: recordings that wait to be fetched and checked ----------
   index: {clips:{id:{path,text,made,…}}, raws:{id:{path,ids,made,…}}}, written by the job only.
   devices: [{at, have:{id:text}, gone:{id:made}}], one file a device: what it holds and has not uploaded, and what it threw away */
const DAY=864e5;
const heard=(devices,now)=>devices.filter(d=>d&&now-(Date.parse(d.at)||0)<14*DAY); /* a device that was lost must not block a text for ever */
/* texts nobody has to make again: they wait here already, or a device holds them */
function taken(index,devices,now){
  const out={};for(const d of heard(devices,now))Object.assign(out,d.have||{});
  for(const[id,c]of Object.entries(index.clips||{}))out[id]=c.text;
  for(const r of Object.values(index.raws||{}))r.ids.forEach((id,i)=>{out[id]=r.texts[i]});
  return out;
}
/* what need not wait any more: on the site by now, thrown away, or made for a text that has changed. texts: null when unknown */
function prune(index,manifest,devices,texts){
  const gone={};for(const d of devices)for(const[id,m]of Object.entries(d&&d.gone||{}))if(!(gone[id]>=m))gone[id]=m;
  const site=(id,text,made)=>{const p=manifest[id];return!!p&&p.text===text&&!/^piper/.test(p.key||'')&&(p.made||'')>=made},old=(id,text)=>!!texts&&texts[id]!==text;
  const clips={},raws={};
  for(const[id,c]of Object.entries(index.clips||{}))if(!(gone[id]>=c.made)&&!site(id,c.text,c.made)&&!old(id,c.text))clips[id]=c;
  for(const[id,r]of Object.entries(index.raws||{}))if(!(gone[id]>=r.made)&&!r.ids.every((x,i)=>site(x,r.texts[i],r.made)||old(x,r.texts[i])))raws[id]=r;
  return{clips,raws};
}
const A={KINDS,PREFIX,BRANCH:'audio-pending',slots,slotBefore,slotAfter,due,taken,prune};
if(typeof module!=='undefined'&&module.exports)module.exports=A;else root.DTAuto=A;
})(typeof window!=='undefined'?window:globalThis);
