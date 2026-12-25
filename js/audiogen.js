/* audiogen.js — «استوديو الأصوات»: makes the recorded audio for every course listening part inside the app,
   with the learner's own Gemini key, so no terminal is needed. Same voices, style, fingerprint and file names
   as tools/tts-listening.mjs, so both tools can be mixed.
   Clips are kept on this device (IndexedDB) and play here at once; «ارفعي إلى الموقع» commits them with the
   manifest to GitHub in one commit, so every user gets them. */
(()=>{
'use strict';
const D=window.DT,{h,toast,S,store}=D;
const LEVELS=['a1','a2','b1','b2','c1','c2'];
const FIXED={'Lina':'Kore','Tom':'Puck','Frau Becker':'Aoede','Samira':'Leda','Herr Wagner':'Charon'};
const POOL={f:['Zephyr','Autonoe','Despina','Erinome','Laomedeia','Achernar','Gacrux','Pulcherrima','Vindemiatrix','Sulafat','Callirrhoe'],
            m:['Orus','Fenrir','Iapetus','Algieba','Alnilam','Schedar','Achird','Sadaltager','Rasalgethi','Enceladus','Umbriel']};
const PACE={A1:'very slowly and very clearly, with short pauses between sentences, for absolute beginners',
            A2:'slowly and clearly, for elementary learners',
            B1:'clearly, a little slower than normal conversation',
            B2:'at a natural pace',C1:'at a natural native pace',C2:'at a natural native pace, with natural intonation and nuance'};
const PREF_MODELS=['gemini-2.5-flash-preview-tts','gemini-2.5-pro-preview-tts']; /* Flash has a free tier; Pro needs billing */
/* the alphabet page: the newest voices first; the course audio keeps its model, so its published clips stay current */
const ABC_MODELS=['gemini-3.8-flash-tts','gemini-3.8-flash-lite-tts','gemini-3.1-flash-tts-preview',...PREF_MODELS];
const GH_KEY='dt_gh_v1';
/* which model is the better one: the newer version, then pro over flash over flash-lite; 0 for a stand-in or an unknown one */
const rank=m=>{const v=((m||'').match(/gemini-(\d+(?:\.\d+)?)/)||[])[1];return v?+v*10+(/lite/.test(m)?0:/pro/.test(m)?2:1):0};

/* What may be asked, in order (Ammar, 2026-12-25): the first key with the chosen model and every lower one, best first; then the
   next key the same way. Never Pro by itself (no free requests). lower: false keeps to the chosen model */
const routes=(m,models,keys,lower)=>{const ms=[m,...(lower?models.filter(x=>rank(x)&&rank(x)<rank(m)&&!/pro/.test(x)).sort((a,b)=>rank(b)-rank(a)):[])];return keys.flatMap(k=>ms.map(m=>({k,m})))};

/* ---------- same helpers as tools/tts-listening.mjs ---------- */
const sha1=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const textKey=lines=>{let x=0x811c9dc5;const s=(lines||[]).map(l=>`${l.speaker}: ${l.de}`).join('\n');for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)>>>0}return x.toString(16)};
async function castVoices(lines){
  const out={},used=new Set();
  for(const l of lines){
    if(out[l.speaker])continue;
    let v=FIXED[l.speaker];
    if(!v||used.has(v)){const pool=POOL[l.gender==='m'?'m':'f'];let k=parseInt((await sha1(l.speaker)).slice(0,8),16)%pool.length;
      while(used.has(pool[k]))k=(k+1)%pool.length;v=pool[k]}
    out[l.speaker]=v;used.add(v);
  }
  return out;
}
function style(level,x){
  const base=LANG.P.ttsBase({PACE,level});
  /* competency clips (cp-*): real speed and casual speech at every level, fillers and contractions spoken as written */
  if(x.comp)return LANG.P.ttsNatural({x});
  if(x.kind==='dialog')return `${base} Make it sound like a real everyday conversation: natural intonation, each speaker with a clearly different voice.`;
  if(x.kind==='text')return new Set(x.lines.map(l=>l.speaker)).size>1?`${base} It is the dialogue of a lesson. Make it sound like two real people talking: warm, lively, natural intonation, each speaker with a clearly different voice.`:`${base} It is the text of a lesson, told by one person: warm, lively and natural.`;
  if(x.kind==='story')return `${base} It is a short story told by a narrator: warm, lively storytelling.`;
  return `${base} It is a recorded message or announcement by "${x.lines[0].speaker}" (for example a voicemail, a loudspeaker announcement or a radio item): speak it as a real one would sound, with numbers, times and names pronounced very clearly.`;
}
/* an expression as it is said: «Wie heißen Sie? / Wie heißt du?», «(Jahre alt)», «Ich heiße …» */
const sayPhrase=t=>D.spoken(t).replace(/([.!?])\s*\/\s*/g,'$1 ').replace(/\s*\/\s*/g,', ').replace(/[()]/g,'').replace(/[\s,]*…\s*(?=[.!?]?$)/,'').trim();
const label=s=>s.normalize('NFKD').replace(/[^A-Za-z0-9]/g,'')||'Speaker';
function request(it,old){
  if(it.body)return it.body(old);
  const speakers=Object.keys(it.voices);
  if(newTts(it.model)&&!old&&speakers.length<=2){const two=speakers.length===2,voice=v=>({prebuiltVoiceConfig:{voiceName:v}});
    return{contents:[{parts:it.lines.map(l=>({text:l.de,speechMetadata:{...(two?{speaker:label(l.speaker)}:{}),style:it.style}}))}],
      generationConfig:{responseModalities:['AUDIO'],speechConfig:{languageCode:LANG.bcp,...(two?{multiSpeakerVoiceConfig:{speakerVoiceConfigs:speakers.map(s=>({speaker:label(s),voiceConfig:voice(it.voices[s])}))}}:{voiceConfig:voice(it.voices[speakers[0]])})}}}}
  if(speakers.length===1)return{contents:[{parts:[{text:`[Voice direction – never read this part aloud: ${it.style}]\nRead ONLY the following text aloud, exactly as written, without adding anything:\n\n${it.lines.map(l=>l.de).join('\n')}`}]}],
    generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:it.voices[speakers[0]]}}}}};
  if(speakers.length>2)throw new Error(`${it.id}: ${speakers.length} speakers; Gemini multi-speaker TTS supports 2`);
  return{contents:[{parts:[{text:`${it.style}\nPerform the following conversation between ${speakers.map(label).join(' and ')} exactly as written, without reading the speaker names:\n\n${it.lines.map(l=>`${label(l.speaker)}: ${l.de}`).join('\n')}`}]}],
    generationConfig:{responseModalities:['AUDIO'],speechConfig:{multiSpeakerVoiceConfig:{speakerVoiceConfigs:speakers.map(s=>({speaker:label(s),voiceConfig:{prebuiltVoiceConfig:{voiceName:it.voices[s]}}}))}}}};
}
/* from Gemini 3.8 on the text is spoken word for word and the direction goes in speechMetadata; older models take it as part of the prompt */
const newTts=m=>{const v=((m||'').match(/gemini-(\d+(?:\.\d+)?)/)||[])[1];return+v>=3.8};
function abcRequest(model,style,pieces,old){
  const cfg={responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:'Kore'}}}};
  if(newTts(model)&&!old)return{contents:[{parts:[{text:pieces.map(p=>/[.!?]$/.test(p)?p:p+'.').join(' <long pause> '),speechMetadata:{style}}]}],generationConfig:{...cfg,speechConfig:{...cfg.speechConfig,languageCode:LANG.bcp}}};
  return{contents:[{parts:[{text:`[Voice direction – never read this part aloud: ${style}]\nRead ONLY the following text aloud, exactly as written, without adding anything:\n\n${pieces.map(p=>/[.!?]$/.test(p)?p:p+'.').join('\n\n')}`}]}],generationConfig:cfg};
}
async function items(model,abcModel=model){
  const out=[];
  for(const lv of LEVELS)for(const L of[...(D.COURSE[lv.toUpperCase()]||[]),...((D.COURSE_EXTRA||{})[lv.toUpperCase()]||[])]){
    const x=L.listen;if(!x||!(x.lines||[]).length)continue;
    const lines=x.lines.map(l=>({speaker:String(l.speaker).trim(),gender:l.gender,de:String(l.de).trim()}));
    const level=lv.toUpperCase(),voices=await castVoices(lines);
    const it={id:L.id,lv,level,text:textKey(x.lines),kind:x.kind,title_ar:x.title_ar,unit:L.title_de,lines,voices,style:style(level,{...x,lines}),model};
    it.keyOf=m=>sha1(JSON.stringify([m,it.style,it.voices,it.lines]));it.key=await it.keyOf(model);
    it.file=`audio/${lv}/${it.id}-listen.mp3`;
    out.push(it);
  }
  /* the start lessons («الضمائر»): text, listening, expressions and examples, all with the newest voices */
  for(const lv of LEVELS)for(const L of((D.COURSE_START||{})[lv.toUpperCase()]||[])){
    const c=D.lessonClips(L),level=lv.toUpperCase();
    const add=async(id,lines0,more,file=`audio/${lv}/${id}.mp3`)=>{const lines=lines0.map(l=>({speaker:String(l.speaker).trim(),gender:l.gender,de:String(l.de).trim()}));
      const it={id,lv:'start',level,text:textKey(lines0),lines,voices:await castVoices(lines),unit:L.title_ar,file,model:abcModel,...more};
      it.keyOf=m=>sha1(JSON.stringify([m,it.style,it.voices,it.lines]));it.key=await it.keyOf(abcModel);out.push(it)};
    for(const[i,t]of c.text.entries())await add(t.id,t.lines,{kind:'dialog',title_ar:`نص الدرس، الجزء ${i+1}`,style:START_STYLE});
    if(L.listen)await add(L.id,L.listen.lines,{kind:'dialog',title_ar:'الاستماع: '+L.listen.title_ar,style:START_STYLE},`audio/${lv}/${L.id}-listen.mp3`);
    for(const p of c.phrases)await add(p.id,p.lines,{kind:'announce',group:'phrases',voices:{Beispiel:'Kore'},say:D.spoken(p.lines[0].de),title_ar:p.lines[0].de,unit:ABC_NAME.phrases,style:ABC_STYLE.phrases});
  }
  /* the other lessons: their texts (section t-a1 …) and their expressions and examples (p-a1 …). One cast for the whole lesson, so
     nobody changes voice between two parts of a text */
  for(const lv of LEVELS)for(const L of[...(D.COURSE[lv.toUpperCase()]||[]),...((D.COURSE_EXTRA||{})[lv.toUpperCase()]||[])]){
    const c=D.lessonClips(L),level=lv.toUpperCase(),clean=l=>({speaker:String(l.speaker).trim(),gender:l.gender,de:String(l.de).trim()}),cast=await castVoices(c.text.flatMap(t=>t.lines.map(clean)));
    const add=async it=>{it.keyOf=m=>sha1(JSON.stringify([m,it.style,it.voices,it.lines]));it.key=await it.keyOf(it.model);out.push(it)};
    for(const[i,t]of c.text.entries()){const lines=t.lines.map(clean),voices=Object.fromEntries(lines.map(l=>[l.speaker,cast[l.speaker]])),many=c.text.length>1;
      await add({id:t.id,lv:'t-'+lv,level,text:textKey(t.lines),kind:'text',title_ar:L.title_ar+(many?` (${i+1})`:''),unit:L.title_de,lines,voices,keepVoices:many,style:style(level,{kind:'text',lines}),model,file:`audio/${lv}/${t.id}.mp3`})}
    for(const p of c.phrases)await add({id:p.id,lv:'p-'+lv,level,group:'phrases',text:textKey(p.lines),kind:'announce',title_ar:p.lines[0].de,unit:L.title_ar,lines:p.lines,voices:{Beispiel:'Kore'},say:sayPhrase(p.lines[0].de),style:ABC_STYLE.phrases,model,file:`audio/${lv}/${p.id}.mp3`})}
  /* «الأبجدية»: letter names, sounds of letters read together and the exercise words, one voice for all */
  for(const x of(D.ABC_CLIPS||[])){
    const it={id:x.id,lv:'abc',group:x.group,level:'A1',text:textKey(x.lines),kind:'announce',title_ar:x.title,unit:ABC_NAME[x.group],lines:x.lines,voices:{Alphabet:'Kore'},say:x.group==='sounds'?x.say:D.spoken(x.say),ipa:x.ipa,style:ABC_STYLE[x.group],model:abcModel};
    it.keyOf=m=>sha1(JSON.stringify([m,it.style,it.voices,it.lines,it.say]));it.key=await it.keyOf(abcModel);
    it.file=`audio/abc/${x.id}.mp3`;
    out.push(it);
  }
  /* the practice bank: skills listening (sb-*) and competency clips (cp-*) */
  for(const lv of LEVELS){const B=(D.BANK||{})[lv.toUpperCase()]||{};
    for(const x0 of[...(B.listen||[]),...(B.comp||[]).map(x=>({...x,comp:true,kind:new Set((x.lines||[]).map(l=>l.speaker)).size>1?'dialog':'announce',title_ar:'اختبار الكفاءة: استماع'}))]){
      if(!(x0.lines||[]).length)continue;
      const lines=x0.lines.map(l=>({speaker:String(l.speaker).trim(),gender:l.gender,de:String(l.de).trim()}));
      const level=lv.toUpperCase(),voices=await castVoices(lines);
      const it={id:x0.id,lv,level,text:textKey(x0.lines),kind:x0.kind,title_ar:x0.title_ar||'',unit:x0.comp?'Kompetenztest':LANG.P.unitExercise,lines,voices,style:style(level,{...x0,lines}),model};
      it.keyOf=m=>sha1(JSON.stringify([m,it.style,it.voices,it.lines]));it.key=await it.keyOf(model);
      it.file=`audio/${lv}/${it.id}-listen.mp3`;
      out.push(it);
    }}
  /* «نصوص القراءة» (Ammar, 2026-12-25): the reading texts of the bank, a section of their own (r-a1 …). One narrator; the lines are
     made by D.readClip, the same shape the reading exercise asks the manifest for */
  for(const lv of LEVELS){const B=(D.BANK||{})[lv.toUpperCase()]||{},level=lv.toUpperCase();
    for(const x of[...(B.read||[]),...(B.extraRead||[])]){const c=D.readClip&&D.readClip(x);if(!c||!c.lines.length)continue;
      const voices=await castVoices(c.lines);
      const it={id:x.id,lv:'r-'+lv,level,text:textKey(c.lines),kind:'text',title_ar:x.title_de||'',unit:'Lesetext',lines:c.lines,voices,style:style(level,{kind:'text',lines:c.lines}),model,file:`audio/${lv}/${x.id}-read.mp3`};
      it.keyOf=m=>sha1(JSON.stringify([m,it.style,it.voices,it.lines]));it.key=await it.keyOf(model);
      out.push(it)}}
  return out;
}

const ABC_NAME={letters:'أسماء الحروف',sounds:'حروف تُقرأ معاً',words:'كلمات التمارين',phrases:'تعابير الدرس وأمثلته'};
const START_STYLE='friendly everyday conversation, natural and warm, clear and a little slow for beginners';
const ABC_STYLE=LANG.ABC_STYLE;
const PER_REQUEST=30; /* pieces in one recording: more would save little and make a slip more likely */

/* ---------- clips on this device ---------- */
/* Android closes the connection of a page that was in the background, and a write can be aborted (full disk): the first is opened
   again, the second is an error and never an endless wait. all() is read once and then kept, because the kept recordings are megabytes
   and the studio redraws after every tap */
const db=(()=>{let p=null,mem=null,loading=null;
  const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open(D.SK('dt-audio'),1);r.onupgradeneeded=()=>r.result.createObjectStore('clips',{keyPath:'id'});
    r.onsuccess=()=>{const d=r.result;d.onclose=()=>{p=null};d.onversionchange=()=>{d.close();p=null};res(d)};r.onerror=()=>{p=null;rej(r.error)};r.onblocked=()=>{p=null;rej(new Error('IndexedDB: blocked'))}}));
  const once=async(mode,fn)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction('clips',mode);const r=fn(t.objectStore('clips'));t.oncomplete=()=>res(r&&r.result);t.onerror=t.onabort=()=>rej(t.error||new Error('IndexedDB: abort'))})};
  const tx=async(mode,fn)=>{try{return await once(mode,fn)}catch(e){if(!e||e.name!=='InvalidStateError')throw e;p=null;return once(mode,fn)}};
  const load=()=>loading||(loading=tx('readonly',s=>s.getAll()).then(xs=>{mem=new Map(xs.map(x=>[x.id,x]))}).catch(e=>{loading=null;throw e}));
  const kept=async()=>{if(loading)await loading;return mem};
  return{get:async id=>await kept()?mem.get(id):tx('readonly',s=>s.get(id)),all:async()=>{await load();return[...mem.values()]},
    put:async x=>{await kept();const r=await tx('readwrite',s=>s.put(x));if(mem)mem.set(x.id,x);return r},del:async id=>{await kept();await tx('readwrite',s=>s.delete(id));if(mem)mem.delete(id)}}})();
