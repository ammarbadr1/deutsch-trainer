/* lyrics.js — the words of a song with the time of every line, from LRCLIB (lrclib.net: open, no key, readable by any
   web page). Used by «كتاب يوتيوب» (Ammar, 2026-12-22). The site is open, the lyrics are still the songwriters': they
   are fetched on the learner's device each time and only the entry's number is kept, never the words, neither on the
   device nor in a shared link nor in the app's library. */
(()=>{
'use strict';
const D=window.DT;
const API='https://lrclib.net/api/';
async function ask(path,q){
  const c=new AbortController(),to=setTimeout(()=>c.abort(),15000);
  try{const r=await fetch(API+path+(q?'?'+new URLSearchParams(q):''),{signal:c.signal});
    if(r.status===404)return null;if(!r.ok)throw new Error('lrclib '+r.status);return await r.json()}
  finally{clearTimeout(to)}
}

/* ---------- what is this video called as a song? ---------- */
const VIDEO=/\b(official|offizielle[rs]?|music|musik|lyrics?|video(clip)?|musikvideo|audio|visuali[sz]er|songtext|untertitel|subtitles?|remaster(ed)?|hd|hq|uhd|4k)\b/gi;
const bare=t=>String(t||'').replace(/\[[^\]]*\]|\([^)]*\)|【[^】]*】/g,' ').replace(/#\S+/g,' ').replace(/\s+/g,' ').trim();
const trimmed=t=>bare(t).replace(VIDEO,' ').replace(/\s+/g,' ').replace(/^[\s\-–—|:,./]+|[\s\-–—|:,./]+$/g,'').trim();
const channelName=t=>String(t||'').replace(/\s*-\s*Topic$/i,'').replace(/\s*VEVO$/i,'').replace(/\s+(official|offiziell)$/i,'').trim();
/* «Artist - Song (Official Video)», «Artist | Song», «Artist "Song"»; sure = the title itself is written like a song's */
function guess(title,channel=''){
  const parts=bare(title).split(/\s+[-–—|]\s+|\s*[–—|]\s*/).map(trimmed).filter(Boolean);
  const topic=/ - Topic$/i.test(channel)||/VEVO$/i.test(channel);
  if(parts.length>1)return{artist:parts[0],track:parts[1],sure:true};
  const q=bare(title).match(/^(.+?)\s*["„“»«](.+?)["“”»«]/);if(q&&trimmed(q[1]))return{artist:trimmed(q[1]),track:trimmed(q[2]),sure:true};
  return{artist:channelName(channel),track:parts[0]||'',sure:topic};
}
const words=t=>String(t||'').toLowerCase().replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[\p{L}\p{N}]+/gu)||[];
const within=(a,b)=>{const B=new Set(words(b)),A=words(a);return A.length>0&&A.every(w=>B.has(w))};

/* ---------- search ---------- */
const row=x=>({id:x.id,track:x.trackName||x.name||'',artist:x.artistName||'',dur:+x.duration||0,synced:!!x.syncedLyrics,times:[...String(x.syncedLyrics||'').matchAll(/^\s*\[(\d+):([\d.]+)\]\s*\S/gm)].map(m=>+m[1]*60+ +m[2]),raw:x.syncedLyrics||x.plainLyrics||''});
/* people also file the times of one recording under another (the radio version's under «live»): such an entry is `odd`.
   Seen when its last line comes after its own end, or when most entries with the same times have another length. */
function odd(list){
  const sig=x=>x.times.slice(0,5).map(t=>Math.round(t*2)).join(),by={};
  for(const x of list)if(x.synced)(by[sig(x)]=by[sig(x)]||[]).push(x.dur);
  for(const x of list){if(!x.synced)continue;const ds=by[sig(x)],near=d=>ds.filter(y=>Math.abs(y-d)<=3).length;
    x.odd=x.times[x.times.length-1]>x.dur+1||ds.some(d=>near(d)>near(x.dur))}
  return list;
}
/* best first: with times before without, then the length closest to the video's; the same song at the same length once */
function rank(list,dur){
  const off=x=>dur?Math.abs(x.dur-dur):0,seen=new Set();
  return odd(list.filter(x=>x&&!x.instrumental&&(x.syncedLyrics||x.plainLyrics)).map(row))
    .sort((a,b)=>(b.synced-a.synced)||(!!a.odd-!!b.odd)||(off(a)-off(b)))
    .filter(x=>{const k=[words(trimmed(x.track)||x.track).join(' '),words(x.artist).join(' '),Math.round(x.dur),x.synced].join('|');return seen.has(k)?false:seen.add(k)});
}
const search=async(q,dur=0)=>rank(await ask('search',{q})||[],dur);
/* the song of this video, only when there is no doubt: its name and its artist are in the video's title (or channel)
   and it is as long as the video; otherwise null and the learner chooses herself */
async function match({title,channel,dur}){
  const g=guess(title,channel);if(!g.sure||!g.track||!g.artist||!dur||dur>900)return null;
  const sure=x=>x.synced&&!x.odd&&Math.abs(x.dur-dur)<=3&&within(trimmed(x.track)||x.track,title)&&within(x.artist.split(/\s*(?:,|&|;|\bfeat\b\.?|\bft\b\.?)\s*/i)[0],title+' '+channel);
  return(await search(g.artist+' '+g.track,dur)).find(sure)||null;
}
const get=async id=>{const x=await ask('get/'+encodeURIComponent(id));return x&&(x.syncedLyrics||x.plainLyrics)?row(x):null};

/* ---------- LRC → [{t,de,e}] ---------- */
/* one row per sung line; an empty line marks an instrumental break: it ends the line before it (e) */
function parse(raw){
  const cues=[],plain=[];let shift=0;
  for(const l of String(raw||'').replace(/\r/g,'').split('\n')){
    const o=l.match(/^\s*\[offset:\s*([+-]?\d+)\s*\]/i);if(o){shift=-o[1]/1000;continue}
    const m=l.match(/^\s*((?:\[\d+:\d{1,2}(?:[.:]\d+)?\]\s*)+)(.*)$/);
    if(!m){const p=l.trim();if(p&&!/^\[[a-z#]+:.*\]$/i.test(p))plain.push({t:null,de:p});continue}
    const de=m[2].replace(/<\d+:\d{1,2}(?:[.:]\d+)?>/g,'').replace(/♪+/g,' ').replace(/\s+/g,' ').trim();
    for(const s of m[1].matchAll(/\[(\d+):(\d{1,2})(?:[.:](\d+))?\]/g))cues.push({t:+s[1]*60+ +s[2]+(s[3]?+('0.'+s[3]):0),de});
  }
  if(!cues.length)return{timed:false,S:plain};
  cues.sort((a,b)=>a.t-b.t);const S=[];
  for(const c of cues){const t=Math.max(0,c.t+shift),p=S[S.length-1];if(!c.de){if(p&&p.e==null)p.e=t;continue}S.push({t,de:c.de})}
  return{timed:true,S};
}
D.lyrics={guess,search,match,get,parse};
})();
