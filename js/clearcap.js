/* clearcap.js — a whole video's translation from ClearCaption, a service on Apify (Ammar, 2026-12-24, a trial: its card is
   in the «⋯» of a video, only with ?dev). One request brings the video's subtitles with their times and their translation,
   without Gemini. Paid from the Apify credit of whoever owns the token, so the token stays on this device (dt_apify_v1 is
   LOCAL in merge.js) and is never in the code. YouTube's own track in the language costs nothing extra, else a machine
   translates. ytbook.js shows the result, paratr.js keeps it. */
(()=>{
'use strict';
const D=window.DT,KEY='dt_apify_v1';
const API='https://api.apify.com/v2/acts/clearcaption~youtube-transcript-translate/run-sync-get-dataset-items';
const fail=(text,code)=>Object.assign(new Error(text),{code,shown:true});
/* lang: the language to translate into, or null for the subtitles alone.
   → {lang,auto,title,cost,secs,source,segs:[{t,d,x}],tr:[…]|null}, or {none:true} when the video has no subtitles */
async function get(vid,lang){
  const key=D.store.get(KEY,'');if(!key)return null;
  const ctl=new AbortController(),tid=setTimeout(()=>ctl.abort(),(D.clearCapMs||295e3)),t0=performance.now();
  let r,j;
  try{
    /* the highest price of one request, in dollars: a video of 5 hours costs about 0.16 */
    r=await fetch(API+'?maxTotalChargeUsd=0.25',{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
      body:JSON.stringify({videos:[vid],outputFormats:['segments'],includeTimestamps:true,...(lang?{targetLanguage:lang,translationEngine:'auto'}:{})})});
    j=await r.json().catch(()=>null);
  }catch(e){throw ctl.signal.aborted?fail('استغرقت ClearCaption أكثر من 5 دقائق دون رد.','timeout'):fail('تعذّر الاتصال بخدمة ClearCaption.','network')}
  finally{clearTimeout(tid)}
  const why=j&&j.error&&j.error.message?' ('+j.error.message+')':'';
  if(r.status===401)throw fail('رمز Apify غير صالح.'+why,'key');
  if(r.status===408)throw fail('استغرقت ClearCaption أكثر من 5 دقائق دون رد.','timeout');
  if(!r.ok)throw fail('رفضت Apify الطلب.'+(why||' ('+r.status+')'),'http');
  const x=Array.isArray(j)?j[0]:null;if(!x)throw fail('وصل ردّ فارغ من ClearCaption.','empty');
  if(x.status==='NO_CAPTIONS')return{none:true};
  if(x.status!=='OK')throw fail('لم تستطع ClearCaption قراءة هذا الفيديو. ('+String(x.status||'?').slice(0,40)+')','video');
  const segs=a=>(Array.isArray(a)?a:[]).map(s=>({t:+s.start||0,d:+s.dur||0,x:String(s.text||'').replace(/\s+/g,' ').trim()})).filter(s=>s.x),T=x.translation;
  return{lang:x.lang||'',auto:!!x.isGenerated,title:x.title||'',cost:+x.chargedUsd||0,secs:Math.round((performance.now()-t0)/1000),
    source:T&&T.source||'',segs:segs(x.segments),tr:T&&Array.isArray(T.segments)&&T.segments.length?segs(T.segments):null};
}
/* the translated pieces → the sentences on the screen: the original pieces are found in the sentences by their words, and each
   translated piece goes where the original piece spoken at the same time went.
   → {m: Map(sentence → translation), hit: how much of the subtitles was found in the text, 0–1} */
const words=s=>s.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[];
const sound=s=>/^[[(♪].*[\])♪]$/.test(s);
function align(lines,{segs,tr}){
  const W=[];lines.forEach((l,i)=>{for(const w of words(l))W.push([w,i])});
  let p=0,hit=0,all=0,last=0;const at=[];
  const next=(ws,k)=>{ // the word itself or, to be safe further away, together with the word after it
    for(let q=p;q<Math.min(W.length,p+40);q++)if(W[q][0]===ws[k]&&(q-p<3||k+1>=ws.length&&ws[k].length>5||W[q+1]&&W[q+1][0]===ws[k+1]))return q;return -1};
  for(const s of segs){const ws=words(s.x),votes=new Map();if(sound(s.x)){at.push(-1);continue}
    ws.forEach((w,k)=>{all++;const q=next(ws,k);if(q<0)return;hit++;p=q+1;votes.set(W[q][1],(votes.get(W[q][1])||0)+1)});
    if(votes.size)last=[...votes].sort((a,b)=>b[1]-a[1])[0][0];at.push(last)}
  const start=new Map(segs.map((s,k)=>[s.t.toFixed(2),k])),out=lines.map(()=>[]);let k=0;
  for(const s of tr||[]){if(sound(s.x))continue;
    let j=start.get(s.t.toFixed(2));if(j==null){const mid=s.t+s.d/2;while(k+1<segs.length&&segs[k+1].t<=mid)k++;j=k}
    if(at[j]>=0&&out[at[j]])out[at[j]].push(s.x)}
  const m=new Map();lines.forEach((l,i)=>{if(out[i].length&&!m.has(l))m.set(l,out[i].join(' '))});
  return{m,hit:all?hit/all:0};
}
D.clearCap={get,align,has:()=>!!D.store.get(KEY,''),key:()=>D.store.get(KEY,''),setKey:k=>D.store.set(KEY,k)};
})();