/* the listening step plays a clip made on this device before the published one */
const urls={};
const published=D.courseAudio;
D.courseAudio=async(id,lines)=>{
  try{const c=await db.get(id);
    /* a letter name lasts about a second: a longer clip has the instructions read into it — drop it, use the published one */
    if(c&&/^abc-/.test(id)&&(c.seconds||0)>2.5){await db.del(id);delete urls[id];c.mp3=null}
    if(c&&c.mp3&&c.text===textKey(lines)){return urls[id]&&urls[id].k===c.key?urls[id].u:(urls[id]={k:c.key,u:URL.createObjectURL(c.mp3)}).u}}catch{}
  return published?published(id,lines):null;
};
let siteMf=null;
/* null when it could not be read: then nothing may be called «never made» (404 = an app without recordings yet) */
const siteManifest=()=>siteMf||(siteMf=fetch('audio/manifest.json',{cache:'no-cache'}).then(r=>r.ok?r.json():r.status===404?{}:null).catch(()=>null).then(m=>{if(!m)siteMf=null;return m}));
/* what exists for a clip, whatever model made it: the model chosen for new recordings plays no part here.
   none: never made · stale: made for an older text, never played · temp: Piper stand-in · local: on this device, newer than the site · site */
function recorded(it,c,p){
  const lc=c&&c.mp3&&c.text===it.text,pc=p&&p.file&&p.text===it.text;
  if(lc&&!(pc&&(p.made||'')>=(c.made||'')))return{st:'local',rec:c};
  if(pc)return{st:/^piper/.test(p.key||'')?'temp':'site',rec:p};
  const rec=c&&c.mp3?c:p&&p.file?p:null;return{st:rec?'stale':'none',rec};
}
const MISSING=['none','stale','temp'];

/* ---------- what is running now: a bar at the top of the screen, one line for making sounds and one for the upload ----------
   (Ammar, 2026-12-25) It stays while the work goes on, wherever in the app, and afterwards says how it ended until it is closed.
   A job: {st, title, done, left, bad, what, since, until, reset, acts, stop, stopText}; reset: when the daily limit starts again; st: run · wait · stopping · done · off · err · sleep (goes on by itself at «next») */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const dock=(()=>{
  const J={},R={},WORK=['run','wait','stopping'],ICON={done:'✓',off:'■',err:'!',sleep:'☾'};let root=null,high=0,timer=0,every=0,lock=null,noLock=false;const seen=new Set();
  const on=k=>!!J[k]&&WORK.includes(J[k].st),any=()=>Object.keys(J).some(on);
  const secs=t=>Math.max(0,Math.round(t/1000));
  const stateText=j=>j.st==='wait'?`ينتظر، ويكمل بعد ${secs(j.until-Date.now())} ث`:j.st==='run'?'يعمل الآن':j.st==='stopping'?'يتوقّف بعد المقطع الحالي':j.st==='done'?'انتهى':j.st==='sleep'?'ينتظر تجديد الرصيد':'متوقّف';
  const put=(e,t)=>{t=t||'';if(e._t!==t){e._t=t;e.textContent=t}e.hidden=!t};
  function row(k){
    if(R[k])return R[k];
    if(!root){root=h('div',{id:'jobbar',hidden:true});document.body.prepend(root);
      if(window.ResizeObserver)new ResizeObserver(()=>{const y=root.offsetHeight,d=y-high;if(!d)return;high=y;document.documentElement.style.setProperty('--jobh',y+'px');
        /* the studio keeps its place itself (no scroll anchoring there): a bar that grows must not push the row she is looking at */
        const s=document.querySelector('.studio');if(s&&s.offsetParent&&scrollY>0)window.scrollBy({top:d,behavior:'instant'})}).observe(root)}
    const x={icon:h('span',{class:'jb-i','aria-hidden':'true'}),title:h('b',{}),state:h('span',{class:'jb-s',role:'status'}),done:h('span',{class:'jb-n'}),left:h('span',{class:'jb-n'}),bad:h('span',{class:'jb-n'}),via:h('span',{class:'jb-v'}),time:h('span',{}),what:h('div',{class:'jb-w'}),reset:h('div',{class:'jb-z'}),bar:h('i',{}),
      acts:h('span',{class:'jb-a'}),stop:h('button',{class:'jb-b',type:'button',onclick:()=>J[k].stop&&J[k].stop()}),x:h('button',{class:'jb-b jb-x',type:'button',text:'×','aria-label':'إغلاق',onclick:()=>{delete J[k];paint()}})};
    x.el=h('div',{class:'jb','data-job':k},x.icon,h('div',{class:'jb-m'},h('div',{class:'jb-t'},x.title,x.state),h('div',{class:'jb-c'},x.done,x.left,x.bad,x.time,x.via),x.what,x.reset),h('div',{class:'jb-r'},x.acts,x.stop,x.x),h('div',{class:'jb-p','aria-hidden':'true'},x.bar));
    root.append(x.el);return R[k]=x}
  function paint(){
    for(const k of['gen','in','up']){const j=J[k];if(!j){if(R[k])R[k].el.hidden=true;continue}
      const x=row(k),work=WORK.includes(j.st),total=j.done+j.left+(j.bad||0);x.el.hidden=false;x.el.dataset.st=j.st;
      put(x.icon,ICON[j.st]||' ');put(x.title,j.title);
      /* the seconds are for the eye only: a screen reader hears each change of state once */
      x.state.setAttribute('aria-live',j.st==='wait'?'off':'polite');put(x.state,stateText(j));
      put(x.done,`اكتمل ${j.done}`);put(x.left,`بقي ${j.left}`);put(x.bad,j.bad?`تعذّر ${j.bad}`:'');put(x.time,j.st==='run'&&j.since?`منذ ${secs(Date.now()-j.since)} ث`:'');put(x.via,work&&j.via);put(x.what,j.what);put(x.reset,j.next?j.next>Date.now()?`يتابع تلقائياً بعد ${D.timeLeft(j.next)}`:'يبدأ الآن…':!j.reset?'':j.reset>Date.now()?`يتجدّد الرصيد بعد ${D.timeLeft(j.reset)}`:'تجدّد الرصيد، ويمكنكِ المتابعة الآن.');
      x.bar.style.width=(total?Math.round((total-j.left)/total*100):0)+'%';
      put(x.stop,work&&j.stop?j.stopText||'إيقاف':'');x.x.hidden=work;
      if(x.a!==j.acts){x.a=j.acts;x.acts.replaceChildren(...(j.acts||[]).map(([t,fn])=>h('button',{class:'jb-b',type:'button',text:t,onclick:fn})))}}
    if(root){root.hidden=!Object.keys(J).length;for(const f of seen)f()}
    const wait=any()?500:Object.values(J).some(j=>j.reset||j.next)?15e3:0;if(wait!==every){clearInterval(timer);every=wait;timer=wait?setInterval(paint,wait):0}
    awake()}
  /* a phone that turns its screen off stops the page, and the work with it */
  async function awake(){
    if(any()&&!lock&&!noLock&&navigator.wakeLock&&document.visibilityState==='visible'){lock='…';try{const l=lock=await navigator.wakeLock.request('screen');l.addEventListener('release',()=>{if(lock===l)lock=null});if(!any())awake()}catch{lock=null;noLock=true}}
    else if(!any()&&lock&&lock!=='…'){const l=lock;lock=null;l.release().catch(()=>{})}}
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){noLock=false;if(any())paint()}});
  window.addEventListener('beforeunload',e=>{if(any()){e.preventDefault();e.returnValue=''}});
  return{set:(k,x)=>{J[k]={...(J[k]||{done:0,left:0,bad:0}),...x};paint()},new:(k,x)=>{J[k]={done:0,left:0,bad:0,acts:null,...x};paint()},get:k=>J[k],drop:k=>{delete J[k];paint()},on,seen};
})();
/* a wait of the generator, shown with its seconds; a stop ends it at once */
async function rest(ms,why,stopped){
  const until=Date.now()+ms;dock.set('gen',{st:'wait',until,what:why});
  while(Date.now()<until&&!stopped())await sleep(Math.min(250,Math.max(20,until-Date.now())));
  if(!stopped())dock.set('gen',{st:'run',since:Date.now()});
}
/* a request that never answers (a phone that was asleep, a lost connection) must not hold the studio: it ends after ms, or when
   the learner stops it. ctls: what a stop aborts */
const genCtls=new Set(),ghCtls=new Set();
async function timed(ms,ctls,fn){
  const c=new AbortController();let slow=false;ctls.add(c);const t=setTimeout(()=>{slow=true;c.abort()},ms);
  try{return await fn(c.signal)}
  catch(e){if(slow)throw{code:'slow',message:'لم يصل ردّ من الخادم. تحقّقي من الاتصال.'};if(c.signal.aborted)throw{code:'stopped',message:'أُوقف'};if(e instanceof TypeError)throw{code:'net',message:'انقطع الاتصال بالخادم. تحقّقي من الإنترنت.'};throw e}
  finally{clearTimeout(t);ctls.delete(c)}
}

