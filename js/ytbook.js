/* ytbook.js — «كتاب يوتيوب»: a YouTube video with its German transcript underneath, sentence by sentence.
   The sentence being spoken is highlighted (and, roughly, the word), and the page follows it. Two modes: «تشغيل»
   (tap a sentence → the video jumps there) and «ترجمة» (tap a word → the dictionary).
   No Gemini (Ammar, 2026-12-21): the transcript comes from, in order, a ready video of the app's library
   (yt/<id>.json, made once), a transcript saved on this device, an older transcript already in the cache, or the
   learner: she pastes YouTube's «Transcript» (with times) or uploads a subtitle file (SRT/VTT). Text without times
   is spread over the video's length. A song brings its words from LRCLIB, line by line with their times (lyrics.js). YouTube does not let a web page read its captions, so it cannot be fetched. */
(()=>{
'use strict';
const D=window.DT,{h,store,toast}=D;
let apiP=null;
const loadAPI=()=>apiP||(apiP=new Promise(res=>{
  if(window.YT&&window.YT.Player)return res(window.YT);
  const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{try{prev&&prev()}catch{}res(window.YT)};
  const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>res(null);document.head.append(s);
  setTimeout(()=>res(window.YT&&window.YT.Player?window.YT:null),15000);
}));

/* ---------- transcript text → [{t,de}] ---------- */
const sec=x=>{const p=x.replace(',','.').split(':').map(Number);return p.reduce((a,b)=>a*60+b,0)};
const NOISE=/^\[[^\]]*\]$|^\((Musik|Music|Applaus|Lachen)[^)]*\)$/i;
/* sound descriptions that auto-captions put inside sentences ([musik], [gelächter], (Applaus), ♪): not spoken text (report mxxf7yht) */
const unnoise=t=>String(t||'').replace(/\[[^\]]{0,40}\]/g,' ').replace(/\((?:Musik|Music|Applaus|Applause|Lachen|Gelächter|Laughter|Räuspern)[^)]{0,30}\)/gi,' ').replace(/♪+/g,' ')
  .replace(/\s+/g,' ').replace(/\s+([,.!?;:…])/g,'$1').trim();