/* ---------- Gemini TTS ---------- */
async function listModels(){
  const r=await fetch(D.API+'models?pageSize=200&key='+encodeURIComponent(S.key));if(!r.ok)throw{code:r.status===400||r.status===403?'bad_key':'net',message:'HTTP '+r.status};
  return((await r.json()).models||[]).map(m=>m.name.replace(/^models\//,'')).filter(n=>/tts/i.test(n));
}
/* raw 16-bit PCM, or a WAV file (newer models): its header must not be played as sound */
function pcmOf(u,rate){
  const tag=i=>String.fromCharCode(...u.subarray(i,i+4)),dv=new DataView(u.buffer,u.byteOffset,u.length);let from=0,to=u.length;
  if(u.length>44&&tag(0)==='RIFF'&&tag(8)==='WAVE')for(let i=12;i+8<=u.length;){const n=dv.getUint32(i+4,true);
    if(tag(i)==='fmt ')rate=dv.getUint32(i+12,true);
    if(tag(i)==='data'){from=i+8;to=Math.min(u.length,from+n);break}
    i+=8+n+(n&1)}
  const pcm=new Int16Array((to-from)>>1);for(let i=0;i<pcm.length;i++)pcm[i]=dv.getInt16(from+2*i,true);
  return{pcm,rate};
}
async function tts(it,stopped){
  let old=false;
  for(let attempt=1;;attempt++){
    const{r,j,body}=await timed(200e3,genCtls,async signal=>{const r=await D.gfetch('models/'+encodeURIComponent(it.model)+':generateContent',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(request(it,old))},{model:it.model,key:it.apiKey});return r.ok?{r,j:await r.json()}:{r,body:await r.text()}});
    if(r.ok){const p=(((j.candidates||[])[0]||{}).content||{}).parts||[];const a=p.find(x=>x.inlineData);
      if(!a)throw new Error('لم يصل صوت في الردّ');
      const rate=+((a.inlineData.mimeType||'').match(/rate=(\d+)/)||[])[1]||24000;
      return pcmOf(Uint8Array.from(atob(a.inlineData.data),c=>c.charCodeAt(0)),rate)}
    if(r.status===400&&newTts(it.model)&&!old&&!/API.?key/i.test(body)){old=true;continue} /* a field this model does not know: ask the older way once */
    if(r.status===429)D.keyOut(it.apiKey||S.key,it.model,body); /* for the list of keys and the other requests of the app */
    let msg=body.slice(0,300);try{msg=JSON.parse(body).error.message||msg}catch{}
    if(r.status===429&&/limit:\s*0\b|free_tier/i.test(body)&&/limit:\s*0\b/.test(body))throw{code:'quota_model',message:`مفتاحكِ المجاني لا يتيح النموذج ${it.model}. اختاري gemini-2.5-flash-preview-tts من «النموذج» وأعيدي المحاولة.`};
    if(r.status===429&&/per.?day|PerDay|daily/i.test(body))throw{code:'quota_day',message:'انتهى حدّ اليوم لهذا النموذج. ما وُلّد محفوظ.'};
    if([400,401,403].includes(r.status)&&/API.?key|PERMISSION_DENIED|UNAUTHENTICATED/i.test(body))throw{code:'bad_key',message:'لم يقبل Google أحد المفاتيح.'};
    const hint=+((body.match(/"retryDelay":\s*"(\d+)/)||[])[1]||0);
    if((r.status===429||r.status>=500)&&attempt<6&&!stopped()){const w=Math.min(120,Math.max(hint+2,15*2**(attempt-1)));await rest(w*1000,`الخادم يطلب الانتظار (${r.status}): ${msg.slice(0,120)}`,stopped);if(stopped())throw{code:'stopped',message:'أُوقف'};continue}
    throw{code:r.status===429?'quota':r.status>=500||r.status===404?'down':'net',message:`HTTP ${r.status}: ${msg}`};
  }
}
/* ---------- the alphabet page: many pieces in one recording, cut at the pauses ---------- */
/* the stretches of sound [from,to] in 10 ms frames; th: loudness limit, gap: shortest pause between two pieces */
function stretches(en,th,gap,min){
  const out=[];for(let f=0;f<en.length;f++)if(en[f]>th){const l=out[out.length-1];if(l&&f-l[1]<=gap)l[1]=f+1;else out.push([f,f+1])}
  return out.filter(([a,b])=>b-a>=min);
}
/* {segs, sure}. sure: exactly n pieces, with pauses clearly longer than any gap inside a piece. Several limits are tried, because
   sounds like «sch» or «f» are much quieter than vowels; the cut with the clearest pauses wins */
function energy(pcm,rate){
  const fr=Math.round(rate*.01),F=Math.floor(pcm.length/fr),en=new Float32Array(F);let peak=1;
  for(let f=0;f<F;f++){let m=0;for(let i=f*fr;i<(f+1)*fr;i++)m+=pcm[i]*pcm[i];en[f]=Math.sqrt(m/fr);if(en[f]>peak)peak=en[f]}
  return{fr,en,peak};
}
function cutPieces(pcm,rate,n){
  const{fr,en,peak}=energy(pcm,rate);
  let best=null;
  for(const k of[.012,.02,.03,.045,.07])for(const gap of[16,22,30,40,55])for(const min of[3,6]){
    const segs=stretches(en,peak*k,gap,min);if(segs.length!==n)continue;
    let pause=1e9;for(let i=1;i<n;i++)pause=Math.min(pause,segs[i][0]-segs[i-1][1]);
    const score=pause/gap;if(!best||score>best.score)best={segs,score}}
  const sure=!!best&&best.score>=1.15&&best.segs.every(([a,b])=>b-a<=250),segs=sure?best.segs:stretches(en,peak*.02,25,4);
  return{sure,segs:segs.map(([a,b])=>[a*fr,b*fr])};
}
/* A text with a comma or a full stop inside has a pause of its own, sometimes as long as the one after it. So the stretches are
   shared out by the texts: how long each should last, how many pauses it may hold, and the longest pauses as borders.
   {segs, map, sure}: map[i] is the text that stretch i belongs to */
const inside=t=>(t.trim().replace(/[.!?…]+$/,'').match(/[.,;:!?…–]+(?=\s)/g)||[]).length;
function cutTexts(pcm,rate,texts,quick){ /* quick: only the map, not how sure it is */
  const{fr,en,peak}=energy(pcm,rate),segs=stretches(en,peak*.02,14,4),m=segs.length,n=texts.length;if(m<n/2)return null;
  const gap=segs.slice(1).map((x,i)=>x[0]-segs[i][1]),ref=n>1?[...gap].sort((a,b)=>b-a)[Math.min(n-2,gap.length-1)]||100:100,size=t=>t.replace(/[^\p{L}\p{N}]/gu,'').length+3;
  const unit=segs.reduce((t,[a,b])=>t+b-a,0)/texts.reduce((t,x)=>t+size(x),0),stops=texts.map(inside),want=texts.map((t,i)=>size(t)*unit+stops[i]*45);
  const off=(a,b,k)=>Math.log((segs[b][1]-segs[a][0]+12)/(want[k]+12));
  const cost=(a,b,k)=>{let c=1.5*off(a,b,k)**2,long=0;for(let i=a;i<b;i++){c+=Math.min(gap[i]/ref,1.5)**2;if(gap[i]>30)long++}return c+1.5*Math.max(0,long-stops[k])};
  /* the cheapest way to share them out. Gemini may leave a text out, or say one twice: both are possible at a price (LOST, EXTRA),
     and then the cut is never sure. ban: a border that may not be used, to see how clear it is */
  const LOST=1.6,EXTRA=1.3;
  const solve=(ban,price=1)=>{
    const row=Array.from({length:n+1},()=>Array(m+1).fill(Infinity)),back=row.map(r=>r.map(()=>null));row[0][0]=0;
    const put=(k,e,c,from)=>{if(c<row[k][e]){row[k][e]=c;back[k][e]=from}};
    for(let k=0;k<=n;k++)for(let e=0;e<=m;e++){const c=row[k][e];if(c===Infinity)continue;
      if(e<m)put(k,e+1,c+EXTRA*price,[k,e,-1]);
      if(k===n)continue;put(k+1,e,c+LOST*price,[k,e,-1]);
      for(let z=e+1;z<=Math.min(m,e+25);z++){if(z<m&&z===ban)continue;put(k+1,z,c+cost(e,z-1,k)+(z<m?1.2*Math.max(0,1-gap[z-1]/ref)**2:0),[k,e,k])}}
    if(row[n][m]===Infinity)return null;
    const map=Array(m).fill(-1);let k=n,e=m,lost=0;while(k||e){const[pk,pe,t]=back[k][e];if(t>=0)for(let i=pe;i<e;i++)map[i]=t;else if(pk<k)lost++;k=pk;e=pe}
    return{c:row[n][m],map,odd:lost>0||map.includes(-1)}};
  const best=solve(-1);if(!best)return null;
  const map=best.map;let clear=Infinity;
  if(!quick)for(let e=1;e<m;e++)if(map[e]!==map[e-1]){const o=solve(e);if(o)clear=Math.min(clear,o.c-best.c)}
  const sure=!quick&&!best.odd&&clear>=.4&&!solve(-1,.6).odd&&texts.every((_,k)=>Math.abs(off(map.indexOf(k),map.lastIndexOf(k),k))<Math.log(2.2));
  /* short pauses inside a text are nothing to look at */
  const out=[],to=[];segs.forEach((x,i)=>{if(i&&map[i]===map[i-1]&&gap[i-1]<25)out[out.length-1][1]=x[1];else{out.push([...x]);to.push(map[i])}});
  return{segs:out.map(([a,b])=>[a*fr,b*fr]),map:to,sure};
}
/* texts without a pause inside keep the plain cut when it is clear */
function cutList(pcm,rate,texts){
  const plain=cutPieces(pcm,rate,texts.length);if(plain.sure&&!texts.some(inside))return plain;
  return cutTexts(pcm,rate,texts)||{...plain,sure:false};
}
/* neighbouring stretches of one text put together: [{k, seg}], in order; k: text number, -1 for one left out */
function joined(segs,map){
  const out=[];segs.forEach(([a,b],i)=>{const k=map?map[i]:i,l=out[out.length-1];if(l&&k>=0&&l.k===k)l.seg[1]=b;else out.push({k,seg:[a,b]})});return out;
}
async function saveCut(list,r){
  const parts=joined(r.segs,r.map),segs=parts.map(x=>x.seg);
  for(let i=0;i<parts.length;i++){const it=list[parts[i].k];if(it)await saveClip(it,piece(r.pcm,r.rate,segs,i),r.rate)}
}
/* one piece: air on both sides (never into the next piece), so a quiet beginning or end is not lost, and soft edges */
function piece(pcm,rate,segs,i){
  const[a,b]=segs[i],lo=i?Math.floor((segs[i-1][1]+a)/2):0,hi=i+1<segs.length?Math.floor((b+segs[i+1][0])/2):pcm.length;
  return pcm.slice(Math.max(lo,a-Math.round(rate*.15)),Math.min(hi,b+Math.round(rate*.35)));
}
/* silence around a clip: many players swallow the first and last tenth of a second */
function padded(pcm,rate){
  const f=Math.min(Math.round(rate*.012),pcm.length>>1),n=Math.round(rate*.1),out=new Int16Array(n+pcm.length+Math.round(rate*.3));out.set(pcm,n);
  for(let k=0;k<f;k++){out[n+k]=out[n+k]*k/f;const e=n+pcm.length-1-k;out[e]=out[e]*k/f}
  return out;
}
const saveClip=async(it,pcm,rate,{even=true,voices=it.voices}={})=>db.put({id:it.id,file:it.file,text:it.text,key:it.key,model:it.model,voices,seconds:Math.round(pcm.length/rate*10)/10,made:new Date().toISOString(),mp3:await mp3(padded(pcm,rate),rate,even)});
/* one request for the list. The recording itself is kept (raw:…), so an unclear cut is put right by ear without a new request */
async function genAbc(list,stopped){
  const m=list[0],style=m.style+(m.ipa?` Pronunciation in order: ${list.map(it=>`[${it.ipa}]`).join(' ')}.`:'')+(newTts(m.model)?'':' Make a pause of about one second after each one.');
  const{pcm,rate}=await tts({model:m.model,apiKey:m.apiKey,body:old=>abcRequest(m.model,style,list.map(it=>it.say),old)},stopped);
  const raw={id:'raw:'+list[0].id,ids:list.map(it=>it.id),model:m.model,pcm,rate,map:null,...cutList(pcm,rate,list.map(it=>it.say)),made:new Date().toISOString()};
  await db.put(raw);
  if(!raw.sure)return 0;
  await saveCut(list,raw);
  return list.length;
}
/* ---------- two listening exercises in one recording ----------
   No more than two: they last about a minute each, and Gemini voices were reported to drift in recordings longer than two minutes.
   One recording holds two voices, so two dialogues share theirs; two texts for one speaker keep their own */
const speakersOf=it=>{const m=new Map();for(const l of it.lines)if(!m.has(l.speaker))m.set(l.speaker,l.gender==='m'?'m':'f');return[...m]};
/* the voices of each of the two, or null when they cannot share a recording */
function pairVoices(a,b){
  const A=speakersOf(a),B=speakersOf(b);if(A.length!==B.length||A.length>2)return null;
  if(A.length===1)return[a.voices,b.voices];
  const mixed=x=>x[0][1]!==x[1][1];if(mixed(A)!==mixed(B)||!mixed(A)&&A[0][1]!==B[0][1])return null;
  const slot=(x,i)=>mixed(x)?x[i][1]:i,out={}; /* a voice for each gender, or first and second speaker of one gender */
  /* set: a character of the course, or a text whose other parts have this voice too */
  const set=(it,n)=>FIXED[n]||it.keepVoices;
  for(const first of[true,false])for(const[x,it]of[[A,a],[B,b]])for(let i=0;i<2;i++){const n=x[i][0],k=slot(x,i),v=it.voices[n];
    if(first?!set(it,n):set(it,n)||out[k])continue;
    if(out[k]&&out[k]!==v)return null; /* two characters of the course, each with a voice of its own */
    out[k]=v}
  if(out[slot(A,0)]===out[slot(A,1)])return null;
  return[A,B].map(x=>Object.fromEntries(x.map(([n],i)=>[n,out[slot(x,i)]])));
}
function pairUp(list){
  const pairs=[],rest=[...list],single=[];
  while(rest.length){const a=rest.shift(),k=rest.findIndex(b=>b.lv===a.lv&&pairVoices(a,b));if(k<0)single.push(a);else pairs.push([a,rest.splice(k,1)[0]])}
  return{pairs,single};
}
function pairRequest(model,list,voices,old){
  const vs=[...new Set(voices.flatMap(v=>Object.values(v)))],name=v=>'Speaker'+(vs.indexOf(v)+1),voice=v=>({prebuiltVoiceConfig:{voiceName:v}}),two=vs.length===2;
  const speechConfig=two?{multiSpeakerVoiceConfig:{speakerVoiceConfigs:vs.map(v=>({speaker:name(v),voiceConfig:voice(v)}))}}:{voiceConfig:voice(vs[0])};
  if(newTts(model)&&!old)return{contents:[{parts:list.flatMap((it,i)=>it.lines.map((l,k)=>({text:l.de+(!i&&k===it.lines.length-1?' <long pause>':''),speechMetadata:{...(two?{speaker:name(voices[i][l.speaker])}:{}),style:it.style}})))}],
    generationConfig:{responseModalities:['AUDIO'],speechConfig:{languageCode:LANG.bcp,...speechConfig}}};
  return{contents:[{parts:[{text:`Perform the following two separate recordings exactly as written, one after the other. Never read the speaker names or these directions aloud. Stay completely silent for three seconds between the first and the second recording, and make only short pauses inside each.\nFirst recording: ${list[0].style}\nSecond recording: ${list[1].style}\n\n${list.map((it,i)=>it.lines.map(l=>`${two?name(voices[i][l.speaker])+': ':''}${l.de}`).join('\n')).join('\n\n\n')}`}]}],
    generationConfig:{responseModalities:['AUDIO'],speechConfig}};
}
const wordsOf=it=>it.lines.map(l=>l.de).join(' ').split(/\s+/).length;
/* The pause between the two. A line can hold a pause as long as this one, so the lines of both are laid along the stretches of
   sound (how long each should last) and every pause gets a cost: how badly the lines fit with the border there, less its length.
   Checked on the published Gemini clips, put together with pauses of 0.5 to 1.6 s.
   cuts: the likely pauses, best first, as [end of the first, start of the second]; from, to: where the sound begins and ends */
function cutPair(pcm,rate,list){
  const{fr,en,peak}=energy(pcm,rate),segs=stretches(en,peak*.02,14,4),m=segs.length,T=list.flatMap(it=>it.lines.map(l=>l.de)),n1=list[0].lines.length,INF=Infinity;
  if(!m)return{cuts:[],sure:false,from:0,to:pcm.length};
  const from=segs[0][0],to=segs[m-1][1],gap=segs.slice(1).map((x,i)=>x[0]-segs[i][1]);
  const size=t=>[...t.matchAll(/\p{L}|\p{N}/gu)].reduce((n,[c])=>n+(/\p{N}/u.test(c)?4:1),3),stops=T.map(inside),w=T.map((t,k)=>size(t)+stops[k]*4),unit=(to-from)/(w.reduce((x,y)=>x+y,0)+T.length*6);
  const fit=(a,b,k)=>{let long=0;for(let i=a;i<b;i++)if(gap[i]>30)long++;return 3*Math.log((segs[b][1]-segs[a][0]+15)/(w[k]*unit+15))**2+.3*Math.max(0,long-stops[k])},edge=i=>.5*Math.max(0,1-gap[i]/50);
  let f=Array(m+1).fill(INF),g=Array(m+1).fill(INF);f[0]=0;g[m]=0; /* f: the first exercise ends before stretch e; g: the second begins there */
  for(let k=0;k<n1;k++){const n=Array(m+1).fill(INF);for(let e=k+1;e<=m;e++)for(let a=Math.max(k,e-25);a<e;a++)if(f[a]<INF)n[e]=Math.min(n[e],f[a]+fit(a,e-1,k)+(a?edge(a-1):0));f=n}
  for(let k=T.length-1;k>=n1;k--){const n=Array(m+1).fill(INF);for(let a=0;a<m;a++)for(let e=a+1;e<=Math.min(m,a+25);e++)if(g[e]<INF)n[a]=Math.min(n[a],g[e]+fit(a,e-1,k)+(e<m?edge(e-1):0));g=n}
  const cuts=gap.map((n,i)=>({a:segs[i][1],b:segs[i+1][0],n,c:f[i+1]+g[i+1]-2*Math.min(n,200)/100})).filter(x=>x.c<INF).sort((x,y)=>x.c-y.c).slice(0,5);
  /* sure: clearly the best one, and also the longest pause near the place the word counts give */
  const[w1,w2]=list.map(wordsOf),want=from+(to-from)*w1/(w1+w2),[c,d]=cuts,longest=Math.max(0,...segs.slice(1).map((x,i)=>Math.abs((segs[i][1]+x[0])/2-want)<=(to-from)*.2?gap[i]:0));
  const sure=!!c&&c.n>=80&&c.n>=longest&&(!d||d.c-c.c>.5)&&(c.a-from)>=w1*20&&(to-c.b)>=w2*20; /* at least 0.2 s a word: nothing was left out */
  /* fewer than five fit the lines: the longest pauses near the middle place are offered too */
  const more=gap.map((n,i)=>({a:segs[i][1],b:segs[i+1][0],n})).filter(x=>Math.abs((x.a+x.b)/2-want)<=(to-from)*.2&&!cuts.some(y=>y.a===x.a)).sort((x,y)=>y.n-x.n).slice(0,5-cuts.length);
  return{cuts:[...cuts,...more].map(x=>[x.a*fr,x.b*fr]),sure,from:from*fr,to:to*fr,v:2};
}
/* the pause nearest to a place in the recording, or the place itself when there is none within 1.5 s */
function pauseAt(pcm,rate,at){
  const{fr,en,peak}=energy(pcm,rate),segs=stretches(en,peak*.02,14,4),x=at/fr;let best=null;
  for(let i=1;i<segs.length;i++){const a=segs[i-1][1],b=segs[i][0],d=x<a?a-x:x>b?x-b:0;if(d<=150&&(!best||d<best.d))best={d,a,b}}
  return best?[best.a*fr,best.b*fr]:[at,at];
}
async function savePair(list,raw,[a,b]){
  const segs=[[raw.from,a],[b,raw.to]];
  for(let i=0;i<2;i++)if(list[i])await saveClip(list[i],piece(raw.pcm,raw.rate,segs,i),raw.rate,{even:false,voices:raw.voices[i]});
}
async function genPair(list,stopped){
  const model=list[0].model,voices=pairVoices(...list),{pcm,rate}=await tts({model,apiKey:list[0].apiKey,body:old=>pairRequest(model,list,voices,old)},stopped);
  const raw={id:'raw:'+list[0].id,pair:true,ids:list.map(it=>it.id),model,voices,pcm,rate,...cutPair(pcm,rate,list),made:new Date().toISOString()};
  await db.put(raw);if(!raw.sure)return 0;
  await savePair(list,raw,raw.cuts[0]);return 2;
}
/* requests: each group on its own, at most PER_REQUEST pieces, evenly filled */
function abcBatches(list){
  const out=[];for(const lv of new Set(list.map(it=>it.lv)))for(const g of Object.keys(ABC_NAME)){const xs=list.filter(it=>it.lv===lv&&it.group===g),k=Math.ceil(xs.length/PER_REQUEST),n=Math.ceil(xs.length/(k||1));for(let i=0;i<xs.length;i+=n)out.push(xs.slice(i,i+n))}
  return out;
}
/* loudness: scale to a peak of about -1.5 dBFS, then MP3 64 kb/s mono (same as the terminal tool).
   even: short clips of one set; the same average loudness for all, so no letter is louder than its neighbour */
let lameP=null;
const loadLame=()=>lameP||(lameP=new Promise((res,rej)=>{if(window.lamejs&&window.lamejs.Mp3Encoder)return res();const s=document.createElement('script');s.src='js/vendor/lame.min.js';s.onload=()=>res();s.onerror=()=>rej(new Error('lame.min.js'));document.head.append(s)}));
function evenGain(pcm,rate,peak){
  const fr=Math.round(rate*.01),e=[];for(let i=0;i+fr<=pcm.length;i+=fr){let m=0;for(let k=i;k<i+fr;k++)m+=pcm[k]*pcm[k];e.push(m/fr)}
  e.sort((a,b)=>b-a);const top=e.slice(0,Math.max(1,e.length>>2)),rms=Math.sqrt(top.reduce((a,b)=>a+b,0)/top.length)||1;
  return Math.min(8,5200/rms,30000/peak); /* 5200 = −16 dBFS */
}
function leveled(pcm,rate,even){
  let peak=1;for(let i=0;i<pcm.length;i++){const v=Math.abs(pcm[i]);if(v>peak)peak=v}
  const g=even?evenGain(pcm,rate,peak):Math.min(4,27500/peak),s=new Int16Array(pcm.length);for(let i=0;i<pcm.length;i++)s[i]=Math.max(-32768,Math.min(32767,Math.round(pcm[i]*g)));
  return s;
}
/* to listen at once: no waiting for the MP3 */
function wav(pcm,rate,even){
  const v=new DataView(new ArrayBuffer(44)),t=(o,x)=>[...x].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0))),n=pcm.length*2;
  t(0,'RIFF');v.setUint32(4,36+n,true);t(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);t(36,'data');v.setUint32(40,n,true);
  return new Blob([v,leveled(pcm,rate,even)],{type:'audio/wav'});
}
/* where each line begins, in seconds (null: not found) */
async function lineTimes(src,texts){
  const buf=src instanceof Blob?await src.arrayBuffer():await(await fetch(src)).arrayBuffer(),R=24000,x=(await new OfflineAudioContext(1,1,R).decodeAudioData(buf)).getChannelData(0);
  const pcm=new Int16Array(x.length);for(let i=0;i<x.length;i++)pcm[i]=x[i]*32767;
  const c=cutTexts(pcm,R,texts,true);return texts.map((_,k)=>{const i=c?c.map.indexOf(k):-1;return i<0?null:c.segs[i][0]/R});
}
async function mp3(pcm,rate,even){
  await loadLame();
  const s=leveled(pcm,rate,even);let last=performance.now();
  const enc=new window.lamejs.Mp3Encoder(1,rate,64),out=[];
  for(let i=0;i<s.length;i+=1152){const b=enc.encodeBuffer(s.subarray(i,i+1152));if(b.length)out.push(b);
    if(performance.now()-last>40){await sleep(0);last=performance.now()}} /* the screen stays alive on a phone */
  const f=enc.flush();if(f.length)out.push(f);
  return new Blob(out,{type:'audio/mpeg'});
}

/* ---------- GitHub: one commit with the clips and the merged manifest ---------- */
function repoGuess(){const m=location.hostname.match(/^([^.]+)\.github\.io$/);const r=location.pathname.split('/').filter(Boolean)[0];return m&&r?`${m[1]}/${r}`:LANG.app.repo}
const b64=async blob=>{const u=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode(...u.subarray(i,i+0x8000));return btoa(s)};
const utf8b64=str=>{const u=new TextEncoder().encode(str);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode(...u.subarray(i,i+0x8000));return btoa(s)};
async function gh(token,method,url,body){
  /* a phone's connection comes and goes: each step may be asked again, a repeated one changes nothing */
  for(let k=1;;k++)try{return await timed(90e3,ghCtls,signal=>gh1(token,method,url,body,signal))}catch(e){if(k>2||!['net','slow','busy'].includes(e.code))throw e;await sleep(2000*k)}
}
async function gh1(token,method,url,body,signal){
  const r=await fetch('https://api.github.com/'+url,{method,signal,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  if(r.status===404&&method==='GET')return null;
  if(!r.ok){const t=(await r.text()).slice(0,200);throw Object.assign(new Error(r.status===401?'رمز GitHub غير صالح أو انتهت صلاحيته.':r.status===403||r.status===404?'الرمز لا يملك صلاحية الكتابة على هذا الريبو (Contents: Read and write).':`GitHub ${r.status}: ${t}`),{code:r.status>=500?'busy':'',status:r.status})}
  return r.status===204?null:r.json();
}
/* one commit on main; edit(manifest) changes the manifest and returns the files as tree entries (sha null: deleted) */
async function commit(token,repo,message,edit){
  const ref=await gh(token,'GET',`repos/${repo}/git/ref/heads/main`);if(!ref)throw new Error('لم أجد الفرع main في '+repo);
  const head=ref.object.sha,base=(await gh(token,'GET',`repos/${repo}/git/commits/${head}`)).tree.sha;
  const cur=await gh(token,'GET',`repos/${repo}/contents/audio/manifest.json?ref=main`);
  const manifest=cur?JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(cur.content.replace(/\s/g,'')),c=>c.charCodeAt(0)))):{};
  const tree=await edit(manifest);
  const mf=await gh(token,'POST',`repos/${repo}/git/blobs`,{content:utf8b64(JSON.stringify(manifest,null,1)+'\n'),encoding:'base64'});
  tree.push({path:'audio/manifest.json',mode:'100644',type:'blob',sha:mf.sha});
  const t=await gh(token,'POST',`repos/${repo}/git/trees`,{base_tree:base,tree});
  const cm=await gh(token,'POST',`repos/${repo}/git/commits`,{message,tree:t.sha,parents:[head]});
  await gh(token,'PATCH',`repos/${repo}/git/refs/heads/main`,{sha:cm.sha});
  return cm.sha;
}
const publish=(token,repo,clips,on)=>commit(token,repo,`Add audio: ${clips.length>12?`${clips.length} clips`:clips.map(c=>c.id).join(', ')}\n\nGenerated in the app (استوديو الأصوات) with ${[...new Set(clips.map(c=>c.model))].join(', ')}.`,async manifest=>{
  const tree=[];let n=0;
  for(const c of clips){
    on(n++,c);
    const blob=await gh(token,'POST',`repos/${repo}/git/blobs`,{content:await b64(c.mp3),encoding:'base64'});
    tree.push({path:c.file,mode:'100644',type:'blob',sha:blob.sha});
    manifest[c.id]={file:c.file,text:c.text,key:c.key,model:c.model,voices:c.voices,seconds:c.seconds,made:c.made};
  }
  on(n);return tree;
});
/* takes a recording off the site; what comes back is enough for putBack (the file itself stays in the history of the repo) */
async function unpublish(token,repo,id){
  let was=null;
  await commit(token,repo,`Remove audio: ${id}\n\nDeleted in the app (استوديو الأصوات)`,async manifest=>{
    const entry=manifest[id];if(!entry)throw new Error('هذا التسجيل غير موجود على الموقع.');
    delete manifest[id];const f=await gh(token,'GET',`repos/${repo}/contents/${entry.file}?ref=main`);was={entry,sha:f&&f.sha};
    return f&&!Object.values(manifest).some(x=>x.file===entry.file)?[{path:entry.file,mode:'100644',type:'blob',sha:null}]:[];
  });
  return was;
}
const putBack=(token,repo,id,{entry,sha})=>commit(token,repo,`Restore audio: ${id}`,async manifest=>{manifest[id]=entry;return sha?[{path:entry.file,mode:'100644',type:'blob',sha}]:[]});

/* ---------- the branch «audio-pending»: the job on GitHub leaves its recordings there, the studio fetches them (docs/audio-auto.md) ----------
   This device writes two small files: the plan (auto.json) and what it holds or threw away (device-….json) */
const Auto=window.DTAuto,AUTO='dt_studio_auto_v1',GOT='dt_studio_got_v1';
const autoGet=()=>store.get(AUTO,{}),autoSet=x=>store.set(AUTO,{...autoGet(),...x});
const pendRef=async(token,repo)=>{const r=await gh(token,'GET',`repos/${repo}/git/ref/heads/${Auto.BRANCH}`);return r?r.object.sha:''};
async function pendRead(repo,sha,path,type='json'){
  return timed(120e3,ghCtls,async signal=>{const r=await fetch(`https://raw.githubusercontent.com/${repo}/${sha}/${path}`,{signal});if(r.status===404)return null;if(!r.ok)throw new Error('GitHub '+r.status);return r[type]()});
}
/* files: {path: text}. The job may write at the same moment: then once more on top of its commit */
async function pendWrite(token,repo,files,message){
  for(let k=1;;k++)try{
    const head=await pendRef(token,repo),base=head?(await gh(token,'GET',`repos/${repo}/git/commits/${head}`)).tree.sha:null;
    const tree=await gh(token,'POST',`repos/${repo}/git/trees`,{...(base?{base_tree:base}:{}),tree:Object.entries(files).map(([path,content])=>({path,mode:'100644',type:'blob',content}))});
    const cm=await gh(token,'POST',`repos/${repo}/git/commits`,{message,tree:tree.sha,parents:head?[head]:[]});
    if(head)await gh(token,'PATCH',`repos/${repo}/git/refs/heads/${Auto.BRANCH}`,{sha:cm.sha});else await gh(token,'POST',`repos/${repo}/git/refs`,{ref:'refs/heads/'+Auto.BRANCH,sha:cm.sha});
    return cm.sha;
  }catch(e){if(k>3||![409,422].includes(e&&e.status))throw e;await sleep(700*k)}
}
const access0=()=>{const g=store.get(GH_KEY,{});return g.token?[g.token,g.repo||repoGuess()]:null};