D.ytClean=unnoise;
function parseTx(raw){
  const lines=String(raw||'').replace(/\r/g,'').replace(/^\uFEFF/,'').split('\n').map(x=>x.trim());
  const cues=[];let cur=null;
  for(let i=0;i<lines.length;i++){
    let l=lines[i];if(!l||/^(WEBVTT|NOTE|STYLE|REGION|Kind:|Language:)/.test(l))continue;
    const arrow=l.match(/^((?:\d+:)?\d{1,2}:\d{2}(?:[.,]\d+)?)\s*-->/);if(arrow){cur={t:sec(arrow[1]),de:''};cues.push(cur);continue}
    if(/^\d+$/.test(l)&&/-->/.test(lines[i+1]||''))continue; // SRT number
    const ts=l.match(/^((?:\d+:)?\d{1,2}:\d{2})(?:\s+(.+))?$/);if(ts){cur={t:sec(ts[1]),de:''};cues.push(cur);l=ts[2]||'';if(!l)continue}
    if(/^\d+\s+(Sekunden?|Minuten?|Stunden?|seconds?|minutes?|hours?)\b/i.test(l)||/^\d+\s*(ثانية|ثوانٍ|دقيقة|دقائق|ساعة)/.test(l))continue; // YouTube's spoken-time lines
    /* YouTube's automatic captions (VTT) carry a time before each word: <00:00:01.230><c> Wort</c>. Those times are kept
       per word (w, one per space-separated word of de), so the blue word follows the voice; other lines get none */
    const seg=l.split(/<((?:\d+:)?\d{1,2}:\d{2}[.,]\d+)>/),tok=[],tw=[];
    for(let k=0;k<seg.length;k+=2){const x=unnoise(unent(seg[k].replace(/<[^>]+>/g,'')));if(!x)continue;
      const tm=k?sec(seg[k-1]):(cur&&cur.t);for(const w of x.split(' ')){tok.push(w);tw.push(seg.length>1&&tm!=null?tm:null)}}
    l=tok.join(' ');if(!l||NOISE.test(l))continue;
    if(!cur){cur={t:null,de:'',w:[]};cues.push(cur)}cur.de=cur.de?cur.de+' '+l:l;cur.w=(cur.w||[]).concat(tw);
  }
  /* auto-captions repeat the previous line at the start of the next cue */
  const out=[];for(const c of cues){if(!c.de)continue;const p=out[out.length-1];
    if(p&&c.t!=null&&c.de===p.de)continue;if(p&&c.de.startsWith(p.de+' ')){c.w=c.w&&c.w.slice(nw(p.de));c.de=c.de.slice(p.de.length+1)}out.push(c)}
  const timed=out.some(c=>c.t!=null);
  if(!timed){const txt=out.map(c=>c.de).join(' ');return{timed:false,S:(txt.match(/[^.!?…]+[.!?…]+["“”»«]*|[^.!?…]+$/g)||[]).map(x=>({t:null,de:x.trim()})).filter(x=>x.de)}}
  return{timed:true,S:group(out),cues:out.map(({w,...c})=>c)};
}
const nw=t=>t.split(' ').length;
/* word times only when every word of the sentence has one */
const wOk=x=>{if(x.w&&!(x.w.length===nw(x.de)&&x.w.every(t=>t!=null)))delete x.w;else if(!x.w)delete x.w;return x};
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
const unent=t=>t.replace(/&(#x?[0-9a-f]+|\w+);/gi,(m,e)=>e[0]==='#'?String.fromCodePoint(e[1]==='x'||e[1]==='X'?parseInt(e.slice(2),16):+e.slice(1)):ENT[e.toLowerCase()]||m);
/* timed cues → sentences when the text has punctuation; otherwise short cues are joined to about a line */
function group(out){
  const punct=out.filter(c=>/[.!?…]["“”»]?$/.test(c.de)).length>=out.length*.2;
  const S=[];let acc=null;
  const cw=c=>c.w&&c.w.length?c.w:Array(nw(c.de)).fill(null);
  for(const c of out){if(c.t==null&&acc){acc.de+=' '+c.de;acc.w=acc.w.concat(cw(c));continue}
    if(!acc)acc={t:c.t||0,de:c.de,w:cw(c)};else{acc.de+=' '+c.de;acc.w=acc.w.concat(cw(c))}
    if(punct?/[.!?…]["“”»]?$/.test(acc.de)||acc.de.length>260:acc.de.length>=70){S.push(wOk(acc));acc=null}}
  if(acc)S.push(wOk(acc));
  return S.sort((a,b)=>a.t-b.t);
}
D.ytParse=parseTx;
/* text without times: spread over the video by length */
const spread=(S,dur)=>{const tot=S.reduce((a,x)=>a+x.de.length,0)||1;let c=0;return S.map(x=>{const t=dur*c/tot;c+=x.de.length;return{t,de:x.de}})};

/* ---------- the video's own German subtitles, fetched automatically ----------
   Android app: the phone asks YouTube itself (the native HTTP of Capacitor is not limited like a web page), reads the
   caption list from the video page and downloads the German track (made by people if there is one, else YouTube's
   automatic one). Website: a web page may not read YouTube's captions, so it goes through a transcript service with
   the learner's own free key (Supadata, about 100 videos a month). Unofficial routes: if they fail, pasting stays. */
/* the taught language as YouTube writes it */
const LC=()=>LANG.code==='he'?'iw':LANG.code,isL=c=>String(c||'').split('-')[0]===LC()||String(c||'').split('-')[0]===LANG.code;
const SVC_KEY='dt_txkey_v1';
const POS_KEY='dt_ytpos_v1';
const mmss=t=>{t=Math.max(0,Math.round(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
const nativeHttp=()=>{const C=window.Capacitor;return C&&C.isNativePlatform&&C.isNativePlatform()&&C.Plugins&&C.Plugins.CapacitorHttp||null};
const arrAt=(s,i)=>{let d=0,q=false,e=false;for(let j=i;j<s.length;j++){const c=s[j];if(q){if(e)e=false;else if(c==='\\')e=true;else if(c==='"')q=false;continue}
  if(c==='"')q=true;else if(c==='[')d++;else if(c===']'&&!--d)return s.slice(i,j+1)}return null};
async function viaPhone(vid){
  const http=nativeHttp();if(!http)return null;
  const r=await http.get({url:`https://www.youtube.com/watch?v=${vid}&hl=${LC()}`,headers:{'Accept-Language':LC()+';q=0.9'}});
  const html=typeof r.data==='string'?r.data:'';const k=html.indexOf('"captionTracks":');if(k<0)return null;
  const raw=arrAt(html,html.indexOf('[',k));if(!raw)return null;const tracks=JSON.parse(raw);
  const t=tracks.find(x=>isL(x.languageCode)&&x.kind!=='asr')||tracks.find(x=>isL(x.languageCode));if(!t)return{none:true};
  const v=await http.get({url:t.baseUrl+'&fmt=vtt'});const p=parseTx(typeof v.data==='string'?v.data:'');
  const title=unent((html.match(/<title>([^<]*)<\/title>/)||[])[1]||'').replace(/\s*-\s*YouTube\s*$/,'');
  return p.S.length>1?{S:p.S,cues:p.cues,title,auto:t.kind==='asr'}:null;
}
async function viaService(vid){
  const key=store.get(SVC_KEY,'');if(!key)return null;
  const api='https://api.supadata.ai/v1/transcript',hd={headers:{'x-api-key':key}};
  let r=await fetch(`${api}?url=${encodeURIComponent('https://www.youtube.com/watch?v='+vid)}&lang=${LC()}`,hd);
  if(r.status===401||r.status===403)throw new Error('مفتاح خدمة الترجمات غير صالح.');
  if(r.status===429)throw new Error('انتهى رصيد خدمة الترجمات لهذا الشهر.');
  if(!r.ok)return null;let j=await r.json();
  if(j&&j.jobId&&!Array.isArray(j.content)){const id=j.jobId;j=null; // long videos: the service works on it, ask again
    for(let n=0;n<40;n++){await new Promise(x=>setTimeout(x,1500));r=await fetch(`${api}/${id}`,hd);if(!r.ok)return null;const x=await r.json();
      if(x.status==='failed')return null;if(x.status==='completed'||Array.isArray(x.content)){j=x;break}}}
  if(!j||!Array.isArray(j.content)||(j.lang&&!isL(j.lang)))return null;
  const cues=j.content.map(c=>({t:(+c.offset||0)/1000,de:unnoise(unent(String(c.text||'')))})).filter(c=>c.de&&!NOISE.test(c.de)),S=group(cues.map(c=>({...c})));
  return S.length>1?{S,cues,title:''}:null;
}

/* the same from ClearCaption (clearcap.js), when that is the token she has */
async function viaClear(vid){
  const r=await D.clearCap.get(vid,null);if(!r||r.none)return r;if(r.lang&&!isL(r.lang))return{none:true};
  const cues=r.segs.map(c=>({t:c.t,de:unnoise(unent(c.x))})).filter(c=>c.de&&!NOISE.test(c.de)),S=group(cues.map(c=>({...c})));
  return S.length>1?{S,cues,title:r.title,auto:r.auto}:null;
}

/* the app's ready videos (made once, shipped) and transcripts made earlier (kept in the cache) */
const ready=vid=>fetch('yt/'+vid+'.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
async function older(vid){
  if(!D.shared)return null;const S=[];let title='';
  for(let k=0;k<40;k++){let r=null;try{r=await D.shared.cached('video',`${vid}|${k}`,'-',async()=>{throw{code:'nogen'}},{title:''})}catch{}
    if(!r)break;title=title||r.title||'';S.push(...(r.sentences||[]));if(r.end)break}
  return S.length?{title,S:S.sort((a,b)=>a.t-b.t)}:null;
}

/* the video can't play here (its owner forbids it): a clock with the player's methods takes its place, so the text still
   runs while the song or video plays elsewhere (YouTube, a music app, another device) (Ammar, 2026-12-22) */
const stopwatch=(onState,len)=>{let at=0,t0=0,on=false;const now=()=>on?at+(performance.now()-t0)/1000:at;
  const set=(t,run)=>{at=Math.max(0,t);t0=performance.now();if(run!==on){on=run;onState(on?1:2)}};
  return{clock:true,getCurrentTime:()=>{const t=now(),d=len();if(on&&d&&t>d)set(d,false);return t},getDuration:len,getPlayerState:()=>on?1:2,seekTo:t=>set(t,on),playVideo:()=>set(now(),true),pauseVideo:()=>set(now(),false)}};

/* area: where to render; meta: {id,title,url,yt}; back(): leave; setTitle(t); toLesson(text) */
D.ytBook=(area,meta,{back,setTitle,toLesson,loadTx,saveTx,song,songName,other}={})=>{
  const vid=meta.yt,url='https://www.youtube.com/watch?v='+vid;
  let player=null,dur=0,S=[],raw=null,curI=-1;
  const pid='ytp-'+meta.id+'-'+Date.now().toString(36);
  const title=h('h3',{class:'de',lang:'de',dir:'auto',style:'margin:0',text:meta.title||'YouTube'});
  /* the video's own title becomes the book's title while it has none (Ammar, 2026-12-21); a title she set stays */
  const useTitle=t=>{t=String(t||'').trim();if(!t||(meta.title&&meta.title!=='YouTube'))return;meta.title=t;title.textContent=t;setTitle&&setTitle(t)};
  const playerTitle=()=>{try{useTitle(player&&player.getVideoData&&player.getVideoData().title)}catch{}};
  const syncBox=h('div',{class:'ytb-sync',hidden:true});let sync=null;
  const holder=h('div',{class:'ytb-player'},h('div',{id:pid}));
  const ctl=h('div',{class:'readbar ytb-ctl',role:'group',hidden:true});
  const txt=h('div',{class:'ytb-text text de',lang:'de',dir:'ltr'});
  /* the drum (Ammar, 2026-12-21): the whole text is loaded, but only the sentence being said sits in the middle,
     what was said curves away above it and what comes next below; swipe or scroll it to look back, tap to jump */
  const drum=h('div',{class:'ytb-drum'},txt);
  let view=-1,browseT=0,lit=new Set(),tr=null; // tr: the translations under the sentences (paratr.js)
  /* p: a sentence index, fractional while the video plays (3.4 = 40% of the way from sentence 3 to 4), so the drum
     turns continuously with the video; anim: glide there (a jump, a tap, a swipe) instead of following frame by frame */
  function spin(p,anim=true){
    if(!S.length||drum.classList.contains('full'))return;p=Math.max(0,Math.min(S.length-1,p));view=p;
    const i=Math.floor(p),f=p-i,now=new Set(),k=D.drumK?D.drumK():1.2,R=4.6*k,n=Math.ceil(R)+1;drum.classList.toggle('live',!anim);
    /* k (Settings «كمية النص على الأسطوانة»): a taller drum holds more rows, each tilted less, so the curve keeps its shape */
    for(let j=Math.max(0,i-n);j<=Math.min(S.length-1,i+n+1);j++){const d=j-p,a=Math.abs(d);if(a>R)continue;const el=txt.children[j];if(!el)continue;now.add(j);
      el.classList.toggle('mid',a<.5);el.style.cssText=`visibility:visible;transform:rotateX(${(-d*17/k).toFixed(2)}deg);opacity:${Math.max(.12,1-a*.25/k).toFixed(3)}`}
    for(const j of lit)if(!now.has(j)){const el=txt.children[j];if(el){el.style.cssText='';el.classList.remove('mid')}}lit=now;
    const c=j=>{const e=txt.children[j];return e.offsetTop+e.offsetHeight/2};
    const y=c(i)+(f&&i+1<S.length?(c(i+1)-c(i))*f:0);
    if(tr)tr.want(Math.round(p));
    txt.style.transform=`translateY(${Math.round(drum.clientHeight/2-y)}px)`;
  }
  /* browsing (report mxxm5cka): the text follows the finger, a quick swipe carries on over several sentences, and it stays
     where she left it, with «عودي إلى ما يُقال الآن», instead of jumping back to the video by itself after 5 s */
  const nowBtn=h('button',{class:'mini ytb-follow',type:'button',hidden:true,text:'عودي إلى ما يُقال الآن',onclick:()=>following()});
  const following=()=>{browseT=0;nowBtn.hidden=true;lastT=-1};
  const browsing=()=>{browseT=Infinity;nowBtn.hidden=!(S.length&&S[0].t!=null)};
  const browse=k=>{browsing();spin(Math.round(view)+k)};
  drum.addEventListener('wheel',e=>{if(drum.classList.contains('full'))return;e.preventDefault();browse(e.deltaY>0?1:-1)},{passive:false});
  let tch=null;
  const rowH=()=>{const el=txt.children[Math.round(Math.max(0,view))];return Math.max(28,el?el.offsetHeight:48)};
  drum.addEventListener('touchstart',e=>{if(drum.classList.contains('full')||e.touches.length>1){tch=null;return}const y=e.touches[0].clientY;tch={y0:y,p0:Math.max(0,view),moved:false,y,t:performance.now(),v:0,rh:rowH()}},{passive:true});
  drum.addEventListener('touchmove',e=>{if(!tch)return;const y=e.touches[0].clientY,now=performance.now(),dy=y-tch.y0;
    if(!tch.moved&&Math.abs(dy)<8)return;if(!tch.moved){tch.moved=true;browsing()}e.preventDefault();
    const dt=now-tch.t;if(dt>0)tch.v=.7*((y-tch.y)/dt)+.3*tch.v;tch.y=y;tch.t=now;
    spin(tch.p0-dy/tch.rh,false)},{passive:false});
  drum.addEventListener('touchend',()=>{if(!tch)return;const c=tch;tch=null;if(!c.moved)return;
    const v=performance.now()-c.t>120?0:c.v; // a finger that stopped before lifting: no fling
    spin(Math.round(view-v*320/c.rh),true)},{passive:true});
  drum.addEventListener('touchcancel',()=>{tch=null},{passive:true});
  const status=h('div',{class:'why ytb-st'});
  const hint=h('p',{class:'hint'});
  const endOf=i=>{const x=S[i],n=S[i+1]&&S[i+1].t;return x.e!=null&&x.e>x.t?(n?Math.min(n,x.e):x.e):n||x.t+Math.max(2,x.de.length/14)};
  const addBox=h('div',{class:'task-card ytb-add',hidden:true});
  const change=h('button',{type:'button',text:'غيّري النص',hidden:true,onclick:()=>{showAdd(true)}});
  const lyrBox=h('div',{class:'task-card ytb-lyr',hidden:true});
  const lyrBtn=h('button',{type:'button',text:'كلمات أغنية',hidden:!D.lyrics,onclick:()=>showLyrics()});
  /* the app's owner adds a video to «فيديوهات جاهزة» (needs the GitHub token of «استوديو الأصوات»; shown with it or in ?dev) */
  const canLib=()=>!!(D.ghCommit&&(D.ghToken()||document.body.classList.contains('dev')));
  const libBox=h('div',{class:'task-card ytb-lib',hidden:true});
  /* a song goes into yt/songs.json («أغانٍ مختارة»): the number of its LRCLIB entry and the times, never the words, which are
     the songwriters'; everyone's device fetches them itself (Ammar, 2026-12-22) */
  const isSong=()=>!!(raw&&raw.lrc),libFile=()=>isSong()?'yt/songs.json':'yt/index.json';
  const libBtn=h('button',{type:'button',text:'أضيفي إلى المكتبة',hidden:true,onclick:()=>{libBox.hidden?libForm():libBox.hidden=true}});
  /* already in «فيديوهات جاهزة»? then the menu offers to update it instead of adding it again */
  const inLib=()=>fetch(libFile(),{cache:'no-cache'}).then(r=>r.ok?r.json():[]).then(a=>a.some(x=>x.id===vid)).catch(()=>false);
  function libForm(){
    const sg=isSong();if(sg&&raw.untimed){toast('هذه الكلمات بلا توقيت. زامنيها أولاً ثم أضيفيها.');return}
    const ti=h('input',{type:'text',dir:'auto',value:sg?[raw.lrc.artist,raw.lrc.track].filter(Boolean).join(' – '):meta.title&&meta.title!=='YouTube'?meta.title:'','aria-label':sg?'عنوان الأغنية':'عنوان الفيديو'});
    const lv=h('select',{'aria-label':'المستوى'},D.LV.map(l=>h('option',{value:l,text:l})));lv.value=D.skillLevel('listen');
    const ab=h('input',{type:'text',dir:'rtl',placeholder:sg?'عن ماذا تتكلّم الأغنية؟ (اختياري)':'عن ماذا يتكلّم الفيديو؟ (اختياري)','aria-label':'وصف قصير'});
    const tok=D.ghToken()?null:h('input',{type:'password',dir:'ltr',autocomplete:'off',placeholder:'github_pat_…','aria-label':'رمز GitHub'});
    const st=h('p',{class:'hint',role:'status'});
    const go=h('button',{class:'btn',type:'button',text:'ارفعي إلى المكتبة',onclick:async()=>{
      const t=ti.value.trim();if(!t){toast(sg?'اكتبي عنوان الأغنية':'اكتبي عنوان الفيديو');ti.focus();return}if(tok&&!tok.value.trim()){toast('أضيفي رمز GitHub');tok.focus();return}
      const list=raw&&raw.untimed&&!dur?null:S;if(!list||!list.length||list[0].t==null){toast('انتظري حتى يعمل الفيديو ليُحسب توقيت النص');return}
      go.disabled=true;st.textContent='أرفع…';
      const mins=Math.max(1,Math.round((dur||list[list.length-1].t+5)/60));
      const entry={id:vid,title:t,level:lv.value,min:mins,about_ar:ab.value.trim()};
      const put=old=>{let a=[];try{a=JSON.parse(old||'[]')}catch{}a=a.filter(x=>x.id!==vid);a.push(entry);return JSON.stringify(a,null,1)+'\n'};
      if(sg){const{id,shift,times,track,artist}=raw.lrc;entry.lrc={id,shift:shift||0,track,artist,...(times?{times}:{})}}
      try{await D.ghCommit(sg?[{path:'yt/songs.json',update:put}]:[{path:`yt/${vid}.json`,content:JSON.stringify({id:vid,title:t,level:lv.value,sentences:list.map(x=>({t:Math.round(x.t*10)/10,de:x.de}))},null,1)+'\n'},
          {path:'yt/index.json',update:put}],
          sg?`Add song: ${t} (${lv.value})\n\nAdded in the app (تعلّمي مع أغنية): entry number and times, no words.`:`Add YouTube book video: ${t} (${lv.value})\n\nAdded in the app (كتاب يوتيوب).`,tok&&tok.value.trim());
        meta.title=t;title.textContent=t;setTitle&&setTitle(t);libBox.hidden=true;libBtn.textContent='حدّثي نسخة المكتبة ✓';toast(sg?'أُضيفت الأغنية إلى «أغانٍ مختارة» ✓ تظهر للجميع خلال دقيقة أو دقيقتين':'أُضيف الفيديو إلى المكتبة ✓ يظهر للجميع خلال دقيقة أو دقيقتين')}
      catch(e){st.textContent=e.message||String(e);go.disabled=false}}});
    libBox.replaceChildren(h('h3',{text:sg?(/✓/.test(libBtn.textContent)?'حدّثي الأغنية في «أغانٍ مختارة»':'أضيفي الأغنية إلى «أغانٍ مختارة»'):/✓/.test(libBtn.textContent)?'حدّثي الفيديو في «فيديوهات جاهزة»':'أضيفي الفيديو إلى «فيديوهات جاهزة»',style:'margin:0 0 6px'}),
      sg?h('p',{class:'why',style:'margin:0 0 6px',text:'يُنشر رقم الأغنية وتوقيتها فقط. الكلمات يجلبها جهاز كل مستخدم من LRCLIB.'}):null,
      h('label',{class:'f'},'العنوان',ti),h('label',{class:'f'},'المستوى',lv),h('label',{class:'f'},'وصف قصير',ab),tok?h('label',{class:'f'},'رمز GitHub (مثل استوديو الأصوات)',tok):null,
      h('div',{class:'acts'},go,h('button',{class:'mini',type:'button',text:'إلغاء',onclick:()=>{libBox.hidden=true}})),st);
    libBox.hidden=false;libBox.scrollIntoView({block:'nearest',behavior:'smooth'});
  }
  const lessonBtn=toLesson?h('button',{type:'button',text:'حوّليه إلى درس',onclick:()=>{if(!S.length){toast('أضيفي النص أولاً');return}toLesson(S.map(x=>x.de).join(' '))}}):null;
  /* ClearCaption, a trial (Ammar, 2026-12-24): ?dev only */
  const ccapBtn=!song&&store.get('dt_dev_v1',0)&&D.paraTr.avail()?h('button',{type:'button',text:'ترجمة كاملة بـClearCaption',onclick:()=>{if(!S.length||raw&&raw.lrc){toast('أضيفي النص أولاً');return}showClear()}}):null;
  const ccapSt=h('p',{class:'hint',role:'status',style:'margin:6px 0 0'});
  async function clearTr(){
    const lines=S.map(x=>x.de);ccapSt.textContent='تترجم ClearCaption الفيديو كاملاً. قد يستغرق ذلك بضع دقائق…';
    try{
      const r=await D.clearCap.get(vid,D.paraTr.lang());
      const cost=r&&r.cost?' · '+r.cost.toFixed(3)+' $':'';
      if(!r||r.none||!r.tr)throw Object.assign(new Error(r&&r.none?'هذا الفيديو بلا ترجمة (CC).':'لم ترسل ClearCaption ترجمة لهذا الفيديو.'),{shown:true});
      const a=D.clearCap.align(lines,r);if(a.hit<.6)throw Object.assign(new Error('ترجمة ClearCaption لا تطابق نص هذا الفيديو.'),{shown:true});
      ccapSt.replaceChildren(h('span',{text:r.source==='youtube'?'✓ الترجمة من يوتيوب نفسه':'✓ ترجمة آلية من ClearCaption'}),h('br'),h('bdi',{dir:'ltr',text:`${a.m.size}/${new Set(lines).size} · ${r.secs} s${cost}`}));
      return{m:a.m};
    }catch(e){ccapSt.textContent=e.shown?e.message:'تعذّرت الترجمة.';if(ccapBox.hidden)toast(ccapSt.textContent);throw e}
  }
  const ccapBox=h('div',{class:'task-card ytb-add',hidden:true});
  function showClear(){
    const k=h('input',{type:'password',dir:'ltr',autocomplete:'off',placeholder:'apify_api_…','aria-label':'رمز Apify',value:D.clearCap.key()});
    const go=h('button',{class:'btn',type:'button',text:'احفظي وترجمي',onclick:async()=>{
      const v=k.value.trim();if(!v){k.focus();return}D.clearCap.setKey(v);go.disabled=true;const at=tr;
      try{const r=await clearTr();if(at&&at===tr){await at.fill(r.m);D.paraTr.on('read_'+meta.id)}}catch(e){console.warn('ClearCaption',e)}finally{go.disabled=false}}});
    ccapBox.replaceChildren(h('h3',{text:'ترجمة كاملة بـClearCaption',style:'margin:0 0 4px'}),
      h('p',{class:'why',style:'margin:0 0 6px',text:'تترجم الفيديو كله بطلب واحد دون رصيد Gemini، وتأخذ مكان الترجمة الموجودة.'}),
      h('p',{class:'why',style:'margin:0 0 6px'},h('span',{text:'انسخي الرمز (API token) من حسابكِ المجاني في Apify والصقيه هنا. يبقى على هذا الجهاز فقط:'}),' ',h('a',{href:'https://console.apify.com/settings/integrations',target:'_blank',rel:'noopener',text:'Apify'})),
      k,h('div',{class:'acts'},go,D.clearCap.has()?h('button',{class:'btn ghost',type:'button',text:'احذفي الرمز',onclick:()=>{D.clearCap.setKey('');ccapBox.hidden=true;toast('حُذف الرمز من هذا الجهاز ✓')}}):null,
        h('button',{class:'mini',type:'button',text:'إغلاق',onclick:()=>{ccapBox.hidden=true}})),ccapSt);
    ccapBox.hidden=false;ccapBox.scrollIntoView({block:'nearest',behavior:'smooth'});
  }
  /* the rarely needed actions wait behind «⋯» (Ammar, 2026-12-21) */
  const more=h('details',{class:'ytb-more'},h('summary',{'aria-label':'خيارات أخرى',title:'خيارات أخرى',text:'⋯'}),
    h('div',{class:'ytb-menu',onclick:e=>{if(e.target.closest('a,button'))e.currentTarget.parentNode.open=false}},
      h('a',{href:url,target:'_blank',rel:'noopener',text:'افتحي في YouTube'}),
      D.shareBtn?D.shareBtn(()=>S.length?{title:meta.title,video:{vid,title:meta.title&&meta.title!=='YouTube'?meta.title:'',...(raw&&raw.lrc?{S:[],lrc:raw.lrc}:{S:raw?raw.S:S,untimed:!!(raw&&raw.untimed)}),inLib:isSong()?false:inLib()}}:(toast('أضيفي النص أولاً'),null),{cls:'ytb-share'}):null,
      lessonBtn,lyrBtn,change,libBtn,ccapBtn,drumSel()));
  /* «كمية النص» here too (Ammar, 2026-12-21), the same setting as in Settings; the drum re-centres at once */
  function drumSel(){if(!D.drumSet)return null;const N=['أقل','عادية','أكثر','أكثر بكثير'];
    const sel=h('select',{onchange:()=>{D.drumSet(sel.value);requestAnimationFrame(()=>spin(view<0?0:view,false))}},D.DRK.map((k,i)=>h('option',{value:String(k),text:N[i]})));sel.value=String(D.drumK());
    queueMicrotask(()=>more.addEventListener('toggle',()=>{if(more.open)sel.value=String(D.drumK())}));
    return h('label',{class:'ytb-drk'},h('span',{text:'كمية النص'}),sel)}
  document.addEventListener('click',e=>{if(more.open&&!more.contains(e.target))more.open=false});
  /* its own back button only where the app's bar is hidden: the phone held sideways */
  const bk=back?h('button',{class:'ytb-back',type:'button','aria-label':'رجوع',title:'رجوع',onclick:()=>D.back()},document.querySelector('#backbtn svg').cloneNode(true)):null;
  area.replaceChildren(
    h('div',{class:'reader ytbook'},h('div',{class:'ytb-head'},bk,title,D.paraTr.allBtn('read_'+meta.id),more),
      libBox,ccapBox,h('div',{class:'ytb-top'},holder,ctl,syncBox),addBox,lyrBox,hint,h('div',{class:'ytb-dwrap'},drum,nowBtn),status));
  hint.textContent='اضغطي على أي كلمة لترين معناها، وعلى النقطة بجانب الجملة ليذهب الفيديو إليها.';

  /* each sentence: a dot on the vertical rail (tap → the video goes there) and its text (tap a word → the dictionary) */
  const row=(x,i)=>h('div',{class:'yts','data-i':String(i)},h('button',{class:'ytb-dot',type:'button','aria-label':'اذهبي إلى هذه الجملة'}),h('span',{class:'ytt',text:x.de}),D.paraTr.rowBtn());
  function show(list,{untimed=false,lrc=null}={}){
    /* also cleans texts saved before the filter existed */
    list=list.map(x=>{const de=unnoise(x.de),y={...x,de};if(y.w&&!(Array.isArray(y.w)&&y.w.length===nw(de)))delete y.w;return y}).filter(x=>x.de);
    /* her own times (tapped along, see startSync) take the place of the entry's */
    if(lrc&&lrc.times&&lrc.times.length===list.length){list=retimed(list,lrc.times);untimed=false}
    browseT=0;nowBtn.hidden=true;
    endSync();raw={untimed,S:list,lrc};txt.classList.toggle('lyr',!!lrc);S=untimed?(dur?spread(list,dur):list.map(x=>({...x,t:null}))):list.map(x=>({...x}));curI=-1;
    if(lrc&&!untimed)retime();
    view=-1;lit=new Set();txt.replaceChildren(...S.map(row));
    tr=D.paraTr.avail()?D.paraTr.attach(txt,S.map((x,i)=>({t:x.de,el:txt.children[i],btn:txt.children[i].querySelector('.ptb')})),{key:'read_'+meta.id,byHash:!!lrc,share:song||lrc?null:{src:url,at:()=>drum.parentNode},moved:()=>{if(view>=0)spin(view,false)},whole:!song&&!lrc&&D.clearCap.has()?()=>clearTr().then(r=>r.m):null}):null;
    requestAnimationFrame(()=>spin(0,false));addBox.hidden=lyrBox.hidden=true;change.hidden=false;libBtn.hidden=!canLib()||(song&&!lrc);libBox.hidden=true;if(lessonBtn)lessonBtn.hidden=!!lrc;if(!libBtn.hidden)inLib().then(y=>{libBtn.textContent=y?'حدّثي نسخة المكتبة ✓':'أضيفي إلى المكتبة'});hint.hidden=false;
    status.textContent=untimed?'النص بلا توقيت: وزّعتُه على طول الفيديو، فقد يسبق التمييز الكلام أو يتأخر عنه قليلاً.':'';if(untimed&&!lrc)status.append(' ',syncBtn());
    if(lrc)lyrStatus();
    if(player&&player.clock)clockUI();
  }
  /* ---------- tap along: she plays the song and taps as each line begins; the times are hers from then on, so any
     recording fits (Ammar, 2026-12-22). Works for a text without times too. ---------- */
  const retimed=(list,T)=>list.map((x,i)=>{const y={...x,t:T[i]};if(x.e!=null&&x.t!=null)y.e=x.e+T[i]-x.t;else delete y.e;return y});
  const endSync=()=>{if(!sync)return;sync=null;syncBox.hidden=true;drum.classList.remove('syncing');lastT=-1};
  function startSync(){
    if(!S.length||!player||!player.seekTo){toast('انتظري حتى يجهز الفيديو');return}
    sync={T:[]};lyrBox.hidden=true;following();drum.classList.add('syncing');try{CSS.highlights&&CSS.highlights.delete('dt-word')}catch{}
    const now=h('button',{class:'btn ytb-now',type:'button',text:'الآن!',onclick:()=>{
      if(!sync)return;const p=sync.T[sync.T.length-1]||0;sync.T.push(Math.max(p+.1,(+player.getCurrentTime()||0)-.2)); // a finger is about 0.2 s late
      sync.T.length>=S.length?saveSync():mark()}});
    const back=h('button',{class:'mini',type:'button',text:'السطر السابق',onclick:()=>{if(!sync||!sync.T.length)return;const t=sync.T.pop();player.seekTo(Math.max(0,t-3),true);player.playVideo();mark()}});
    const done=h('button',{class:'mini',type:'button',text:'احفظي',onclick:()=>saveSync()});
    const line=h('p',{class:'de ytb-next',lang:'de',dir:'auto'});
    const mark=()=>{const i=sync.T.length;line.textContent=S[i].de;paint(i);spin(i);back.disabled=done.disabled=!i};
    syncBox.replaceChildren(h('p',{class:'why',text:'اضغطي «الآن!» لحظة بدء غناء السطر المميَّز. يكفي بضعة أسطر ثم «احفظي»، فتُزاح البقية معها.'}),line,now,
      h('div',{class:'acts'},back,done,h('button',{class:'mini',type:'button',text:'إلغاء',onclick:()=>{endSync();curI=-1}})));
    syncBox.hidden=false;mark();player.seekTo(0,true);player.playVideo();
  }
  function saveSync(){
    if(!sync||!sync.T.length)return;const T=sync.T.slice(),n=T.length,L=raw.lrc,old=raw.S;
    if(raw.untimed){ // the rest: as fast as the tapped lines, by their length, but not past the end
      const len=k=>old[k].de.length+8;let sum=0;for(let k=0;k<n-1;k++)sum+=len(k);
      let rest=0;for(let k=n-1;k<old.length;k++)rest+=len(k);const room=dur?Math.max(1,dur-T[n-1]-3):1e9;
      const v=Math.min(n>2?(T[n-1]-T[0])/sum:.09,room/rest);for(let k=n;k<old.length;k++)T.push(T[k-1]+len(k-1)*v)}
    else{const d=T[n-1]-old[n-1].t;for(let k=n;k<old.length;k++)T.push(Math.max(T[k-1]+.1,old[k].t+d))}
    const R=T.map(t=>Math.round(t*10)/10);
    if(L){const lrc={...L,shift:0,times:R};show(old,{untimed:raw.untimed,lrc});saveTx&&saveTx({lrc})}
    else{const list=retimed(old,R);show(list);saveTx&&saveTx({S:list,untimed:false})}
    toast('حُفظ توقيتكِ ✓');
  }
  /* ---------- a song's words (lyrics.js). Only {id,shift} is kept: the words are fetched again at each opening,
     and they go neither into the library, nor into a shared link, nor into a lesson ---------- */
  const retime=()=>raw.S.forEach((x,i)=>{const d=raw.lrc.shift||0;S[i].t=Math.max(0,x.t+d);if(x.e!=null)S[i].e=x.e+d});
  /* ---------- times from the video's subtitles (CC) ---------- */
  const dropText=()=>{S=[];tr=null;raw=null;curI=-1;lit=new Set();txt.replaceChildren();status.textContent='';lessonBtn&&(lessonBtn.hidden=false);change.hidden=true};
  /* which subtitles the video has, as the player tells it (free): true/false for the taught language, null = unknown */
  async function hasCC(){
    if(!player||player.clock||!player.loadModule||!player.getOption)return null;
    try{player.loadModule('captions')}catch{return null}
    for(let n=0;n<8;n++){try{const a=player.getOption('captions','tracklist');if(a&&a.length)return a.some(t=>isL(t.languageCode))}catch{}await new Promise(r=>setTimeout(r,250))}
    return null;
  }
  let ccP=null;
  const canCC=()=>!!(nativeHttp()||store.get(SVC_KEY,''));
  const ccCues=()=>ccP||(ccP=(async()=>{if(!canCC()||await hasCC()===false)return null;const r=nativeHttp()?await viaPhone(vid):await viaService(vid);return r&&r.cues&&r.cues.length>1?r:null})().catch(e=>{ccP=null;console.warn('cc',e);return null}));
  /* the lines on screen take the subtitles' times; false (nothing changed) when fewer than half of them are found there */
  function ccSync(cc,say){
    const r=D.lyrics.align(raw.S,cc.cues);if(!r.T||r.hit<Math.max(2,raw.S.length*.5))return false;
    const old=raw.S,L=raw.lrc;
    if(L){const lrc={...L,shift:0,times:r.T};show(old,{untimed:raw.untimed,lrc});saveTx&&saveTx({lrc})}
    else{const list=retimed(old,r.T);show(list);saveTx&&saveTx({S:list,untimed:false})}
    if(say)toast(`طابقتُ ${r.hit} من ${old.length} سطراً مع ترجمة الفيديو ✓`);
    return true;
  }
  async function ccStart(){
    if(canCC()){status.prepend(h('div',{class:'typing',text:'أجلب ترجمة الفيديو…'}));const cc=await ccCues();const w=status.querySelector('.typing');if(w)w.remove();
      if(cc){if(!ccSync(cc,true))toast('ترجمة هذا الفيديو لا تطابق الكلمات');return}}
    if(await hasCC()===false){toast('هذا الفيديو بلا ترجمة CC بهذه اللغة. جرّبي «زامني بنفسكِ».');return}
    const ta=h('textarea',{rows:'5',dir:'ltr',placeholder:LANG.P.transcriptExample,'aria-label':'ترجمة الفيديو'});
    const use=()=>{const r=parseTx(ta.value);if(!r.timed||!r.cues||r.cues.length<2){toast('لم أجد توقيتات في هذا النص');ta.focus();return}if(ccSync(r,true))lyrBox.hidden=true;else toast('ترجمة هذا الفيديو لا تطابق الكلمات')};
    const file=h('input',{type:'file',accept:'.srt,.vtt,.txt,.sbv,text/vtt,text/plain',hidden:true,onchange:async()=>{const f=file.files[0];if(f){ta.value=await f.text();use()}}});
    const key=nativeHttp()?null:h('input',{type:'password',dir:'ltr',autocomplete:'off',placeholder:'sd_…','aria-label':'مفتاح Supadata',value:store.get(SVC_KEY,'')});
    lyrBox.replaceChildren(h('h3',{text:'زامني من ترجمة الفيديو (CC)',style:'margin:0 0 4px'}),
      h('p',{class:'why',style:'margin:0 0 6px',text:'يوتيوب لا يعطي الموقع ملف الترجمة مباشرة. حمّليه من downsub.com واختاريه هنا، فتأخذ الكلمات توقيته:'}),
      h('div',{class:'acts'},h('a',{class:'mini',href:'https://downsub.com/?url='+encodeURIComponent(url),target:'_blank',rel:'noopener',text:'downsub.com'}),h('button',{class:'btn',type:'button',text:'اختاري ملف الترجمة',onclick:()=>file.click()})),
      h('details',{},h('summary',{text:'أو الصقي الترجمة مع التوقيتات'}),ta,h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:'زامني',onclick:use}))),
      key?h('details',{},h('summary',{text:'أو اجعليه يُجلب تلقائياً في كل فيديو'}),h('p',{class:'why',style:'margin:4px 0'},h('span',{text:'بمفتاح مجاني من خدمة'}),' ',h('a',{href:'https://supadata.ai',target:'_blank',rel:'noopener',text:'Supadata'})),
        h('div',{class:'acts'},key,h('button',{class:'btn ghost',type:'button',text:'احفظي واجلبي',onclick:()=>{const v=key.value.trim();if(!v){key.focus();return}store.set(SVC_KEY,v);ccP=null;lyrBox.hidden=true;ccStart()}}))):null,
      h('div',{class:'acts'},h('button',{class:'mini',type:'button',text:'إلغاء',onclick:()=>{lyrBox.hidden=true}})),file);
    lyrBox.hidden=false;lyrBox.scrollIntoView({block:'nearest',behavior:'smooth'});
  }
  const ccBtn=()=>h('button',{class:'mini',type:'button',text:'زامني من CC',onclick:ccStart});
  const syncBtn=()=>h('button',{class:'mini',type:'button',text:'زامني بنفسكِ',onclick:startSync});
  function lyrStatus(){
    const L=raw.lrc,val=h('b',{dir:'ltr'});
    const put=()=>{const v=L.shift||0;val.textContent=(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1)};put();
    const move=d=>{L.shift=Math.max(-120,Math.min(120,Math.round(((L.shift||0)+d)*10)/10));retime();following();put();saveTx&&saveTx({lrc:L})};
    status.replaceChildren(h('div',{class:'ytb-src'},h('span',{text:'كلمات الأغنية:'}),' ',h('bdi',{dir:'auto',text:[L.track,L.artist].filter(Boolean).join(' – ')}),' (',h('a',{href:'https://lrclib.net',target:'_blank',rel:'noopener',text:'LRCLIB'}),')'),
      raw.untimed?h('div',{},h('span',{text:'هذه الكلمات بلا توقيت: وزّعتُها على طول الأغنية.'}),' ',ccBtn(),' ',syncBtn()):h('div',{class:'ytb-shift',role:'group','aria-label':'توقيت الكلمات'},
        h('button',{class:'mini',type:'button',text:'قدّمي ½ ث',onclick:()=>move(-.5)}),val,h('button',{class:'mini',type:'button',text:'أخّري ½ ث',onclick:()=>move(.5)}),ccBtn(),syncBtn(),h('button',{class:'mini ytb-other',type:'button',text:'كلمات أخرى',onclick:()=>showLyrics()})));
  }
  function useLyrics(x,{shift=0,times=null}={}){
    const r=D.lyrics.parse(x.raw);if(r.S.length<2)return false;const lrc={id:x.id,shift,track:x.track,artist:x.artist,...(times?{times}:{})};
    show(r.S,{untimed:!r.timed,lrc});if(saveTx)saveTx({lrc},r.S);if(player&&player.clock)useTitle([x.artist,x.track].filter(Boolean).join(' – '));return true;
  }
  /* what the player says about the video; null when it does not load (or takes too long) */
  const about=async(tries=32)=>{for(let n=0;n<tries&&txt.isConnected&&!(player&&player.clock);n++){try{const v=player&&player.getVideoData&&player.getVideoData(),d=player&&player.getDuration&&player.getDuration();if(v&&v.title&&d)return{title:v.title,channel:v.author||'',dur:d}}catch{}await new Promise(r=>setTimeout(r,250))}return null};
  /* a video whose title names a song: its words by themselves, only when song, artist and length all fit */
  async function autoLyrics(){
    if(!D.lyrics)return false;const v=await about();if(!v)return false;
    try{let x=await D.lyrics.match(v);
      /* the video's own subtitles know its times best; without the right recording's times they carry the words of any other */
      const cc=(x||song||D.lyrics.guess(v.title,v.channel).sure)&&v.dur<900?await ccCues():null;
      if(S.length||!txt.isConnected)return true;
      if(cc){const y=x||await D.lyrics.same(v).catch(()=>null);if(S.length)return true;if(y&&useLyrics(y)){if(ccSync(cc)||x)return true;dropText()}
        if(song){show(cc.S);saveTx&&saveTx({S:cc.S});return true}}
      return!!x&&!S.length&&useLyrics(x)}catch(e){console.warn('lyrics',e);return false}
  }
  async function reLyrics(L){
    status.replaceChildren(h('div',{class:'typing',text:'أجلب كلمات الأغنية…'}));
    let x=null,off=false;try{x=await D.lyrics.get(L.id)}catch{off=true}
    if(!txt.isConnected||S.length)return;
    if(x&&useLyrics(x,{shift:+L.shift||0,times:Array.isArray(L.times)?L.times:null}))return;
    if(off){status.replaceChildren(h('span',{text:'تعذّر جلب كلمات الأغنية. تحققي من الاتصال.'}),' ',h('button',{class:'mini',type:'button',text:'أعيدي المحاولة',onclick:()=>reLyrics(L)}));return}
    status.textContent='';showLyrics();
  }
  /* choose the song by hand */
  async function showLyrics(){
    const v=await about(player?8:1)||{title:(meta.title==='YouTube'?'':meta.title)||songName||'',channel:'',dur:0};
    const g=D.lyrics.guess(v.title,v.channel);
    const q=h('input',{type:'text',enterkeyhint:'search',dir:'auto',value:[g.artist,g.track].filter(Boolean).join(' '),placeholder:'اسم الأغنية والمغنّي','aria-label':'اسم الأغنية والمغنّي',onkeydown:e=>{if(e.key==='Enter'){e.preventDefault();find()}}});
    const out=h('div',{class:'ytb-hits',role:'status'});let run=0;
    const find=async()=>{const t=q.value.trim();if(!t){q.focus();return}const me=++run;
      out.replaceChildren(h('div',{class:'typing',text:'أبحث عن الكلمات…'}));
      let xs;try{xs=await D.lyrics.search(t,v.dur)}catch{if(me===run)out.replaceChildren(h('p',{class:'why',text:'تعذّر البحث. تحققي من الاتصال وجرّبي مرة أخرى.'}));return}
      if(me!==run)return;
      if(!xs.length){out.replaceChildren(h('p',{class:'why',text:'لم أجد كلمات لهذه الأغنية. جرّبي اسم الأغنية وحده.'}));return}
      out.replaceChildren(...xs.slice(0,8).map(x=>{const d=v.dur?Math.abs(x.dur-v.dur):null;
        return h('button',{class:'ytb-hit',type:'button',onclick:()=>{if(useLyrics(x)){drum.scrollIntoView({block:'nearest',behavior:'smooth'});const id=x.id;ccCues().then(cc=>{if(cc&&!sync&&raw&&raw.lrc&&raw.lrc.id===id&&!raw.lrc.times)ccSync(cc,true)})}else toast('هذه الكلمات فارغة، اختاري غيرها')}},
          h('span',{class:'ytb-hit-t'},h('bdi',{dir:'auto',text:x.track}),h('small',{dir:'auto',text:x.artist})),
          h('span',{class:'ytb-hit-m'},h('span',{dir:'ltr',text:mmss(x.dur)}),!x.synced?h('small',{text:'بلا توقيت'}):x.odd?h('small',{text:'توقيت نسخة أخرى'}):d!=null&&d<=3?h('small',{class:'ok',text:'بطول الفيديو'}):null))}))};
    lyrBox.replaceChildren(h('h3',{text:'كلمات الأغنية',style:'margin:0 0 4px'}),
      h('p',{class:'why',style:'margin:0 0 6px',text:'اختاري الأغنية التي طولها مثل طول الفيديو، فيطابق توقيتها الغناء.'}),
      q,h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'ابحثي',onclick:find}),h('button',{class:'mini',type:'button',text:'إلغاء',onclick:()=>{lyrBox.hidden=true;if(!S.length)showAdd(false)}})),out);
    addBox.hidden=true;lyrBox.hidden=false;if(!S.length)hint.hidden=true;lyrBox.scrollIntoView({block:'nearest',behavior:'smooth'});
    if(q.value.trim())find();
  }
  /* «add the text»: paste YouTube's transcript or pick a subtitle file */
  function showAdd(again){
    const ta=h('textarea',{rows:'6',dir:'ltr',lang:'de',placeholder:LANG.P.transcriptExample,'aria-label':'نص الفيديو'});
    const file=h('input',{type:'file',accept:'.srt,.vtt,.txt,.sbv,text/vtt,text/plain',hidden:true,onchange:async()=>{const f=file.files[0];if(f){ta.value=await f.text();use()}}});
    const use=()=>{const r=parseTx(ta.value);if(r.S.length<2){toast('لم أجد نصاً ألمانياً كافياً');ta.focus();return}
      show(r.S,{untimed:!r.timed});saveTx&&saveTx({S:r.S,untimed:!r.timed});toast(r.timed?'أُضيف النص مع التوقيتات ✓':'أُضيف النص ✓')};
    addBox.replaceChildren(h('h3',{text:again?'غيّري نص الفيديو':'أضيفي نص الفيديو',style:'margin:0 0 4px'}),
      h('p',{class:'why',style:'margin:0 0 6px',text:'يوتيوب لا يسمح للتطبيق بقراءة الترجمة بنفسه، فأضيفيها أنتِ مرة واحدة وتُحفظ لهذا الفيديو:'}),
      h('ol',{class:'why ytb-how'},
        h('li',{text:'في صفحة الفيديو على يوتيوب: «…المزيد» تحت الفيديو ← «عرض النص» (Transkript)، واختاري الألمانية، ثم انسخي النص كله مع التوقيتات والصقيه هنا.'}),
        h('li',{},'أو حمّلي ملف الترجمة الألمانية (SRT أو VTT) من موقع مثل ',h('a',{href:'https://downsub.com/?url='+encodeURIComponent(url),target:'_blank',rel:'noopener',text:'downsub.com'}),' واختاريه هنا.')),
      nativeHttp()?null:h('details',{class:'ytb-svc'},h('summary',{text:'أو اجعليه يُجلب تلقائياً في كل فيديو'}),
        h('p',{class:'why',style:'margin:4px 0'},'الموقع لا يستطيع قراءة ترجمات يوتيوب بنفسه، لكن خدمة ',h('a',{href:'https://supadata.ai',target:'_blank',rel:'noopener',text:'Supadata'}),' تجلبها له: سجّلي فيها مجاناً (نحو 100 فيديو في الشهر)، وانسخي مفتاحها والصقيه هنا مرة واحدة. في تطبيق أندرويد يجلبها الهاتف بنفسه بلا مفتاح.'),
        (()=>{const k=h('input',{type:'password',dir:'ltr',autocomplete:'off',placeholder:'sd_…','aria-label':'مفتاح Supadata',value:store.get(SVC_KEY,'')});
          return h('div',{class:'acts'},k,h('button',{class:'btn',type:'button',text:'احفظي واجلبي',onclick:async()=>{const v=k.value.trim();if(!v){k.focus();return}store.set(SVC_KEY,v);if(await auto())toast('جُلبت الترجمة ✓')}}))})()),
      ta,h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'اعرضي النص',onclick:use}),h('button',{class:'btn ghost',type:'button',text:'اختاري ملف ترجمة',onclick:()=>file.click()}),
        D.lyrics?h('button',{class:'btn ghost',type:'button',text:'أغنية؟ ابحثي عن كلماتها',onclick:()=>showLyrics()}):null,
        again?h('button',{class:'mini',type:'button',text:'إلغاء',onclick:()=>{addBox.hidden=true}}):null),file);
    addBox.hidden=false;lyrBox.hidden=true;if(!S.length){hint.hidden=true}
    if(again)addBox.scrollIntoView({block:'start',behavior:'smooth'});
  }
  /* the video's own German subtitles: from the phone (app) or the transcript service (website, with her key) */
  async function auto(){
    const own=nativeHttp()||store.get(SVC_KEY,'');if(!own&&!D.clearCap.has())return false;
    status.replaceChildren(h('div',{class:'typing',text:'أجلب ترجمة الفيديو الألمانية…'}));
    let r=null;try{r=!own?await viaClear(vid):nativeHttp()?await viaPhone(vid):await viaService(vid)}catch(e){status.textContent=e.message||'';console.warn('auto transcript',e);return false}
    if(!r||r.none||!r.S){status.textContent=r&&r.none?'هذا الفيديو بلا ترجمة ألمانية. أضيفي النص بنفسكِ أو جرّبي فيديو آخر.':'تعذّر جلب الترجمة تلقائياً. أضيفيها بنفسكِ:';return false}
    useTitle(r.title);
    show(r.S);saveTx&&saveTx({S:r.S});if(r.auto)status.textContent='هذه ترجمة يوتيوب الآلية: قد تخلو من علامات الترقيم وفيها أخطاء أحياناً.';return true;
  }
  (async()=>{
    status.replaceChildren(h('div',{class:'typing',text:'أبحث عن نص الفيديو…'}));
    let x=null;try{x=loadTx&&await loadTx()}catch{}
    if(x&&x.lrc&&D.lyrics){reLyrics(x.lrc);return}
    if(x&&x.S&&x.S.length){show(x.S,{untimed:!!x.untimed});return}
    const r=await ready(vid);
    if(r&&r.sentences&&r.sentences.length){useTitle(r.title);show(r.sentences);saveTx&&saveTx({S:r.sentences});return}
    const o=await older(vid);
    if(o){useTitle(o.title);show(o.S);saveTx&&saveTx({S:o.S});return}
    if(await autoLyrics()||S.length||!lyrBox.hidden)return;
    if(song&&D.lyrics){status.textContent='';showLyrics();return} // opened as a song: straight to choosing its words
    if(await auto())return;
    if(S.length||!lyrBox.hidden)return;
    status.textContent='';showAdd(false);
  })();
  txt.addEventListener('click',e=>{
    if(!e.target.closest('.ytb-dot'))return;const el=e.target.closest('.yts');if(!el)return;
    const x=S[+el.dataset.i];if(!x||x.t==null)return;
    following();spin(+el.dataset.i);
    if(player&&player.seekTo){player.seekTo(x.t,true);player.playVideo&&player.playVideo()}else window.open(url+'&t='+Math.floor(x.t)+'s','_blank','noopener');
  });
  /* follow the video: current sentence and rough word; the page scrolls so the sentence stays in sight */
  const paint=i=>{if(i===curI)return;const o=txt.children[curI];if(o)o.classList.remove('cur');curI=i;const el=txt.children[i];if(!el)return;el.classList.add('cur');
    if(drum.classList.contains('full')){const r=el.getBoundingClientRect(),top=Math.max(70,ctl.parentNode.getBoundingClientRect().bottom);if(r.top<top||r.bottom>innerHeight-90)scrollBy({top:r.top-(top+(innerHeight-top)/3),behavior:'smooth'})}};
  const word=(i,t)=>{try{if(!window.Highlight||!CSS.highlights)return;const el=txt.children[i]&&txt.children[i].querySelector('.ytt'),x=S[i];if(!el||!x){CSS.highlights.delete('dt-word');return}
    /* only with real word times (YouTube's automatic captions): a guess by the number of letters ran ahead of or behind
       the voice (report mxxm4719), so without them only the sentence is marked */
    const s=el.firstChild&&el.firstChild.nodeValue||'';if(!x.w||s!==x.de){CSS.highlights.delete('dt-word');return}
    let k=-1;for(let j=0;j<x.w.length;j++){if(x.w[j]<=t+.05)k=j;else break}if(k<0){CSS.highlights.delete('dt-word');return}
    let c=0;for(let j=0;j<k;j++)c=s.indexOf(' ',c)+1;const e=s.indexOf(' ',c);
    const r=document.createRange();r.setStart(el.firstChild,c);r.setEnd(el.firstChild,e<0?s.length:e);CSS.highlights.set('dt-word',new Highlight(r))}catch{}};
  /* every frame: where the video is → the drum's position, the current sentence and the word */
  let lastT=-1;
  const tick=()=>{
    if(!txt.isConnected){try{CSS.highlights&&CSS.highlights.delete('dt-word')}catch{}return}
    requestAnimationFrame(tick);
    if(!player||!player.getCurrentTime||!S.length||S[0].t==null)return;
    if(sync)return; // the drum waits for her taps
    const t=+player.getCurrentTime()||0,playing=player.getPlayerState&&player.getPlayerState()===1;
    let i=-1;for(let j=0;j<S.length;j++){if(S[j].t<=t+.2)i=j;else break}
    if(i>=0){paint(i);if(playing)word(i,t)}
    if(Date.now()<browseT)return;
    const jump=Math.abs(t-lastT)>1.5;lastT=t;
    let p=0;if(i>=0){const x=S[i],end=endOf(i);p=i+Math.min(1,Math.max(0,(t-x.t)/Math.max(.3,end-x.t)))}
    p=Math.max(0,p-.5); // the sentence being said crosses the middle line halfway through
    if(jump||Math.abs(p-view)>.004)spin(p,jump);
  };
  requestAnimationFrame(tick);

  /* remember the place: every few seconds while playing, and on pause */
  const savePos=()=>{try{if(!player||!player.getCurrentTime||player.clock)return;const t=+player.getCurrentTime()||0,d=+player.getDuration()||dur||0;const all=store.get(POS_KEY,{});
    if(d&&t>d-15)delete all[vid];else if(t>5)all[vid]=Math.round(t);const ks=Object.keys(all);if(ks.length>60)delete all[ks[0]];store.set(POS_KEY,all)}catch{}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&txt.isConnected)savePos()});
  const posT=setInterval(()=>{if(!txt.isConnected){clearInterval(posT);D.mediaBusy=false;return}if(player&&player.getPlayerState&&player.getPlayerState()===1)savePos()},4000);

  /* a word tapped → the dictionary opens: the video pauses so she can read, and plays on when the dictionary
     (or any other sheet that opened while it played) is closed (Ammar, 2026-12-21) */
  let autoPaused=false,tapT=null;
  /* when the dictionary closes, play on 5 s before the tapped word, so she hears it again in its sentence (Ammar, 2026-12-21).
     The word's time is estimated like the word highlight: its place in the sentence's text between this sentence and the next. */
  txt.addEventListener('click',e=>{tapT=null;if(e.target.closest('.ytb-dot'))return;const el=e.target.closest('.yts');if(!el)return;
    const i=+el.dataset.i,x=S[i];if(!x||x.t==null)return;
    const sp=el.querySelector('.ytt'),s=sp&&sp.textContent||'';let c=0;
    try{const cp=document.caretPositionFromPoint?document.caretPositionFromPoint(e.clientX,e.clientY):null,cr=!cp&&document.caretRangeFromPoint?document.caretRangeFromPoint(e.clientX,e.clientY):null;
      const node=cp?cp.offsetNode:cr&&cr.startContainer,off=cp?cp.offset:cr&&cr.startOffset;if(node&&sp&&sp.contains(node))c=off||0}catch{}
    const end=endOf(i);
    tapT=x.t+(s.length?Math.min(1,c/s.length):0)*(end-x.t)},true);
  const sheetOpen=()=>[...document.querySelectorAll('.sheet')].some(x=>!x.hidden&&x.id!=='onb');
  const mo=new MutationObserver(()=>{
    if(!txt.isConnected){mo.disconnect();return}
    if(!player||!player.getPlayerState||player.clock)return; // the clock: the song goes on elsewhere
    if(sheetOpen()){if(!autoPaused&&player.getPlayerState()===1){autoPaused=true;player.pauseVideo()}}
    else if(autoPaused){autoPaused=false;
      if(tapT!=null&&player.seekTo){player.seekTo(Math.max(0,tapT-5),true);lastT=-1}
      tapT=null;player.playVideo()}
  });
  /* she left the screen (Ammar, 2026-12-22): the video pauses and keeps its place. The clock is no sound of ours: it stays */
  const leave=()=>{if(!txt.isConnected){window.removeEventListener('dt:quiet',leave);return}
    autoPaused=false;tapT=null;
    try{if(player&&player.getPlayerState&&!player.clock&&[1,3].includes(player.getPlayerState())){player.pauseVideo();savePos()}}catch{}};
  window.addEventListener('dt:quiet',leave);
  mo.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});

  /* YouTube-like controls under the video: back 10 s, play/pause, forward 10 s */
  const IC={play:'<path d="M8 5v14l11-7z" fill="currentColor"/>',pause:'<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/>',
    back:'<path d="M12 5V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z" fill="currentColor"/><text x="12" y="16.2" font-size="7" font-weight="700" text-anchor="middle" fill="currentColor" font-family="system-ui,sans-serif">10</text>',
    fwd:'<path d="M12 5V1l5 5-5 5V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z" fill="currentColor"/><text x="12" y="16.2" font-size="7" font-weight="700" text-anchor="middle" fill="currentColor" font-family="system-ui,sans-serif">10</text>'};
  const ic=k=>{const t=document.createElement('template');t.innerHTML=`<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false">${IC[k]}</svg>`;return t.content.firstChild};
  const skip=d=>{if(!player||!player.seekTo)return;const t=Math.max(0,(+player.getCurrentTime()||0)+d);following();player.seekTo(t,true)};
  const pp=h('button',{class:'rb rb-main',type:'button','aria-label':'تشغيل',title:'تشغيل',onclick:()=>{if(!player||!player.getPlayerState)return;player.getPlayerState()===1?player.pauseVideo():player.playVideo()}},ic('play'));
  const ppUI=st=>{const on=st===1||st===3;pp.replaceChildren(ic(on?'pause':'play'));const t=on?'إيقاف مؤقت':'تشغيل';pp.setAttribute('aria-label',t);pp.title=t};
  const YSP=[.5,.75,1,1.25,1.5];let ysp=YSP.includes(+D.S.prefs.ytSpeed)?+D.S.prefs.ytSpeed:1;
  const spd=h('select',{class:'rb-speed','aria-label':'سرعة الفيديو',title:'سرعة الفيديو',onchange:()=>{ysp=+spd.value;D.savePrefs&&D.savePrefs({ytSpeed:ysp});try{player&&player.setPlaybackRate&&player.setPlaybackRate(ysp)}catch{}}},YSP.map(v=>h('option',{value:String(v),text:v+'×'})));spd.value=String(ysp);
  ctl.replaceChildren(h('button',{class:'rb',type:'button','aria-label':'رجوع 10 ثوانٍ',title:'رجوع 10 ثوانٍ',onclick:()=>skip(-10)},ic('back')),pp,
    h('button',{class:'rb',type:'button','aria-label':'تقديم 10 ثوانٍ',title:'تقديم 10 ثوانٍ',onclick:()=>skip(10)},ic('fwd')),spd);

  /* YouTube's error codes: 101/150 = the owner forbids playing outside YouTube, 100 = removed or private; the number of
     the error is always shown, so a report tells what happened. Any other error gets one more try with a new player */
  const clockUI=()=>{const timed=S.length&&S[0].t!=null;ctl.hidden=!timed;spd.hidden=true;const p=holder.querySelector('.ytb-how2');if(p)p.hidden=!timed;if(timed)hint.hidden=true};
  function blocked(code){
    try{player&&player.destroy&&player.destroy()}catch{}
    const st=n=>{D.mediaBusy=n===1;ppUI(n)};
    player=stopwatch(st,()=>S.length&&S[S.length-1].t!=null?endOf(S.length-1)+5:0);st(2);
    holder.classList.add('off');
    holder.replaceChildren(h('p',{class:'why'},h('span',{text:code===101||code===150?'صاحب الفيديو لا يسمح بعرضه خارج YouTube.':code===100?'هذا الفيديو محذوف أو خاص.':'تعذّر تشغيل الفيديو هنا.'}),h('bdi',{dir:'ltr',text:` (${code})`})),
      navigator.brave&&code!==100?h('p',{class:'why',text:'في متصفح Brave قد يكون السبب درع الحماية (Shields): أوقفيه لهذا الموقع، أو افتحي التطبيق في Chrome.'}):null,
      h('p',{class:'why ytb-how2',hidden:true,text:'شغّليه في YouTube أو في أي مكان آخر، وحين تسمعين سطراً اضغطي النقطة بجانبه: يمشي النص معه من هناك.'}),
      h('div',{class:'acts'},song&&other?h('button',{class:'btn',type:'button',text:'ابحثي عن نسخة أخرى',onclick:()=>other((meta.title!=='YouTube'&&meta.title)||songName||'')}):null,
        h('a',{class:'mini',href:url,target:'_blank',rel:'noopener',text:'افتحي في YouTube'})));
    clockUI();
    fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(url)).then(r=>r.ok?r.json():null).then(j=>{if(j&&txt.isConnected)useTitle(j.title)}).catch(()=>{});
  }
  let tries=0;
  const start=YT=>{
    if(!txt.isConnected)return;
    if(!YT){holder.replaceChildren(h('p',{class:'why',text:'تعذّر تحميل مشغّل YouTube. يمكنكِ فتح الفيديو في YouTube والقراءة هنا.'}));return}
    /* resume where she stopped, 10 s earlier to find the thread again (Ammar, 2026-12-21) */
    const was=+(store.get(POS_KEY,{})[vid]||0),from=was>15?Math.floor(was-10):0;
    if(from)toast('نكمل من '+mmss(from));
    player=new YT.Player(pid,{videoId:vid,playerVars:{playsinline:1,origin:location.origin,rel:0,modestbranding:1,...(from?{start:from}:{})},
      events:{onReady:()=>{ctl.hidden=false;playerTitle();try{if(ysp!==1)player.setPlaybackRate(ysp)}catch{}try{dur=player.getDuration()||0}catch{}if(dur&&raw&&raw.untimed)show(raw.S,{untimed:true,lrc:raw.lrc})},onStateChange:e=>{if(e.data===1&&!holder.getClientRects().length)player.pauseVideo(); /* it started only after she had left */
        D.mediaBusy=e.data===1;ppUI(e.data);if(e.data===1)playerTitle();if(e.data===2||e.data===0)savePos()},
        onError:e=>{const code=e&&e.data;console.warn('YouTube error',code,vid);
          if(![100,101,150].includes(code)&&!tries++){try{player.destroy()}catch{}player=null;holder.replaceChildren(h('div',{id:pid}));setTimeout(()=>start(YT),800);return}
          blocked(code)}}});
  };
  /* nothing is loaded from YouTube before she agreed once; the setting «ytOk» takes it back */
  const play=()=>{holder.classList.remove('off');holder.replaceChildren(h('div',{id:pid}));loadAPI().then(start)};
  if(D.S.prefs.ytOk===true)play();
  else{holder.classList.add('off');
    holder.replaceChildren(h('p',{class:'why',text:'الفيديو من YouTube. عند تشغيله تصل بيانات مثل عنوان الإنترنت (IP) إلى Google، وقد تُحفظ ملفات تعريف الارتباط.'}),
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'اعرضي الفيديوهات هنا',onclick:()=>{setYt(true);play()}}),h('a',{class:'mini',href:url,target:'_blank',rel:'noopener',text:'افتحي في YouTube'})),
      h('p',{class:'why',text:'نسألكِ مرة واحدة. يمكنكِ التراجع في الإعدادات.'}))}
};
const ytBox=document.getElementById('ytOk'),setYt=v=>{D.savePrefs({ytOk:v});if(ytBox)ytBox.checked=v};
if(ytBox){ytBox.checked=D.S.prefs.ytOk===true;ytBox.addEventListener('change',()=>setYt(ytBox.checked))}
})();