/* ---------- UI ---------- */
function mount(){
  const card=document.getElementById('audioCard');if(!card)return;
  /* a time that has come opens the studio by itself, wherever she is in the app; before that nothing is loaded */
  const wake=()=>{const a=autoGet(),now=Date.now();if(!S.key||!document.body.classList.contains('dev')||opened||window.DT_AUTO_JOB)return;
    if(a.resume&&now>=a.resume.at||a.app&&Auto.due({...a,runNow:0},a.lastApp,now))open();else if(a.resume&&!dock.get('gen'))sleeping()};
  setInterval(wake,60e3);setTimeout(wake,4000);
  card.replaceChildren(h('h2',{class:'h2',style:'margin-top:0',text:'أصوات تمارين الاستماع'}),
    h('p',{class:'why',text:'تولّد أصواتاً طبيعية لكل تمارين الاستماع في الدروس بمفتاح Gemini الخاص بكِ، ثم ترفعينها إلى الموقع ليسمعها كل المستخدمين. بدونها يقرأ التطبيق النص بصوت الجهاز.'}),
    h('button',{class:'btn',type:'button',text:'افتحي استوديو الأصوات',onclick:open}));
}
let opened=false;
/* the bar while the rest of a list waits for the daily limit */
function sleeping(){
  const r=autoGet().resume;if(!r)return;
  dock.new('gen',{st:'sleep',title:'توليد الأصوات',left:r.ids.length,next:r.at,what:'أبقي التطبيق مفتوحاً، أو افتحيه بعد التجديد فيتابع وحده.',acts:[['إلغاء',()=>{autoSet({resume:null});dock.drop('gen')}]]});
}
async function open(){
  if(opened)return;opened=true;try{await open1()}finally{opened=!!document.querySelector('#audioCard .studio-tabs')}
}
async function open1(){
  const card=document.getElementById('audioCard');
  if(!S.key){D.needKey();return}
  const box=h('div',{class:'studio'},h('div',{class:'typing',text:'أجهّز القائمة…'}));card.replaceChildren(h('h2',{class:'h2',style:'margin-top:0',text:'استوديو الأصوات'}),box);
  let models=[];try{models=await listModels()}catch(e){box.replaceChildren(h('p',{class:'why',text:'تعذّر جلب النماذج: '+D.failMsg(e)}));return}
  if(!models.length){box.replaceChildren(h('p',{class:'why',text:'مفتاحكِ لا يتيح أي نموذج لتحويل النص إلى صوت (TTS).'}));return}
  const pref=PREF_MODELS.find(m=>models.includes(m))||models[0];
  const abcPref=ABC_MODELS.find(m=>models.includes(m))||pref;let model=abcPref,abcModel=abcPref;
  const modelSel=h('select',{dir:'ltr'},models.map(m=>h('option',{value:m,text:m,selected:m===abcPref?'':null})));
  const KINDS=[['','تمارين الاستماع'],['t-','نصوص الدروس'],['p-','تعابير الدروس'],['r-','نصوص القراءة']],SECTIONS=[...KINDS.flatMap(([k])=>LEVELS.map(l=>k+l)),'abc','start'];
  /* where she is: tab, section and filter, kept for the next visit. A section: '' all · «*t-» one kind in all levels · «t-a1» · abc · start */
  const was=store.get('dt_studio_v1',{}),okSec=v=>!v||SECTIONS.includes(v)||v[0]==='*'&&KINDS.some(([k])=>k===v.slice(1));
  let tab=['over','rec','up','set'].includes(was.tab)?was.tab:'over',sec=okSec(was.sec)?was.sec||'':'',view=was.view||'';
  const keep=()=>store.set('dt_studio_v1',{tab,sec,view});
  const kindOf=v=>v==='abc'||v==='start'?v:v?(v[0]==='*'?v.slice(1):v.slice(0,-2)):null,levelOf=v=>v&&v[0]!=='*'&&!HAND(v)?v.slice(-2):'';
  const delay=h('input',{type:'number',min:'0',max:'120',value:'8',dir:'ltr',style:'width:5em'});
  const status=h('p',{class:'hint',role:'status'});const list=h('div',{class:'studio-list'});
  const runBtn=h('button',{class:'btn',type:'button',text:'ولّدي الناقص'});
  const tok=h('input',{type:'password',dir:'ltr',autocomplete:'off',placeholder:'github_pat_…',value:store.get(GH_KEY,{}).token||''});
  const repo=h('input',{type:'text',dir:'ltr',value:store.get(GH_KEY,{}).repo||repoGuess()});
  const pubBtn=h('button',{class:'btn ghost',type:'button',text:'ارفعي الكل'}),pubOkBtn=h('button',{class:'btn',type:'button',text:'ارفعي المدقَّق'});
  const redoBtn=h('button',{class:'btn ghost',type:'button',hidden:true}),allBtn=h('button',{class:'btn ghost',type:'button',text:'استمعي للكل',hidden:true}),rawBox=h('div');
  const HAND=lv=>lv==='abc'||lv==='start',PAIRED=[...LEVELS,...LEVELS.map(l=>'t-'+l),...LEVELS.map(l=>'r-'+l)],pairLv=new Set(['c2']); /* sections made two in one request (Ammar, 2026-12-23) */
  const plan=xs=>{const one=xs.filter(it=>!it.group),{pairs,single}=pairUp(one.filter(it=>pairLv.has(it.lv)));return{batches:abcBatches(xs.filter(it=>it.group)),pairs,single:one.filter(it=>!pairLv.has(it.lv)||single.includes(it))}};
  const requests=xs=>{const p=plan(xs);return p.batches.length+p.pairs.length+p.single.length};
  /* recorded, but the cut waits for a check by ear: not asked for again */
  let waiting=new Set();const pairBox=h('input',{type:'checkbox'}),tryBtn=h('button',{class:'btn ghost',type:'button',text:'جرّبي طلباً واحداً',hidden:true});
  /* the chosen section; «*t-» is one kind in all levels */
  const secs=()=>{const v=sec;return!v?SECTIONS:v[0]==='*'?LEVELS.map(l=>v.slice(1)+l):[v]},inSec=it=>secs().includes(it.lv);
  const pairScope=()=>secs().filter(l=>PAIRED.includes(l));
  /* good recordings made by a lesser model than the one chosen now */
  let older=[];const upBtn=h('button',{class:'btn ghost',type:'button',hidden:true}),upHint=h('p',{class:'hint',hidden:true,text:'الترقية تعيد توليد النصوص نفسها بالنموذج المختار. يبقى القديم على الموقع حتى ترفعي الجديد، ويمكنكِ سماع الاثنين قبل ذلك.'});
  const pairRow=h('label',{class:'studio-mark'},pairBox,h('span',{text:'تمرينان في كل طلب'})),pairHint=h('p',{class:'hint',text:'يُقصّ التسجيل بعد وصوله إلى تمرينين. الفاصل أوضح مع gemini-3.8 وما بعده.'});
  /* a model that has stopped: until midnight Pacific time when its daily limit is reached or the key has no free requests for it,
     else for this run only */
  const downBox=h('input',{type:'checkbox',checked:''}),dayPT=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'}),outDay=new Map(),outRun=new Set();let dayHit=''; /* the day on which a daily limit was reached */
  const routeId=r=>r.k+'|'+r.m,isOut=r=>outRun.has(routeId(r))||outDay.get(routeId(r))===dayPT(),short=m=>m.replace(/^gemini-/,'').replace(/-(preview|tts)\b/g,'');
  const STOPPED=['quota_day','quota_model','quota','down'];
  /* one request, with the next lower model when this one stops. job(list): the same clips, set up for the model used.
     A recording that exists is never replaced by one of a lesser model; up: only by a better one */
  let recs={};
  async function withModel(list,up,job){
    const keys=D.keyList(),floor=Math.max(0,...list.map(it=>recs[it.id]?rank(recs[it.id].model)+(up?.5:0):0)),plan=routes(list[0].model,models,keys,downBox.checked);
    const name=r=>short(r.m)+(keys.length>1?` · المفتاح ${keys.indexOf(r.k)+1} من ${keys.length}`:'');let last=null,from=null;
    for(;;){
      const free=plan.filter(r=>!isOut(r)),r=free.find(r=>rank(r.m)>=floor||r.m===list[0].model);
      if(!r){
        if(last&&plan.length===1&&!downBox.checked)throw last;
        if(free.length)throw{code:'lower',message:'لم يُستبدل: النموذج المتاح الآن أدنى من نموذج التسجيل الموجود.'};
        throw{code:'all_out',message:outRun.size?'لم يبقَ نموذج مجاني متاح الآن، وبعضها مشغول مؤقتاً: يمكنكِ المحاولة بعد دقائق. ما وُلّد محفوظ.':'لم يبقَ نموذج مجاني متاح الآن. ما وُلّد محفوظ.'}}
      if(from)toast(`توقّف ${name(from)}، المتابعة: ${name(r)}`);
      dock.set('gen',{via:name(r)});
      const xs=r.m===list[0].model?null:await itemsOf(r.m,r.m),its=(xs?list.map(it=>xs.find(x=>x.id===it.id)):list).map(it=>({...it,apiKey:r.k}));
      try{return{made:await job(its),model:r.m}}
      catch(e){if(stop||!e||!STOPPED.includes(e.code)&&e.code!=='bad_key')throw e;last=e;from=r;if(e.code==='quota_day')dayHit=dayPT();
        if(e.code==='bad_key')for(const x of plan){if(x.k===r.k)outRun.add(routeId(x))}
        else if(e.code==='quota_day'||e.code==='quota_model')outDay.set(routeId(r),dayPT());else outRun.add(routeId(r))}
    }
  }
  /* the texts never change while the app is open: each list and each fingerprint is made once */
  const lists=new Map(),keys=new Map(),itemsOf=(m,a=m)=>{const k=m+'|'+a;if(!lists.has(k))lists.set(k,items(m,a));return lists.get(k)};
  const keyFor=async(it,m)=>{const k=it.id+'|'+m;if(!keys.has(k))keys.set(k,await it.keyOf(m));return keys.get(k)};
  const marked=new Set(),openText=new Set();let playing=0;
  let all=[],stop=false,busy=false,lastSt={};
  /* one player for the whole studio: the words to be said, and moving inside the recording to check them */
  const player=new Audio(),clock=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;let blobUrl='',ended=null;
  const seek=h('input',{type:'range',min:'0',max:'1',step:'0.05',value:'0',dir:'ltr','aria-label':'موضع التسجيل'}),timeEl=h('span',{class:'why',dir:'ltr'}),nowTitle=h('b',{}),nowText=h('div',{class:'studio-text'}),lineHint=h('p',{class:'hint',hidden:true,text:'اضغطي على سطر لسماعه من بدايته.'});
  const jump=n=>{if(isFinite(player.duration))player.currentTime=Math.min(player.duration,Math.max(0,player.currentTime+n))};
  const playBtn=h('button',{class:'mini',type:'button',text:'إيقاف مؤقت',onclick:()=>player.paused?player.play().catch(()=>toast('تعذّر التشغيل')):player.pause()});
  const step=(n,label)=>h('button',{class:'mini',type:'button',text:(n<0?'−':'+')+Math.abs(n),'aria-label':label,title:label,onclick:()=>jump(n)});
  const bar=h('div',{class:'studio-player',hidden:true},nowTitle,nowText,lineHint,h('div',{class:'studio-seek',dir:'ltr'},seek,timeEl),
    h('div',{class:'studio-steps',dir:'ltr'},step(-5,'تأخير 5 ثوانٍ'),step(-1,'تأخير ثانية'),playBtn,step(1,'تقديم ثانية'),step(5,'تقديم 5 ثوانٍ')));
  /* the player stands where the recording is: inside its row, or under the piece being checked; again after each redraw */
  const slot=h('div');let now={},lineAt=[];
  const place=()=>{for(const e of box.querySelectorAll('.studio-row.now'))e.classList.remove('now');
    const e=typeof now.at==='string'?box.querySelector(now.at):now.at&&now.at.isConnected?now.at:null;
    if(!e)slot.append(bar);else if(e.matches('.studio-row')){e.append(bar);if(!bar.hidden)e.classList.add('now')}else e.after(bar)};
  /* the line being said */
  const follow=()=>{let k=-1;lineAt.forEach((t,i)=>{if(t!=null&&t<=player.currentTime+.05)k=i});
    [...nowText.querySelectorAll('p.de')].forEach((p,i)=>{const on=i===k;if(on===p.classList.contains('on'))return;p.classList.toggle('on',on);if(on)nowText.scrollTop+=p.getBoundingClientRect().top-nowText.getBoundingClientRect().top-24})};
  const tick=()=>{const d=isFinite(player.duration)?player.duration:0;seek.max=String(d||1);seek.value=String(player.currentTime);timeEl.textContent=`${clock(player.currentTime)} / ${clock(d)}`;playBtn.textContent=player.paused?'تشغيل':'إيقاف مؤقت';follow()};
  for(const e of['timeupdate','loadedmetadata','durationchange','play','pause','ended','seeked'])player.addEventListener(e,tick);
  seek.oninput=()=>{if(isFinite(player.duration))player.currentTime=+seek.value};
  const linesEl=lines=>lines.map(l=>h('p',{class:'de',lang:'de',dir:'ltr'},lines.length>1||l.speaker!=='Beispiel'&&l.speaker!=='Alphabet'?h('b',{text:l.speaker+': '}):null,h('span',{text:l.de})));
  /* what the clip must say; letters and sounds are asked for in another spelling than the one shown */
  const textOf=it=>it.group&&it.say!==it.lines.map(l=>l.de).join(' ')?[...it.lines,{speaker:'TTS',de:it.say}]:it.lines;
  /* lines, or several texts one under the other: [{title,lines}]. opt.at: where the player stands; opt.raw, opt.off: which kept
     recording this is and where in it the sound begins; opt.part: only a part of the text is heard, so its lines have no place */
  const start=(src,title,lines,opt={})=>{if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl='';const from=src;if(src instanceof Blob)src=blobUrl=URL.createObjectURL(src);
    const texts=lines[0]&&lines[0].lines?lines:[{lines}],flat=texts.flatMap(t=>t.lines),me=now=opt;lineAt=[];lineHint.hidden=true;
    nowTitle.textContent=title;nowText.replaceChildren(...texts.flatMap(t=>[t.title?h('b',{class:'studio-part',text:t.title}):null,...linesEl(t.lines)]).filter(Boolean));nowText.scrollTop=0;bar.hidden=false;place();bar.scrollIntoView({block:'nearest'});player.src=src;
    if(flat.length>1&&!opt.part)lineTimes(from,flat.map(l=>l.de)).then(ts=>{if(now!==me)return;lineAt=ts;lineHint.hidden=!ts.some(t=>t!=null);
      [...nowText.querySelectorAll('p.de')].forEach((p,i)=>{if(ts[i]==null)return;p.classList.add('go');p.tabIndex=0;p.setAttribute('role','button');const go=()=>{player.currentTime=Math.max(0,ts[i]-.1);player.play().catch(()=>{})};p.onclick=e=>{e.stopPropagation();go()};p.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}}})}).catch(()=>{});
    return player.play()};
  /* a pause by hand does not end «استمعي للكل»; only the end of the clip or stopAll does */
  const stopAll=()=>{playing=0;player.pause();allBtn.textContent='استمعي للكل';if(ended)ended()};
  const hear=(src,title,lines,opt)=>{stopAll();start(src,title,lines,opt).catch(e=>{if(!e||e.name!=='AbortError')toast('تعذّر التشغيل')})};
  window.addEventListener('dt:quiet',stopAll);
  const say=t=>{status.textContent=t};
  const LABEL={site:'منشور ✓',local:'على جهازكِ، لم يُرفع بعد',temp:'صوت مؤقت (Piper)، سيُستبدل',stale:'مسجّل لنص قديم، يلزم توليده',none:'لم يُولَّد أبداً',wait:'وُلّد، ينتظر مراجعة التقطيع'};
  const LV={abc:'الأبجدية',start:'درس الضمائر'};
  const secName=v=>!v?'كل الأقسام':LV[v]||`${KINDS.find(([k])=>k===kindOf(v))[1]} · ${v[0]==='*'?'كل المستويات':levelOf(v).toUpperCase()}`;
  const viewSel=h('select',{'aria-label':'فلاتر أخرى'}),overview=h('div',{class:'studio-over'}),waits=h('div',{class:'studio-waits'});
  const KIND_CHIPS=h('div',{class:'studio-lv studio-kinds',role:'group','aria-label':'القسم'}),LV_CHIPS=h('div',{class:'studio-lv',role:'group','aria-label':'المستوى'}),VIEW_CHIPS=h('div',{class:'studio-chips',role:'group','aria-label':'العرض'});
  const FILTERS=[['','الكل'],['need','ينقصها صوت'],['st:wait','تقطيع للمراجعة'],['todo','للتدقيق'],['st:local','لم تُرفع']];
  /* from anywhere to a section and a filter in it */
  const go=async(l,v='')=>{sec=l;view=v;setTab('rec');await draw();top()};
  /* the list starts again under the line that names the section */
  const top=()=>{if(mark.getBoundingClientRect().top<0||tabs.getBoundingClientRect().bottom<0)mark.scrollIntoView({block:'start'})};
  const back=()=>{D.show('settings');if(D.settingsOpen){const g=box.closest('details');if(g)g.open=true}};
  /* one section on or back; from «all» or a whole kind to its first or last one */
  const stepSec=n=>{const k=kindOf(sec),xs=sec&&sec[0]==='*'?SECTIONS.filter(x=>!HAND(x)&&kindOf(x)===k):SECTIONS;
    const i=SECTIONS.indexOf(sec),j=i<0?SECTIONS.indexOf(n>0?xs[0]:xs[xs.length-1]):(i+n+SECTIONS.length)%SECTIONS.length;go(SECTIONS[j],view)};
  const navName=h('b',{}),navWhat=h('span',{class:'why'});
  const nav=h('div',{class:'studio-nav'},h('button',{class:'mini',type:'button',text:'السابق','aria-label':'القسم السابق',onclick:()=>stepSec(-1)}),
    h('button',{class:'studio-here',type:'button','aria-label':'اختيار القسم',onclick:()=>tabs.scrollIntoView({block:'start'})},navName,navWhat),
    h('button',{class:'mini',type:'button',text:'التالي','aria-label':'القسم التالي',onclick:()=>stepSec(1)}));
  const mark=h('div',{class:'studio-mk'});
  const modelOf=r=>r.rec?r.rec.model||'?':'';
  const need=r=>MISSING.includes(r.st),unchecked=r=>r.st==='local'&&!r.rec.checked;
  /* does a recording belong to a filter */
  const fits=(r,v)=>!v?true:v==='need'?need(r):v==='todo'?unchecked(r):v==='up'?r.up:v==='st:wait'?r.wait:v.startsWith('m:')?modelOf(r)===v.slice(2):r.st===v.slice(3);
  /* the whole picture: what waits for her, then every section with what is recorded; a tap opens it */
  function drawOverview(info){
    const of=l=>all.filter(it=>it.lv===l),num=v=>all.filter(it=>fits(info[it.id],v)).length,mine=num('st:local'),ok=mine-num('todo');
    const task=(n,t,sub,fn)=>h('button',{class:'studio-task'+(n?'':' zero'),type:'button',disabled:n?null:'',onclick:fn},h('b',{text:String(n)}),h('span',{text:t}),h('small',{text:sub}));
    waits.replaceChildren(task(num('need'),'للتوليد','لا صوت لها بعد',()=>go('','need')),task(num('st:wait'),'تقطيع للمراجعة','وُلّدت، والقصّ غير مؤكّد',()=>go('','st:wait')),
      task(num('todo'),'للتدقيق','على جهازكِ، لم تُسمع بعد',()=>go('','todo')),task(mine,'للرفع',`منها ${ok} مدقَّقة`,()=>setTab('up')));
    const tally=xs=>{const m={};for(const it of xs){const k=modelOf(info[it.id]);if(k)m[k]=(m[k]||0)+1}return Object.entries(m).sort((a,b)=>rank(b[0])-rank(a[0]))};
    const cell=l=>{const xs=of(l),k=xs.filter(it=>need(info[it.id])||info[it.id].st==='wait').length;return!xs.length?null:h('button',{class:'studio-cell'+(k?' miss':''),type:'button',dir:'ltr','aria-label':`${secName(l)}: ${xs.length-k}/${xs.length}`,text:k?`${xs.length-k}/${xs.length}`:`${xs.length} ✓`,onclick:()=>go(l,k?'need':'')})};
    overview.replaceChildren(h('table',{},h('thead',{},h('tr',{},['المستوى','الاستماع','النصوص','التعابير','القراءة'].map(t=>h('th',{scope:'col',text:t})))),h('tbody',{},LEVELS.map(l=>h('tr',{},h('th',{scope:'row',text:l.toUpperCase()}),KINDS.map(([k])=>h('td',{},cell(k+l))))))),
      h('div',{class:'studio-two'},['abc','start'].filter(l=>of(l).length).map(l=>h('div',{},h('span',{text:LV[l]}),cell(l)))),
      h('p',{class:'hint',text:'المسجّل من الكل. اضغطي على أي خانة لتنتقلي إلى قسمها.'}),
      h('details',{class:'studio-models',open:modelsOpen?'':null,ontoggle:e=>{modelsOpen=e.target.open}},h('summary',{text:'النماذج التي ولّدت التسجيلات'}),
        h('div',{class:'acts',style:'margin:0 0 8px'},tally(all).map(([m,k])=>h('button',{class:'mini',type:'button',dir:'ltr',text:`${m} · ${k}`,onclick:()=>go('','m:'+m)}))),
        SECTIONS.map(l=>[l,tally(of(l))]).filter(([,t])=>t.length).map(([l,t])=>h('p',{class:'why'},h('b',{text:secName(l)}),' ',h('span',{dir:'ltr',text:t.map(([m,n])=>`${short(m)}: ${n}`).join(' · ')})))));
  }
  let modelsOpen=false;
  /* the sections as buttons: a kind keeps the level, a level keeps the kind. The number on each: what the chosen filter would show there */
  function drawChips(inLv,info){
    const n=l=>{const ls=!l?SECTIONS:l[0]==='*'?LEVELS.map(x=>l.slice(1)+x):[l];return all.filter(it=>ls.includes(it.lv)&&fits(info[it.id],view||'need')).length};
    const chip=(l,t,cls='')=>{const on=sec===l||cls==='k'&&!!sec&&!!l&&kindOf(sec)===kindOf(l),c=n(cls==='k'&&l&&!HAND(l)?'*'+kindOf(l):l);return h('button',{class:'studio-chip',type:'button','aria-pressed':String(on),onclick:()=>go(l,view)},h('span',{text:t}),c?h('small',{text:String(c)}):null)};
    const lv=levelOf(sec),k=kindOf(sec);
    KIND_CHIPS.replaceChildren(chip('','الكل'),...KINDS.map(([x],i)=>chip(lv?x+lv:'*'+x,['الاستماع','النصوص','التعابير','القراءة'][i],'k')),chip('abc',LV.abc),chip('start','الضمائر'));
    LV_CHIPS.hidden=!sec||HAND(sec);LV_CHIPS.replaceChildren(...(LV_CHIPS.hidden?[]:[chip('*'+k,'الكل'),...LEVELS.map(l=>chip(k+l,l.toUpperCase()))]));
    const cnt=v=>inLv.filter(it=>fits(info[it.id],v)).length;
    VIEW_CHIPS.replaceChildren(...FILTERS.filter(([v])=>!v||v===view||cnt(v)).map(([v,t])=>h('button',{class:'studio-chip',type:'button','aria-pressed':String(view===v),onclick:()=>go(sec,v)},h('span',{text:t}),h('small',{text:String(cnt(v))}))),viewSel);
    const by={};for(const it of inLv){const m=modelOf(info[it.id]);if(m)by[m]=(by[m]||0)+1}
    const more=['none','stale','temp','site'].filter(k=>cnt('st:'+k)).map(k=>['st:'+k,`${LABEL[k]} (${cnt('st:'+k)})`]);if(cnt('up'))more.push(['up',`بنموذج أقل من المختار (${cnt('up')})`]);for(const m in by)more.push(['m:'+m,`${m} (${by[m]})`]);
    if(view&&!FILTERS.some(([v])=>v===view)&&!more.some(([v])=>v===view))more.push([view,(view.startsWith('m:')?view.slice(2):view==='up'?'بنموذج أقل من المختار':LABEL[view.slice(3)]||view)+' (0)']);
    viewSel.replaceChildren(h('option',{value:'-',text:'فلاتر أخرى'}),...more.map(([v,t])=>h('option',{value:v,text:t})));viewSel.value=more.some(([v])=>v===view)?view:'-';viewSel.classList.toggle('on',viewSel.value!=='-');
    navName.textContent=secName(sec);navWhat.textContent=view?(FILTERS.find(([v])=>v===view)||[,viewSel.selectedOptions[0].textContent])[1]:'';
  }
  /* one redraw after another, and only one waiting: two at a time could finish in the wrong order and leave old buttons */
  let chain=Promise.resolve(),queued=null;
  const draw=v=>{if(v!==undefined)view=v;keep();if(queued)return queued;
    const p=queued=chain.then(()=>{queued=null;return draw0()}).catch(e=>{console.error(e);say('تعذّر عرض القائمة: '+(e&&e.message||e));return null});chain=p;return p};
  async function draw0(){
    modelSel.value=model;
    all=await itemsOf(model,abcModel);pairBox.checked=pairScope().every(l=>pairLv.has(l));
    const mf=await siteManifest();
    if(!mf){overview.replaceChildren();waits.replaceChildren();list.replaceChildren();say('تعذّر تحميل قائمة التسجيلات المنشورة، فلا يمكن معرفة الناقص الآن. تحقّقي من الاتصال وأعيدي فتح الاستوديو.');return null}
    const saved=await db.all(),local=Object.fromEntries(saved.map(c=>[c.id,c]));const raws=saved.filter(c=>/^raw:/.test(c.id));
    /* recordings left unclear by the first version of cutPair: tried once more, without a request */
    for(const x of raws)if(x.pair&&!x.sure&&x.v!==2){const its=x.ids.map(id=>all.find(it=>it.id===id));if(its.some(it=>!it))continue;
      Object.assign(x,cutPair(x.pcm,x.rate,its));if(x.sure){await savePair(await madeBy(its,x),x,x.cuts[0]);for(const id of x.ids)local[id]=await db.get(id)}await db.put(x)}
    const at=anchor();raws.sort((x,y)=>!!x.sure-!!y.sure);const rawsNow=raws.filter(r=>r.ids.some(id=>{const it=all.find(x=>x.id===id);return it&&inSec(it)})&&(!view||(r.sure?['todo','st:local']:['need','st:wait']).includes(view)));drawRaw(rawsNow,local);waiting=new Set(raws.filter(c=>!c.sure).flatMap(c=>c.ids));
    const info={},st={},oldSet={};recs={};for(const it of all){const p=mf[it.id],r=info[it.id]=recorded(it,local[it.id],p);/* a text that has a recording can wait for a cut too: made again, or by a better model */
      r.wait=waiting.has(it.id);if(MISSING.includes(r.st)&&r.wait)r.st='wait';st[it.id]=r.st;
      r.pub=r.st==='local'&&p&&p.file&&p.text===it.text?p:null;r.up=(r.st==='site'||r.st==='local')&&rank(r.rec.model)<rank(it.model);
      if(r.st==='site'||r.st==='local')recs[it.id]=r.rec;
      oldSet[it.id]=(r.st==='site'||r.st==='local')&&r.rec.key!==await keyFor(it,r.rec.model)}
    const inLv=all.filter(inSec);drawOverview(info);drawChips(inLv,info);
    const shown=inLv.filter(it=>undone.has(it.id)||fits(info[it.id],view)).sort((a,b)=>SECTIONS.indexOf(a.lv)-SECTIONS.indexOf(b.lv));
    const count=k=>inLv.filter(it=>st[it.id]===k).length,lack=inLv.filter(it=>need(info[it.id])&&!inRun.has(it.id));
    const n=requests(lack);runBtn.textContent=`ولّدي الناقص (${lack.length})`;runBtn.hidden=!lack.length;tryBtn.hidden=busy||!plan(lack).pairs.length;
    older=inLv.filter(it=>info[it.id].up&&!waiting.has(it.id)&&!inRun.has(it.id));upBtn.hidden=upHint.hidden=!older.length;pairRow.hidden=pairHint.hidden=!lack.length||!pairScope().length;upBtn.textContent=`ترقية الأقدم (${older.length})، الطلبات: ${requests(older)}`;
    const line=inLv.filter(it=>inRun.has(it.id)).length;say((n<lack.length?`${inLv.length} مقطعاً: ${count('site')} منشور، ${count('local')} على جهازكِ ينتظر الرفع، ${lack.length} للتوليد في ${n} طلبات فقط.`
      :`${inLv.length} مقطعاً: ${count('site')} منشور، ${count('local')} على جهازكِ ينتظر الرفع، ${lack.length} للتوليد.`)+(line?` في طابور التوليد الآن: ${line}.`:''));
    for(const id of marked)if(!inLv.some(it=>it.id===id))marked.delete(id);
    const redoText=()=>{redoBtn.hidden=!marked.size;redoBtn.textContent=`أعيدي توليد المحدّد (${marked.size})`};redoText();
    const here=it=>({at:`.studio-row[data-id="${it.id}"]`}),src=rec=>rec.mp3||rec.file,name=it=>it.group?it.title_ar:`${it.level} · ${it.title_ar}`;allBtn.hidden=!shown.some(it=>info[it.id].rec);
    /* the whole list by ear: each row is marked while it plays, a tap on «أعيدي» collects the bad ones for one request */
    allBtn.onclick=async()=>{if(playing){stopAll();return}
      const me=playing=Date.now();allBtn.textContent='إيقاف';
      for(const it of shown){if(!info[it.id].rec)continue;if(playing!==me)return;
        await new Promise(res=>{ended=player.onended=player.onerror=res;start(src(info[it.id].rec),name(it),textOf(it),here(it)).catch(res)});ended=player.onended=player.onerror=null;if(playing===me)await sleep(350)}
      if(playing===me){playing=0;allBtn.textContent='استمعي للكل'}};
    list.replaceChildren(...(shown.length||rawsNow.length?[]:[D.emptyBox(view==='need'?'كل ما في هذا القسم له صوت.':view==='todo'?'لا شيء للتدقيق هنا.':'لا تسجيلات في هذا العرض.',view?'اعرضي كل تسجيلات القسم':'',()=>go(sec,''))]),...shown.map(it=>h('div',{class:'exm studio-row','data-id':it.id},
      h('div',{},it.group?h('b',{class:'de',lang:'de',dir:'ltr',text:it.title_ar}):h('b',{text:`${it.level} · ${it.title_ar}`}),h('div',{class:'why',style:'margin:0',text:it.group?it.unit:`${it.unit} · ${Object.entries((info[it.id].rec||{}).voices||it.voices).map(([s,v])=>`${s}: ${v}`).join('، ')}`}),h('span',{class:'badge'+(st[it.id]==='site'?' m':''),text:LABEL[st[it.id]]}),st[it.id]==='local'&&info[it.id].rec.checked?h('span',{class:'badge m',text:'مدقَّق ✓'}):null,info[it.id].wait&&st[it.id]!=='wait'?h('span',{class:'badge',text:'تسجيل جديد ينتظر مراجعة التقطيع'}):null,oldSet[it.id]?h('span',{class:'badge',text:'بإعدادات أقدم'}):null,
        info[it.id].rec?h('div',{class:'why studio-by',dir:'ltr',text:[modelOf(info[it.id]),(info[it.id].rec.made||'').slice(0,10)].filter(Boolean).join(' · ')}):null,
        h('details',{open:openText.has(it.id)?'':null,ontoggle:e=>openText[e.target.open?'add':'delete'](it.id)},h('summary',{text:'النص'}),h('div',{class:'studio-text'},linesEl(textOf(it))))),
      h('div',{class:'acts',style:'margin:0'},
        info[it.id].wait?h('button',{class:'mini',type:'button',text:'راجعي التقطيع',onclick:()=>showRaw(it.id)}):null,
        info[it.id].rec?h('button',{class:'mini spk',type:'button',text:info[it.id].pub?'استمعي للجديد':'استمعي',onclick:()=>hear(src(info[it.id].rec),name(it),textOf(it),here(it))}):null,
        info[it.id].pub?h('button',{class:'mini spk',type:'button',text:'استمعي للمنشور',onclick:()=>hear(info[it.id].pub.file,`${name(it)} (${info[it.id].pub.model||'?'})`,textOf(it),here(it))}):null,
        st[it.id]==='local'?h('button',{class:'mini',type:'button','data-check':'',text:info[it.id].rec.checked?'إلغاء التدقيق':'تم التدقيق',onclick:async()=>{const c=await db.get(it.id);if(!c)return;await db.put({...c,checked:!c.checked});await draw()}}):null,
        info[it.id].pub||st[it.id]==='site'||st[it.id]==='temp'?h('button',{class:'mini',type:'button',text:'احذفي من الموقع',onclick:e=>takeOff(it,st[it.id]!=='local',e.currentTarget)}):null,
        undone.has(it.id)?h('button',{class:'mini',type:'button',text:'تراجع عن الحذف',onclick:e=>bringBack(it,e.currentTarget)}):null,
        st[it.id]==='local'?h('button',{class:'mini',type:'button',text:info[it.id].pub?'احذفي الجديد':'احذفي',onclick:async()=>{stopAll();bar.hidden=true;await db.del(it.id);tellSoon();draw()}}):null,
        it.group||HAND(it.lv)?h('label',{class:'studio-mark'},h('input',{type:'checkbox',checked:marked.has(it.id)?'':null,onchange:e=>{marked[e.target.checked?'add':'delete'](it.id);redoText()}}),h('span',{text:'أعيدي'}))
          :st[it.id]==='wait'?null:inRun.has(it.id)?h('button',{class:'mini',type:'button',disabled:'',text:'في طابور التوليد'}):h('button',{class:'mini',type:'button',text:st[it.id]==='none'?'ولّدي':'أعيدي التوليد',onclick:()=>run([it])})))));
    const mine=all.filter(it=>st[it.id]==='local'),ok=mine.filter(it=>info[it.id].rec.checked).length;
    pubBtn.disabled=!mine.length||siteBusy;pubOkBtn.disabled=!ok||siteBusy;TAB.up.lastChild.textContent=mine.length||'';pubBtn.textContent=`ارفعي الكل (${mine.length})`;pubOkBtn.textContent=`ارفعي المدقَّق (${ok})`;place();at();
    lastSt=st;return st;
  }
  /* a redraw, also one that the generator causes, leaves the row she is looking at where it is on the screen */
  const anchor=()=>{const es=[...rawBox.children,...list.children],i=es.findIndex(e=>e.getBoundingClientRect().bottom>120);if(i<0||tab!=='rec'||mark.getBoundingClientRect().top>0)return()=>{};
    const at=es.slice(i,i+30).map(e=>[e.dataset.id?`.studio-row[data-id="${e.dataset.id}"]`:e.dataset.ids?`[data-ids="${e.dataset.ids}"]`:'',e.getBoundingClientRect().top]).filter(([q])=>q),y0=at[0]&&at[0][1];
    return()=>{for(const[q]of at){const e=box.querySelector(q);if(!e)continue;const d=e.getBoundingClientRect().top-y0;if(Math.abs(d)>1)window.scrollBy({top:d,behavior:'instant'});return}}};
  /* taking a published recording off the site, and the way back as long as the studio is open */
  const undone=new Map();let siteBusy=false;
  const access=()=>{const token=tok.value.trim(),r=repo.value.trim();if(!token){setTab('up');toast('ضعي رمز GitHub أولاً');tok.focus();return null}store.set(GH_KEY,{token,repo:r});return[token,r]};
  /* the site needs a minute to follow; until then the studio goes by what was just committed */
  const siteNow=async edit=>{const m={...await siteManifest()||{}};edit(m);siteMf=Promise.resolve(m)};
  async function onSite(btn,doing,fn){
    if(siteBusy){toast('عملية أخرى على الموقع ما زالت جارية');return}const a=access();if(!a)return;siteBusy=true;const t=btn.textContent;btn.disabled=true;btn.textContent=doing;
    try{await fn(...a);await draw()}catch(e){btn.disabled=false;btn.textContent=t;toast('تعذّر ذلك: '+(e.message||e))}finally{siteBusy=false}
  }
  const takeOff=(it,mine,btn)=>onSite(btn,'أحذف من الموقع…',async(token,r)=>{
    undone.set(it.id,await unpublish(token,r,it.id));if(mine)await db.del(it.id);stopAll();bar.hidden=true;await siteNow(m=>{delete m[it.id]});toast('حُذف من الموقع. يمكن التراجع من الزر نفسه.')});
  const bringBack=(it,btn)=>onSite(btn,'أعيد التسجيل إلى الموقع…',async(token,r)=>{
    const was=undone.get(it.id);await putBack(token,r,it.id,was);undone.delete(it.id);await siteNow(m=>{m[it.id]=was.entry});toast('عاد التسجيل إلى الموقع.')});
  /* «تم التدقيق» where the listening happens: for clips of this device, one or a whole recording */
  const checkBtn=(clips,todo,done)=>{clips=clips.filter(c=>c&&c.mp3);if(!clips.length)return null;const all=clips.every(c=>c.checked);
    return h('button',{class:'mini',type:'button','data-check':'','aria-pressed':String(all),text:all?done:todo,onclick:async()=>{for(const{id}of clips){const c=await db.get(id);if(c)await db.put({...c,checked:!all})}await draw()}})};
  /* recordings kept from the last requests: each piece can be heard and given to its letter or word by hand */
  const dropBtn=r=>r.sure?null:h('button',{class:'mini',type:'button',text:'احذفي التسجيل',onclick:async()=>{await db.del(r.id);tellSoon();draw()}});
  /* saving takes seconds on a phone: the button says so at once */
  const saving=b=>{b.dataset.t=b.textContent;b.textContent='أحفظ التقطيع…';for(const x of b.closest('.exm').querySelectorAll('button'))x.disabled=true};
  const notSaved=(b,e)=>{b.textContent=b.dataset.t;for(const x of b.closest('.exm').querySelectorAll('button'))x.disabled=false;toast('تعذّر حفظ التقطيع: '+(e&&e.message||e))};
  const showRaw=(id,open=true)=>{const e=[...rawBox.children].find(x=>x.dataset.ids.split(' ').includes(id));if(!e)return;if(open)e.querySelector('[data-review]').click();e.scrollIntoView({block:'center'})};
  function drawRaw(raws,local){
    /* a card that did not change stays as it is: a cut being checked is not closed because another recording arrived */
    const was=new Map([...rawBox.querySelectorAll('.exm')].map(e=>[e._r,e])),sigOf=r=>r.ids.map(id=>{const c=local[id];return c?(c.made||'')+!!c.checked:'-'}).join();
    const els=raws.map(r=>{const old=was.get(r),sig=sigOf(r);if(old&&old._sig===sig)return old;const e=rawCard(r,local);if(e){e._r=r;e._sig=sig}return e}).filter(Boolean),same=els.length===rawBox.children.length&&els.every((e,i)=>e===rawBox.children[i]);
    if(!same)rawBox.replaceChildren(...els);
  }
  function rawCard(r,local){
    const its=r.ids.map(id=>all.find(it=>it.id===id)).filter(Boolean);if(!its.length)return null;if(r.pair)return pairReview(r,local);
      const box=h('div');const show=()=>{
        const sel=r.segs.map((_,i)=>h('select',{dir:'ltr','aria-label':'المقطع '+(i+1)},h('option',{value:'',text:'تجاهلي'}),its.map((it,k)=>h('option',{value:it.id,text:it.title_ar,selected:k===(r.map?r.map[i]:i)?'':null}))));
        box.replaceChildren(h('p',{class:'hint',text:'إن قُسم نص واحد إلى مقطعين متتاليين، اختاري النص نفسه لكليهما، فيُحفظان معاً.'}),h('div',{class:'studio-list'},sel.map((x,i)=>h('div',{class:'acts',style:'margin:0'},h('b',{text:String(i+1)}),
          h('button',{class:'mini spk',type:'button',text:'استمعي',onclick:e=>{const it=its.find(y=>y.id===x.value);hear(wav(padded(piece(r.pcm,r.rate,r.segs,i),r.rate),r.rate,true),'المقطع '+(i+1),it?textOf(it):[],{at:e.currentTarget.parentElement})}}),x,
          /* everything after this piece moves one place: for one piece too many or one missing */
          h('button',{class:'mini',type:'button',text:'التالي منه بالترتيب',onclick:()=>{const from=its.findIndex(it=>it.id===x.value);sel.slice(i+1).forEach((y,k)=>{y.value=(its[(from<0?its.findIndex(it=>it.id===(sel[i-1]||{}).value):from)+1+k]||{}).id||''})}})))),
          h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'احفظي التقطيع',onclick:async e=>{const b=e.currentTarget;
            /* the same text for two neighbours joins them */
            const map=sel.map(x=>its.findIndex(y=>y.id===x.value)),used=joined(r.segs,map).map(x=>x.k).filter(k=>k>=0);
            if(new Set(used).size!==used.length){toast('اخترتِ النص نفسه لمقطعين غير متجاورين');return}
            saving(b);await sleep(30);
            try{await saveCut(await madeBy(its,r),{...r,map});await db.put({...r,map,sure:true});await draw();showRaw(r.ids[0],false);toast('✓ حُفظ التقطيع')}catch(x){notSaved(b,x)}}})))};
      return h('div',{class:'exm','data-ids':r.ids.join(' ')},h('b',{text:`${its[0].unit}: تسجيل من ${its.length} مقطعاً`}),
        r.sure?h('p',{class:'why',text:'✓ التقطيع محفوظ.'}):h('p',{class:'why',text:r.map||r.segs.length===its.length?'التقطيع غير مؤكّد. استمعي وتحقّقي من كل مقطع، بلا طلب جديد.':`وجدتُ ${r.segs.length} مقطعاً بدل ${its.length}. استمعي وحدّدي لكل مقطع حرفه أو كلمته، بلا طلب جديد.`}),
        h('div',{class:'acts',style:'margin:0'},h('button',{class:'mini',type:'button','data-review':'',text:'راجعي التقطيع',onclick:show}),
          h('button',{class:'mini',type:'button',text:'أعيدي التقطيع تلقائياً',onclick:async()=>{
            const n={...r,map:null,...cutList(r.pcm,r.rate,its.map(it=>it.say))};if(n.sure)await saveCut(await madeBy(its,r),n);await db.put(n);await draw();
            toast(n.sure?'أُعيد التقطيع وحُفظ، بلا طلب جديد.':'أُعيد التقطيع. راجعيه بالاستماع ثم احفظيه.')}}),r.sure?checkBtn(its.map(it=>local[it.id]),'تم تدقيق الكل','الكل مدقَّق ✓'):null,dropBtn(r)),box);
  }
  /* saved under the model that made the recording, not the one chosen now (older recordings do not name it) */
  const madeBy=(its,r)=>Promise.all(its.map(async it=>it&&r.model?{...it,model:r.model,key:await it.keyOf(r.model)}:it));
  /* two exercises in one recording: hear the likely pauses and take the one between the exercises */
  function pairReview(r,local){
    const its=r.ids.map(id=>all.find(it=>it.id===id)),box=h('div'),name=i=>`${i+1}. ${its[i]?its[i].title_ar:''}`,title=its.filter(Boolean).map(it=>it.title_ar).join(' + ');
    const both=its.map((it,i)=>({title:name(i),lines:it?it.lines:[]})),edge=[{title:'نهاية الأول: '+(its[0]?its[0].title_ar:''),lines:its[0]?its[0].lines.slice(-1):[]},{title:'بداية الثاني: '+(its[1]?its[1].title_ar:''),lines:its[1]?its[1].lines.slice(0,1):[]}];
    const play=(e,a,b,what,lines,part)=>{a=Math.max(0,Math.round(a));hear(wav(r.pcm.slice(a,Math.round(b)),r.rate,false),what,lines,{at:e.currentTarget.parentElement,raw:r.id,off:a,part})};
    const cut=r.sure?r.cut||r.cuts[0]:null,same=c=>cut&&c[0]===cut[0];
    const save=async(b,c)=>{saving(b);await sleep(30);
      try{await savePair(await madeBy(its,r),r,c);await db.put({...r,sure:true,cut:c});await draw();showRaw(r.ids[0]);toast('✓ حُفظ الفاصل، وصار كل تمرين تسجيلاً وحده')}catch(e){notSaved(b,e)}};
    const show=()=>{const cuts=[...(cut&&!r.cuts.some(same)?[cut]:[]),...r.cuts];
      box.replaceChildren(h('div',{class:'studio-list'},cuts.length?cuts.map(c=>h('div',{class:'acts',style:'margin:0'},h('b',{dir:'ltr',text:clock(c[0]/r.rate)}),
        h('button',{class:'mini spk',type:'button',text:'استمعي حول الفاصل',onclick:e=>play(e,c[0]-4*r.rate,c[1]+4*r.rate,title,edge,true)}),
        same(c)?h('b',{class:'studio-cut',text:'✓ الفاصل المحفوظ'}):h('button',{class:'mini',type:'button',text:'هذا هو الفاصل',onclick:e=>save(e.currentTarget,c)}))):h('p',{class:'why',text:'لم أجد فاصلاً واضحاً. حدّديه بنفسكِ من التسجيل كاملاً.'})),
        h('p',{class:'hint',text:'إن لم يكن الفاصل الصحيح بينها: استمعي للتسجيل كاملاً، وأوقفيه بين التمرينين، ثم اضغطي الزر التالي.'}),
        h('button',{class:'mini',type:'button',text:'الفاصل عند موضع المشغّل',onclick:e=>{if(now.raw!==r.id||bar.hidden){toast('استمعي للتسجيل كاملاً أولاً');return}player.pause();save(e.currentTarget,pauseAt(r.pcm,r.rate,Math.round(now.off+player.currentTime*r.rate)))}}))};
    return h('div',{class:'exm','data-ids':r.ids.join(' ')},h('b',{text:title}),
      h('p',{class:'why',text:cut?`✓ الفاصل محفوظ عند ${clock(cut[0]/r.rate)}، وكل تمرين تسجيل وحده.`:'التقطيع غير مؤكّد. استمعي حول كل فاصل واختاري الصحيح، بلا طلب جديد.'}),
      cut?h('div',{class:'acts',style:'margin:0'},its.map((it,i)=>it?h('button',{class:'mini spk',type:'button',text:i?'استمعي للثاني':'استمعي للأول',onclick:e=>i?play(e,cut[1],r.to,name(1),it.lines):play(e,r.from,cut[0],name(0),it.lines)}):null),
        its.map((it,i)=>it&&checkBtn([local[it.id]],i?'الثاني: تم التدقيق':'الأول: تم التدقيق',i?'الثاني مدقَّق ✓':'الأول مدقَّق ✓'))):null,
      h('div',{class:'acts',style:'margin:0'},h('button',{class:'mini',type:'button','data-review':'',text:'راجعي التقطيع',onclick:show}),h('button',{class:'mini spk',type:'button',text:'التسجيل كاملاً',onclick:e=>play(e,0,r.pcm.length,title,both)}),
        dropBtn(r)),box);
  }
  /* One generator for all of the studio. What is asked for while it works goes into its queue. The bar at the top tells what it does;
     the line in the section only counts */
  let tasks=[];const inRun=new Set();
  const enqueue=(list0,up)=>{const xs=list0.filter(it=>!inRun.has(it.id));if(!xs.length)return 0;const p=plan(xs);
    for(const b of p.batches)tasks.push({its:b,kind:'many',up});for(const b of p.pairs)tasks.push({its:b,kind:'two',up});for(const it of p.single)tasks.push({its:[it],kind:'one',up});
    for(const it of xs)inRun.add(it.id);return xs.length};
  let last=null; /* how the last run ended */
  /* opt.groups: lists made one after the other, in this order; opt.auto: it was not started by a tap */
  async function run(list0,up,opt={}){
    if(busy){if(stop){toast('التوليد يتوقّف الآن. انتظري لحظة ثم أعيدي المحاولة.');return}
      const n=enqueue(list0||all.filter(it=>inSec(it)&&MISSING.includes(lastSt[it.id])),up===true);
      if(n)dock.set('gen',{left:dock.get('gen').left+n});toast(n?`أُضيف إلى طابور التوليد: ${n}`:'هذا في طابور التوليد من قبل');draw();return}
    busy=true;stop=false;tasks=[];inRun.clear();outRun.clear();last=null;autoSet({resume:null});let made=0,failed=0,kept=0,unclear=0,end='',row=0,lastErr='',reset=0;const by={},rest0=[];
    const tally=()=>{const e=Object.entries(by);return e.length>1?`(${e.map(([m,n])=>`${short(m)}: ${n}`).join('، ')})`:''};
    try{
      const st=await draw();if(!st){toast(status.textContent);return}
      const todo=list0||all.filter(it=>inSec(it)&&MISSING.includes(st[it.id]));
      if(!todo.length){if(opt.auto)return;const w=all.find(it=>inSec(it)&&st[it.id]==='wait');toast(w?'لا شيء لتوليده: ما بقي وُلّد من قبل وينتظر مراجعة التقطيع أدناه.':'كل التمارين المختارة لها صوت. لا شيء لتوليده.');if(w)showRaw(w.id);return}
      for(const g of opt.groups||[todo])if(g.length)enqueue(g,up===true);
      dock.new('gen',{st:'run',title:'توليد الأصوات',left:inRun.size,since:Date.now(),stopText:'إيقاف',stop:()=>{
        if(stop){for(const c of genCtls)c.abort();return}
        stop=true;if(dock.get('gen').st!=='wait')dock.set('gen',{st:'stopping',stopText:'أوقفي فوراً'})}});
      draw();
      while(tasks.length&&!stop&&!end){
        const t=tasks.shift(),b=t.its,n=b.length,it=b[0],many=t.kind==='many';let gap=0;
        const name=t.kind==='two'?`${it.level} · ${it.title_ar} + ${b[1].title_ar}`:many?`${it.unit} (${n} مقطعاً)`:it.group?it.title_ar:`${it.level} · ${it.title_ar}`;
        dock.set('gen',{st:'run',what:name,since:Date.now()});
        try{
          const x=await withModel(b,t.up,t.kind==='two'?its=>genPair(its,()=>stop):many?its=>genAbc(its,()=>stop):async([y])=>{const{pcm,rate}=await tts(y,()=>stop);const secs=pcm.length/rate,words=wordsOf(y);
            await saveClip(y,pcm,rate,{even:y.lv==='start'});if(secs<words*.25)toast(`${y.title_ar}: المقطع أقصر من المتوقع، استمعي إليه`);return 1});
          made+=x.made;row=0;if(x.made){by[x.model]=(by[x.model]||0)+x.made;for(const y of b)marked.delete(y.id)}else unclear++;
        }catch(e){
          const code=e&&e.code;lastErr=e&&e.message||String(e);
          if(code==='lower')kept+=n;
          else if(code==='stopped'||stop){stop=true;for(const y of b)inRun.delete(y.id);break}
          else{failed+=n;row++;gap=3000;if(STOPPED.slice(0,3).includes(code)||code==='all_out'){end=lastErr;if(code==='quota_day'||code==='all_out'&&dayHit===dayPT())reset=D.nextDayPT()}else if(row>2)end=`ثلاث محاولات متتالية لم تنجح. ${lastErr}`;if(reset)for(const y of b)rest0.push(y.id)}
        }
        for(const y of b)inRun.delete(y.id);
        dock.set('gen',{done:made,bad:failed,left:inRun.size});await draw();
        if(tasks.length&&!stop&&!end){const more=tasks.length+1;await rest(Math.max(gap,(+delay.value||0)*1000,(t.kind!=='one'||it.lv==='start')&&more>3?21000:0),gap?lastErr:'فاصل قصير بين الطلبات، لأن المفتاح المجاني يسمح بثلاثة في الدقيقة.',()=>stop)} /* free keys: 3 requests a minute */
      }
    }catch(e){console.error(e);end=e&&e.message||String(e)}
    finally{
      const j=dock.get('gen'),left=inRun.size;rest0.push(...inRun);last={made,failed,left,unclear,end:stop?'stopped':end,limit:!!reset};busy=false;tasks=[];inRun.clear();
      if(j&&dock.on('gen')){const acts=[];if(unclear)acts.push(['راجعي التقطيع',()=>{back();go('','st:wait')}]);if(made)acts.push(['دقّقيها',()=>{back();go('','todo')}]);
        dock.set('gen',{st:stop?'off':end||failed&&!made?'err':'done',done:made,bad:failed,left,since:0,acts,reset:stop?0:reset,
          what:[stop?'أوقفتِ التوليد. ما وُلّد محفوظ على جهازكِ.':end||(failed?`آخر مشكلة: ${lastErr}`:made?'محفوظة على جهازكِ. دقّقيها ثم ارفعيها.':''),unclear?`${unclear} تسجيلات تحتاج مراجعة التقطيع، بلا طلب جديد.`:'',tally(),kept?`بقي ${kept} كما هو: النموذج المتاح الآن أدنى من نموذجه.`:''].filter(Boolean).join(' ')})}
      await draw();tellSoon();
      /* the daily limit: what is left goes on by itself after it renews, when she asked for that, here or in the settings */
      if(reset&&!stop&&rest0.length&&!window.DT_AUTO_JOB){const later=()=>{autoSet({resume:{ids:rest0,up:up===true,at:resumeAt(reset)}});sleeping()};
        if(autoGet().app)later();else dock.set('gen',{acts:[...(dock.get('gen').acts||[]),['تابعي تلقائياً',later]]})}
    }
  }
  /* ---------- by itself ---------- */
  const kindIs=(it,k)=>k==='start'||k==='abc'?it.lv===k:LEVELS.includes(it.lv.slice(-2))&&it.lv.slice(0,-2)===Auto.PREFIX[k];
  /* what is missing, one list a kind, in the order of the plan. skip: texts that wait elsewhere already */
  const missing=async(kinds,skip={})=>{const st=await draw();return st?(kinds||Auto.KINDS).map(k=>all.filter(it=>kindIs(it,k)&&MISSING.includes(st[it.id])&&skip[it.id]!==it.text).sort((a,b)=>SECTIONS.indexOf(a.lv)-SECTIONS.indexOf(b.lv))):[]};
  const auto=async(kinds,skip)=>{const groups=await missing(kinds,skip);if(!groups.flat().length)return{made:0,failed:0,left:0,unclear:0,end:'',limit:false};await run(groups.flat(),false,{groups,auto:true});return last};
  /* the job on GitHub comes first, because both use the same daily limit; two hours after its time it is not waited for any more */
  const jobDone=async slot=>{const a=autoGet();if(!a.git||Date.now()>slot+72e5)return true;const g=access0();if(!g)return true;
    const sha=await pendRef(...g);if(!sha)return true;const s=await pendRead(g[1],sha,'state.json');jobState=s;return!!s&&!!s.last&&s.last.at>=slot};
  const resumeAt=t=>{const a=autoGet();if(!a.git)return t;const s=Auto.slotAfter(a,t-1);return s-t<=72e5?s:t};
  let ticking=false,jobState=null;
  async function autoTick(){
    const a=autoGet(),now=Date.now(),r=a.resume&&now>=a.resume.at?a.resume:null,planned=a.app&&Auto.due({...a,runNow:0},a.lastApp,now);
    if(ticking||busy||window.DT_AUTO_JOB||!r&&!planned||navigator.onLine===false)return;ticking=true;
    try{
      if(!await jobDone(planned?Math.max(Auto.slotBefore(a,now),a.saved||0):r.at))return;
      if(a.git)await pull();if(busy)return;
      autoSet({resume:null,...(planned?{lastApp:Date.now()}:{})});if(dock.get('gen')&&dock.get('gen').st==='sleep')dock.drop('gen');
      if(r){const st=await draw();const xs=st?r.ids.map(id=>all.find(it=>it.id===id)).filter(it=>it&&(r.up||MISSING.includes(st[it.id]))):[];if(xs.length)await run(xs,r.up,{auto:true})}
      if(planned&&!(last&&last.limit&&r))await auto(a.kinds);
    }catch(e){console.error(e)}finally{ticking=false}
  }
  /* fetches what the job has made: into the recordings of this device, not checked yet */
  let pulling=false;
  async function pull(loud){
    const g=access0();if(!g||pulling||window.DT_AUTO_JOB)return 0;pulling=true;let n=0,shown=false,halt=false;
    try{
      const[token,r]=g,sha=await pendRef(token,r);if(!sha)return 0;
      const ix=await pendRead(r,sha,'index.json')||{},got=store.get(GOT,{}),mf=await siteManifest()||{},list=await itemsOf(model,abcModel);jobState=await pendRead(r,sha,'state.json');
      const has=new Map((await db.all()).map(c=>[c.id,c])),old=(id,made)=>{const c=has.get(id);return!!c&&(c.made||'')>=made},pub=(id,text,made)=>{const p=mf[id];return!!p&&p.text===text&&(p.made||'')>=made};
      const clips=Object.entries(ix.clips||{}).filter(([id,c])=>got[id]!==c.made&&!old(id,c.made)&&!pub(id,c.text,c.made)&&list.some(it=>it.id===id&&it.text===c.text));
      const raws=Object.entries(ix.raws||{}).filter(([id,c])=>got[id]!==c.made&&!old(id,c.made)&&c.ids.every((x,i)=>list.some(it=>it.id===x&&it.text===c.texts[i])));
      const total=clips.length+raws.length;if(!total)return 0;
      shown=true;dock.new('in',{st:'run',title:'جلب التسجيلات الجديدة',left:total,since:Date.now(),stop:()=>{halt=true;for(const c of ghCtls)c.abort()}});
      const took=async(id,made)=>{store.set(GOT,{...store.get(GOT,{}),[id]:made});dock.set('in',{done:++n,left:total-n,since:Date.now()})};
      for(const[id,c]of clips){if(halt)break;const b=await pendRead(r,sha,c.path,'arrayBuffer');if(!b)continue;const{path,...rest}=c;await db.put({...rest,id,mp3:new Blob([b],{type:'audio/mpeg'})});await took(id,c.made)}
      for(const[id,c]of raws){if(halt)break;const b=await pendRead(r,sha,c.path,'arrayBuffer');if(!b)continue;const{path,texts,...rest}=c;await db.put({...rest,id,pcm:new Int16Array(b)});await took(id,c.made)}
      dock.set('in',{st:halt?'off':'done',what:halt?'أوقفتِ الجلب. يُجلب الباقي في المرة القادمة.':'وُلّدت تلقائياً. دقّقيها ثم ارفعيها.',acts:[['دقّقيها',()=>{back();go('',raws.length&&!clips.length?'st:wait':'todo')}]]});
      await draw();tellSoon();return n;
    }catch(e){const t=halt?'أوقفتِ الجلب. يُجلب الباقي في المرة القادمة.':'تعذّر جلب التسجيلات الجديدة: '+(e&&e.message||e);if(!halt)console.error(e);if(shown){dock.set('in',{st:halt?'off':'err',what:t});await draw()}else if(loud)toast(t);return n}
    finally{pulling=false;planView()}
  }
  /* tells the job what is here, so that it makes nothing twice, and what was thrown away, so that it makes it again */
  let tellT=0;
  const tellSoon=()=>{if(window.DT_AUTO_JOB||!autoGet().git)return;clearTimeout(tellT);tellT=setTimeout(()=>tell().catch(e=>console.error(e)),4000)};
  async function tell(){
    const g=access0(),a=autoGet();if(!g||!a.git)return;const mf=await siteManifest();if(!mf)return;
    const list=await itemsOf(model,abcModel),recs=await db.all(),ids=new Map(recs.map(c=>[c.id,c])),have={},gone={};
    for(const it of list)if(recorded(it,ids.get(it.id),mf[it.id]).st==='local')have[it.id]=it.text;
    for(const c of recs)if(/^raw:/.test(c.id)&&!c.sure)for(const id of c.ids){const it=list.find(x=>x.id===id);if(it)have[id]=it.text}
    for(const[id,made]of Object.entries(store.get(GOT,{})))if(!ids.has(id)&&!(mf[id]&&(mf[id].made||'')>=made))gone[id]=made;
    const sig=JSON.stringify([have,gone]);if(a.sig===sig&&Date.now()-(a.told||0)<3*864e5)return;
    const dev=a.dev||Math.random().toString(36).slice(2,8);autoSet({dev});await pendWrite(...g,{[`device-${dev}.json`]:JSON.stringify({at:new Date().toISOString(),have,gone})},'Studio: what this device holds');autoSet({sig,told:Date.now()});
  }
  runBtn.onclick=()=>run(null);
  pairBox.onchange=()=>{for(const l of pairScope())pairLv[pairBox.checked?'add':'delete'](l);draw()};
  upBtn.onclick=()=>run(older,true);
  /* one request first, to hear the result before the others are spent */
  tryBtn.onclick=async()=>{const st=await draw();if(!st)return;const p=plan(all.filter(it=>inSec(it)&&MISSING.includes(st[it.id]))).pairs[0];if(p)run(p)};
  redoBtn.onclick=()=>run(all.filter(it=>marked.has(it.id)));
  modelSel.onchange=()=>{model=abcModel=modelSel.value;draw()};viewSel.onchange=()=>go(sec,viewSel.value==='-'?'':viewSel.value);
  const upload=async only=>{
    if(siteBusy){toast('عملية أخرى على الموقع ما زالت جارية');return}const a=access();if(!a)return;siteBusy=true;pubBtn.disabled=pubOkBtn.disabled=true;let halt=false,shown=false,done=0,total=0;
    const cancel=()=>{halt=true;for(const c of ghCtls)c.abort()},title='رفع التسجيلات إلى الموقع';
    try{const mf=await siteManifest();if(!mf)throw new Error('تعذّر تحميل قائمة التسجيلات المنشورة.');
      /* every newer clip of this device, whatever model made it; or only those checked by ear */
      const mine=(await db.all()).filter(c=>{const it=all.find(x=>x.id===c.id);return it&&recorded(it,c,mf[c.id]).st==='local'}),clips=only?mine.filter(c=>c.checked):mine;
      if(!clips.length){toast('لا مقاطع جديدة للرفع.');return}
      total=clips.length;shown=true;dock.new('up',{st:'run',title,left:total,since:Date.now(),what:'أتّصل بـGitHub…',stop:cancel});
      const sha=await publish(...a,clips,(n,c)=>{if(halt)throw{code:'stopped'};done=n;const it=c&&all.find(x=>x.id===c.id);
        dock.set('up',{done:n,left:total-n,since:Date.now(),what:it?it.group?it.title_ar:`${it.level} · ${it.title_ar}`:'أحفظ التغيير على الموقع…',stop:c?cancel:null})}),rest=new Set(mine.filter(c=>!clips.includes(c)).map(c=>c.id));
      /* a kept recording goes when none of its pieces waits any more */
      for(const c of await db.all())if(/^raw:/.test(c.id)&&c.sure&&!c.ids.some(id=>rest.has(id)))await db.del(c.id);
      await siteNow(m=>{for(const c of clips){m[c.id]={file:c.file,text:c.text,key:c.key,model:c.model,voices:c.voices,made:c.made};undone.delete(c.id)}});
      dock.set('up',{st:'done',done:total,left:0,what:`رُفع ${total} مقطعاً إلى GitHub (${sha.slice(0,7)}). يسمعها المستخدمون بعد أن يُحدَّث الموقع، عادة خلال دقيقة أو دقيقتين.`});
    }catch(e){const off=halt||e&&e.code==='stopped',t=off?'أوقفتِ الرفع. لم يتغيّر شيء على الموقع، والتسجيلات محفوظة على جهازكِ.':'تعذّر الرفع: '+(e&&e.message||e);if(!off)console.error(e);
      /* nothing is on the site before the last step: all of them are still to be sent */
      if(shown)dock.set('up',{st:off?'off':'err',done:0,left:total,what:t,acts:off?null:[['أعيدي المحاولة',()=>upload(only)]]});else toast(t)}
    finally{siteBusy=false;await draw();tellSoon()}
  };
  pubBtn.onclick=()=>upload(false);pubOkBtn.onclick=()=>upload(true);
  /* the plan: where, when, what */
  const planBox=h('div',{class:'studio-plan'}),KIND_NAME={start:'درس الضمائر',abc:'الأبجدية',text:'نصوص الدروس',listen:'تمارين الاستماع',read:'نصوص القراءة',phrase:'تعابير الدروس'};
  let draft=null;
  function planView(){
    const a=autoGet(),g=access0(),r=g?g[1]:repoGuess();draft=draft||{git:!!a.git,app:!!a.app,every:a.every||24,at:a.at||'09:15',kinds:a.kinds||Auto.KINDS,order:a.order||[...(a.kinds||[]),...Auto.KINDS.filter(k=>!(a.kinds||[]).includes(k))]};const d=draft,on=a.git||a.app;
    const order=d.order,tick1=(k,t,sub)=>h('label',{class:'studio-mark studio-where'},h('input',{type:'checkbox',checked:d[k]?'':null,onchange:e=>{d[k]=e.target.checked;planView()}}),h('span',{},h('b',{text:t}),h('small',{text:sub})));
    const time=h('input',{type:'time',value:d.at,dir:'ltr',onchange:e=>{if(e.target.value)d.at=e.target.value}}),every=h('select',{onchange:e=>{d.every=+e.target.value}},[[24,'كل يوم'],[12,'كل 12 ساعة'],[6,'كل 6 ساعات']].map(([v,t])=>h('option',{value:v,text:t,selected:+d.every===v?'':null})));
    const save=async(b,x,msg)=>{const t=b.textContent;b.disabled=true;b.textContent='أحفظ…';try{
        const p={git:d.git,app:d.app,every:+d.every,at:d.at,kinds:d.order.filter(k=>d.kinds.includes(k)),order:d.order,tz:Intl.DateTimeFormat().resolvedOptions().timeZone,saved:Date.now(),runNow:0,...x};
        if((p.git||p.app)&&!p.kinds.length)throw new Error('اختاري ما يُولَّد.');
        if(p.git||a.git){const g=access();if(!g)return;
          if(p.git&&!await gh(g[0],'GET',`repos/${g[1]}/contents/.github/workflows/audio-auto.yml?ref=main`))throw new Error('هذا الريبو بلا مهمة توليد على GitHub.');
          await pendWrite(...g,{'auto.json':JSON.stringify(p)},p.git?'Studio: plan':'Studio: plan off')}
        autoSet(p);draft=null;toast(msg||(p.git||p.app?'حُفظ الموعد ✓':'أُوقف التوليد التلقائي.'));if(p.git)tellSoon();
      }catch(e){toast('تعذّر الحفظ: '+(e&&e.message||e))}finally{b.disabled=false;b.textContent=t;planView()}};
    const s=jobState&&jobState.last,next=on?Auto.slotAfter(a,Date.now()):0;
    const secret=h('a',{href:`https://github.com/${r}/settings/secrets/actions/new`,target:'_blank',rel:'noopener',text:'افتحي صفحة الأسرار على GitHub ↗'});
    planBox.replaceChildren(h('h3',{text:'التوليد التلقائي'}),
      h('p',{class:'studio-next'+(on?' on':'')},on?`يعمل. الموعد القادم بعد ${D.timeLeft(next)}.`:'متوقّف.'),
      s?h('p',{class:'why',text:s.end==='no_key'?'آخر محاولة على GitHub: لم أجد مفتاح Gemini في الأسرار.':`آخر تشغيل على GitHub قبل ${D.timeLeft(Date.now()+Date.now()-s.at)}: وُلّد ${s.made}، وتعذّر ${s.failed}، وبقي ${s.left}.`}):null,
      s&&s.end&&s.end!=='no_key'?h('p',{class:'hint',text:s.end}):null,
      tick1('git','على GitHub','يعمل والهاتف مطفأ. قد يتأخر GitHub عن الموعد ساعة أو أكثر.'),tick1('app','داخل التطبيق','إن كان التطبيق مفتوحاً، يكمل بما بقي من الرصيد بعد مهمة GitHub.'),
      h('div',{class:'grid2'},h('label',{class:'f'},'التكرار',every),h('label',{class:'f'},'الساعة',time)),
      h('p',{class:'hint',text:`يتجدّد رصيد اليوم الساعة ${new Date(D.nextDayPT()).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})}، وهي أنسب ساعة لبدايته.`}),
      h('b',{text:'ما يُولَّد، بالترتيب'}),h('div',{class:'studio-order'},order.map((k,i)=>h('div',{},h('label',{class:'studio-mark'},h('input',{type:'checkbox',checked:d.kinds.includes(k)?'':null,onchange:e=>{d.kinds=e.target.checked?[...d.kinds,k]:d.kinds.filter(x=>x!==k);planView()}}),h('span',{text:KIND_NAME[k]})),
        i?h('button',{class:'mini',type:'button',text:'↑','aria-label':'إلى أعلى: '+KIND_NAME[k],onclick:()=>{d.order=d.order.slice();[d.order[i-1],d.order[i]]=[d.order[i],d.order[i-1]];planView()}}):null))),
      d.git?h('details',{class:'studio-key',open:!a.git||s&&s.end==='no_key'?'':null},h('summary',{},h('span',{text:'المفتاح على GitHub (مرة واحدة)'})),h('ol',{},h('li',{},secret),h('li',{},'في خانة Name اكتبي ',h('code',{dir:'ltr',text:'GEMINI_API_KEY'})),h('li',{text:'في خانة Secret الصقي مفتاح Gemini، ثم اضغطي Add secret.'})),
        h('button',{class:'mini',type:'button',text:'انسخي الاسم',onclick:()=>navigator.clipboard.writeText('GEMINI_API_KEY').then(()=>toast('نُسخ ✓'),()=>toast('تعذّر النسخ'))}),h('p',{class:'hint',text:'يبقى المفتاح مخفياً، ولا يُكتب في السجلّ. إن كان عندكِ أكثر من مفتاح، فاكتبي كل واحد في سطر: يُستعمل الأول حتى تنتهي كل نماذجه، ثم الثاني.'})):null,
      h('p',{class:'hint',text:'لا يُنشر شيء وحده: تجدين التسجيلات في «للتدقيق».'}),
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:on?'احفظي التغيير':'احفظي وشغّلي',disabled:!on&&!d.git&&!d.app?'':null,onclick:e=>save(e.currentTarget,{})}),
        a.git?h('button',{class:'btn ghost',type:'button',text:'شغّلي مهمة GitHub في أقرب فرصة',onclick:e=>save(e.currentTarget,{runNow:Date.now()},'ستبدأ المهمة عندما يفحص GitHub الموعد، وقد يتأخر ذلك.')}):null,
        on?h('button',{class:'btn ghost',type:'button',text:'أوقفي التوليد التلقائي',onclick:e=>{draft={...d,git:false,app:false};save(e.currentTarget,{git:false,app:false})}}):null,
        a.git?h('button',{class:'btn ghost',type:'button',text:'اجلبي الجديد الآن',onclick:async e=>{const b=e.currentTarget;b.disabled=true;const n=await pull(true);if(!n&&!dock.on('in'))toast('لا تسجيلات جديدة.');b.disabled=false}}):null));
  }
  /* four places: the whole picture, the recordings, the upload, the settings */
  const TAB={},PANE={};
  const setTab=k=>{tab=k;keep();for(const x in PANE){PANE[x].hidden=x!==k;TAB[x].setAttribute('aria-selected',String(x===k));TAB[x].tabIndex=x===k?0:-1}};
  const tabs=h('div',{class:'studio-tabs',role:'tablist'},[['over','نظرة عامة'],['rec','التسجيلات'],['up','الرفع'],['set','الإعدادات']].map(([k,t])=>TAB[k]=h('button',{type:'button',role:'tab',onclick:()=>{setTab(k);if(k==='rec')draw()},
    onkeydown:e=>{const d={ArrowLeft:1,ArrowRight:-1}[e.key];if(!d)return;const ks=Object.keys(TAB),n=ks[(ks.indexOf(k)+d*(getComputedStyle(box).direction==='rtl'?1:-1)+ks.length)%ks.length];setTab(n);TAB[n].focus();if(n==='rec')draw()}},h('span',{text:t}),h('small',{}))));
  const pane=(k,...xs)=>PANE[k]=h('div',{role:'tabpanel'},...xs);
  /* says that nothing runs, too: the bar at the top is there only when something does */
  const calm=h('p',{class:'studio-calm',text:'لا يوجد توليد ولا رفع يعمل الآن.'}),calmNow=()=>{calm.hidden=dock.on('gen')||dock.on('up')};dock.seen.add(calmNow);calmNow();
  box.replaceChildren(tabs,calm,
    pane('over',h('h3',{text:'ما ينتظركِ'}),waits,h('p',{class:'hint',text:'هذه الأعداد من هذا التطبيق على هذا الجهاز فقط. ما وُلّد في المتصفح أو في تطبيق آخر يبقى فيه حتى يُرفع منه.'}),h('h3',{text:'كل الأقسام'}),overview),
    pane('rec',KIND_CHIPS,LV_CHIPS,mark,nav,VIEW_CHIPS,status,h('div',{class:'acts'},runBtn,tryBtn,upBtn,redoBtn,allBtn),upHint,pairRow,pairHint,rawBox,slot,list),
    pane('up',h('p',{class:'hint',text:'«ارفعي المدقَّق» ينشر فقط ما ضُغط بجواره «تم التدقيق». حذف تسجيل من الموقع يعيد صوت الجهاز مكانه حتى يُرفع غيره.'}),
      h('div',{class:'acts'},pubOkBtn,pubBtn),
      h('h3',{text:'الاتصال بـGitHub'}),
      h('div',{class:'grid2'},h('label',{class:'f'},'رمز GitHub',tok),h('label',{class:'f'},'الريبو',repo)),
      h('p',{class:'hint',text:'يحتاج رمز GitHub بصلاحية «Contents: Read and write» على ريبو التطبيق فقط. يُحفظ على هذا الجهاز فقط.'}),
      h('a',{href:'https://github.com/settings/personal-access-tokens/new',target:'_blank',rel:'noopener',text:'أنشئي رمزاً على GitHub ↗'})),
    pane('set',planBox,h('h3',{text:'التوليد'}),h('label',{class:'f'},'نموذج التوليد الجديد',modelSel),
      h('p',{class:'hint',text:'يُستعمل للتوليد الجديد فقط. القائمة تعرض كل تسجيل موجود أياً كان النموذج الذي ولّده.'}),
      h('label',{class:'studio-mark'},downBox,h('span',{text:'المتابعة تلقائياً بالنموذج الأدنى عند توقّف نموذج'})),
      h('p',{class:'hint',text:'بالمفتاح الأول من أعلى نموذج مجاني إلى أدناه، ثم بالمفتاح الثاني بالترتيب نفسه، بلا Pro. لا يُستبدل تسجيل موجود بآخر من نموذج أدنى.'}),
      h('label',{class:'f'},'انتظار بين الطلبات (ثوانٍ)',delay),
      h('p',{class:'hint',text:'الأبجدية وتعابير الدرس: طلب واحد لعشرات المقاطع معاً.'}),
      h('p',{class:'hint',text:'مع المفتاح المجاني الحدّ اليومي لنماذج الصوت صغير: إن انتهى، توقّفي وتابعي غداً. ما وُلّد يبقى محفوظاً على جهازكِ ويُستعمل فيه فوراً.'})));
  planView();setTab(tab);await draw();
  /* the job on GitHub works through this too (tools/audio-auto.mjs) */
  D.studio={auto,stop:()=>{stop=true},busy:()=>busy,texts:async()=>Object.fromEntries((await itemsOf(model,abcModel)).map(it=>[it.id,it.text])),clips:()=>db.all()};
  if(window.DT_AUTO_JOB)return;
  setInterval(autoTick,30e3);if(autoGet().git)pull().then(autoTick);else autoTick();
}
D.audioStudioMount=mount;D.audioStudioItems=items;D.audioStudioOpen=open;
/* one commit of text files to the site (used by «كتاب يوتيوب» to add a video to the ready library).
   files: [{path, content (string) | update(old string|null) → string}] */
D.ghToken=()=>store.get(GH_KEY,{}).token||'';
D.ghCommit=async(files,message,token)=>{
  const g=store.get(GH_KEY,{});token=token||g.token;if(!token)throw new Error('أضيفي رمز GitHub أولاً.');
  const repo=g.repo||repoGuess();if(token!==g.token)store.set(GH_KEY,{...g,token,repo});
  const ref=await gh(token,'GET',`repos/${repo}/git/ref/heads/main`);if(!ref)throw new Error('لم أجد الفرع main في '+repo);
  const head=ref.object.sha,base=(await gh(token,'GET',`repos/${repo}/git/commits/${head}`)).tree.sha,tree=[];
  for(const f of files){let c=f.content;
    if(f.update){const cur=await gh(token,'GET',`repos/${repo}/contents/${f.path}?ref=main`);c=f.update(cur?new TextDecoder().decode(Uint8Array.from(atob(cur.content.replace(/\s/g,'')),x=>x.charCodeAt(0))):null)}
    const b=await gh(token,'POST',`repos/${repo}/git/blobs`,{content:utf8b64(c),encoding:'base64'});tree.push({path:f.path,mode:'100644',type:'blob',sha:b.sha})}
  const t=await gh(token,'POST',`repos/${repo}/git/trees`,{base_tree:base,tree});
  const cm=await gh(token,'POST',`repos/${repo}/git/commits`,{message,tree:t.sha,parents:[head]});
  await gh(token,'PATCH',`repos/${repo}/git/refs/heads/main`,{sha:cm.sha});return cm.sha;
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
