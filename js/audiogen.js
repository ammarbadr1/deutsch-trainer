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
const GH_KEY='dt_gh_v1';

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
  const base=`Standard German (Hochdeutsch) without regional accent, ${PACE[level]}. This is a listening exercise for learners of German (CEFR ${level}).`;
  /* competency clips (cp-*): real speed and casual speech at every level, fillers and contractions spoken as written */
  if(x.comp)return `Standard German as native speakers really talk in everyday life: natural native speed, casual and relaxed, fillers, contractions and self-corrections spoken exactly as written. Do not slow down for learners.${new Set(x.lines.map(l=>l.speaker)).size>1?' Each speaker with a clearly different voice.':''}`;
  if(x.kind==='dialog')return `${base} Make it sound like a real everyday conversation: natural intonation, each speaker with a clearly different voice.`;
  if(x.kind==='story')return `${base} It is a short story told by a narrator: warm, lively storytelling.`;
  return `${base} It is a recorded message or announcement by "${x.lines[0].speaker}" (for example a voicemail, a loudspeaker announcement or a radio item): speak it as a real one would sound, with numbers, times and names pronounced very clearly.`;
}
const label=s=>s.normalize('NFKD').replace(/[^A-Za-z0-9]/g,'')||'Speaker';
function request(it){
  const speakers=Object.keys(it.voices);
  if(speakers.length===1)return{contents:[{parts:[{text:`[Voice direction – never read this part aloud: ${it.style}]\nRead ONLY the following text aloud, exactly as written, without adding anything:\n\n${it.lines.map(l=>l.de).join('\n')}`}]}],
    generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:it.voices[speakers[0]]}}}}};
  if(speakers.length>2)throw new Error(`${it.id}: ${speakers.length} speakers; Gemini multi-speaker TTS supports 2`);
  return{contents:[{parts:[{text:`${it.style}\nPerform the following conversation between ${speakers.map(label).join(' and ')} exactly as written, without reading the speaker names:\n\n${it.lines.map(l=>`${label(l.speaker)}: ${l.de}`).join('\n')}`}]}],
    generationConfig:{responseModalities:['AUDIO'],speechConfig:{multiSpeakerVoiceConfig:{speakerVoiceConfigs:speakers.map(s=>({speaker:label(s),voiceConfig:{prebuiltVoiceConfig:{voiceName:it.voices[s]}}}))}}}};
}
async function items(model){
  const out=[];
  for(const lv of LEVELS)for(const L of[...((D.COURSE_START||{})[lv.toUpperCase()]||[]),...(D.COURSE[lv.toUpperCase()]||[])]){
    const x=L.listen;if(!x||!(x.lines||[]).length)continue;
    const lines=x.lines.map(l=>({speaker:String(l.speaker).trim(),gender:l.gender,de:String(l.de).trim()}));
    const level=lv.toUpperCase(),voices=await castVoices(lines);
    const it={id:L.id,lv,level,text:textKey(x.lines),kind:x.kind,title_ar:x.title_ar,unit:L.title_de,lines,voices,style:style(level,{...x,lines}),model};
    it.key=await sha1(JSON.stringify([model,it.style,it.voices,it.lines]));
    it.file=`audio/${lv}/${it.id}-listen.mp3`;
    out.push(it);
  }
  /* the letter names of «الأبجدية»: one short clip per letter, the same voice for all */
  for(const x of(D.ABC||[])){
    const lines=x.clipLines,voices={Alphabet:'Kore'};
    const st=`Standard German (Hochdeutsch). This is the name of one letter of the German alphabet, as Germans say it when they spell a word (Buchstabieren). Say only this letter name, once, clearly and calmly, with German pronunciation [${x.ipa}]. Do not say anything else.`;
    const it={id:x.clipId,lv:'abc',level:'A1',text:textKey(lines),kind:'announce',title_ar:'الأبجدية: '+x.l,unit:'Alphabet',lines,voices,style:st,model};
    it.key=await sha1(JSON.stringify([model,it.style,it.voices,it.lines]));
    it.file=`audio/abc/${x.clipId}.mp3`;
    out.push(it);
  }
  /* the practice bank: skills listening (sb-*) and competency clips (cp-*) */
  for(const lv of LEVELS){const B=(D.BANK||{})[lv.toUpperCase()]||{};
    for(const x0 of[...(B.listen||[]),...(B.comp||[]).map(x=>({...x,comp:true,kind:new Set((x.lines||[]).map(l=>l.speaker)).size>1?'dialog':'announce',title_ar:'اختبار الكفاءة: استماع'}))]){
      if(!(x0.lines||[]).length)continue;
      const lines=x0.lines.map(l=>({speaker:String(l.speaker).trim(),gender:l.gender,de:String(l.de).trim()}));
      const level=lv.toUpperCase(),voices=await castVoices(lines);
      const it={id:x0.id,lv,level,text:textKey(x0.lines),kind:x0.kind,title_ar:x0.title_ar||'',unit:x0.comp?'Kompetenztest':'Übung',lines,voices,style:style(level,{...x0,lines}),model};
      it.key=await sha1(JSON.stringify([model,it.style,it.voices,it.lines]));
      it.file=`audio/${lv}/${it.id}-listen.mp3`;
      out.push(it);
    }}
  return out;
}

/* ---------- clips on this device ---------- */
const db=(()=>{let p;const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('dt-audio',1);r.onupgradeneeded=()=>r.result.createObjectStore('clips',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
  const tx=async(mode,fn)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction('clips',mode);const r=fn(t.objectStore('clips'));t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)})};
  return{get:id=>tx('readonly',s=>s.get(id)),put:x=>tx('readwrite',s=>s.put(x)),all:()=>tx('readonly',s=>s.getAll()),del:id=>tx('readwrite',s=>s.delete(id))}})();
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
const siteManifest=()=>siteMf||(siteMf=fetch('audio/manifest.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>({})));

/* ---------- Gemini TTS ---------- */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function listModels(){
  const r=await fetch(D.API+'models?pageSize=200&key='+encodeURIComponent(S.key));if(!r.ok)throw{code:r.status===400||r.status===403?'bad_key':'net',message:'HTTP '+r.status};
  return((await r.json()).models||[]).map(m=>m.name.replace(/^models\//,'')).filter(n=>/tts/i.test(n));
}
async function tts(it,stopped,say){
  for(let attempt=1;;attempt++){
    const r=await fetch(D.API+'models/'+encodeURIComponent(it.model)+':generateContent?key='+encodeURIComponent(S.key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request(it))});
    if(r.ok){const j=await r.json();const p=(((j.candidates||[])[0]||{}).content||{}).parts||[];const a=p.find(x=>x.inlineData);
      if(!a)throw new Error('لم يصل صوت في الردّ');
      const rate=+((a.inlineData.mimeType||'').match(/rate=(\d+)/)||[])[1]||24000;
      const bin=atob(a.inlineData.data),pcm=new Int16Array(bin.length>>1);for(let i=0;i<pcm.length;i++)pcm[i]=(bin.charCodeAt(2*i)|bin.charCodeAt(2*i+1)<<8)<<16>>16;
      return{pcm,rate}}
    const body=await r.text();let msg=body.slice(0,300);try{msg=JSON.parse(body).error.message||msg}catch{}
    if(r.status===429&&/limit:\s*0\b|free_tier/i.test(body)&&/limit:\s*0\b/.test(body))throw{code:'quota_model',message:`مفتاحكِ المجاني لا يتيح النموذج ${it.model}. اختاري gemini-2.5-flash-preview-tts من «النموذج» وأعيدي المحاولة.`};
    if(r.status===429&&/per.?day|PerDay|daily/i.test(body))throw{code:'quota_day',message:'انتهى حدّ اليوم لهذا النموذج. تابعي غداً، وما وُلّد محفوظ.'};
    const hint=+((body.match(/"retryDelay":\s*"(\d+)/)||[])[1]||0);
    if((r.status===429||r.status>=500)&&attempt<6&&!stopped()){const w=Math.min(120,Math.max(hint+2,15*2**(attempt-1)));say(`الخادم يطلب الانتظار (${r.status})، أنتظر ${w} ثانية… السبب: ${msg.slice(0,120)}`);await sleep(w*1000);continue}
    throw{code:r.status===429?'quota':'net',message:`HTTP ${r.status}: ${msg}`};
  }
}
/* ---------- the alphabet in one clip, cut into one clip per letter ---------- */
function splitAtPauses(pcm,rate,n){
  const fr=Math.round(rate*.01),F=Math.floor(pcm.length/fr),en=new Float32Array(F);let peak=1;
  for(let f=0;f<F;f++){let m=0;for(let i=f*fr;i<(f+1)*fr;i++){const v=Math.abs(pcm[i]);if(v>m)m=v}en[f]=m;if(m>peak)peak=m}
  const th=peak*.04,sound=[...en].map(v=>v>th);
  let segs=[];for(let f=0;f<F;){if(!sound[f]){f++;continue}let e=f;while(e<F&&(sound[e]||sound.slice(e,e+12).some(Boolean)))e++;segs.push([f,e]);f=e}
  segs=segs.filter(([a,b])=>b-a>=6); /* drop clicks under 60 ms */
  while(segs.length>n){let k=0,g=1e9;for(let i=0;i<segs.length-1;i++){const d=segs[i+1][0]-segs[i][1];if(d<g){g=d;k=i}}segs.splice(k,2,[segs[k][0],segs[k+1][1]])}
  if(segs.length!==n)return null;
  return segs.map(([a,b])=>pcm.slice(Math.max(0,(a-8)*fr),Math.min(pcm.length,(b+10)*fr)));
}
async function genAbc(list,stopped,say){
  const st=`Standard German (Hochdeutsch). These are names of letters of the German alphabet, as Germans say them when they spell a word (Buchstabieren). Say each one exactly once, clearly and calmly, with German pronunciation, and make a pause of about one second after each one. Pronunciation: ${list.map(it=>`${it.lines[0].de} [${(D.ABC.find(x=>x.clipId===it.id)||{}).ipa}]`).join(', ')}.`;
  const one={id:'abc',model:list[0].model,voices:{Alphabet:'Kore'},style:st,lines:list.map(it=>({speaker:'Alphabet',gender:'f',de:it.lines[0].de+'.'}))};
  const{pcm,rate}=await tts(one,stopped,say);
  const parts=splitAtPauses(pcm,rate,list.length);
  if(!parts)throw new Error('لم أستطع تقطيع التسجيل إلى حروف منفصلة. أعيدي المحاولة لاحقاً.');
  /* a letter name lasts about a second; a longer piece means the voice also read the instructions */
  if(parts.some(p=>p.length/rate>2.5))throw new Error('قرأ Gemini التعليمات مع الحروف، فلم أحفظ شيئاً. أعيدي المحاولة.');
  for(let i=0;i<list.length;i++){const it=list[i],blob=await mp3(parts[i],rate);
    await db.put({id:it.id,file:it.file,text:it.text,key:it.key,model:it.model,voices:it.voices,seconds:Math.round(parts[i].length/rate*10)/10,made:new Date().toISOString(),mp3:blob})}
  return list.length;
}
/* loudness: scale to a peak of about -1.5 dBFS, then MP3 64 kb/s mono (same as the terminal tool) */
let lameP=null;
const loadLame=()=>lameP||(lameP=new Promise((res,rej)=>{if(window.lamejs&&window.lamejs.Mp3Encoder)return res();const s=document.createElement('script');s.src='js/vendor/lame.min.js';s.onload=()=>res();s.onerror=()=>rej(new Error('lame.min.js'));document.head.append(s)}));
async function mp3(pcm,rate){
  await loadLame();
  let peak=1;for(let i=0;i<pcm.length;i++){const v=Math.abs(pcm[i]);if(v>peak)peak=v}
  const g=Math.min(4,27500/peak);const s=new Int16Array(pcm.length);for(let i=0;i<pcm.length;i++)s[i]=Math.max(-32768,Math.min(32767,Math.round(pcm[i]*g)));
  const enc=new window.lamejs.Mp3Encoder(1,rate,64),out=[];
  for(let i=0;i<s.length;i+=1152){const b=enc.encodeBuffer(s.subarray(i,i+1152));if(b.length)out.push(b)}
  const f=enc.flush();if(f.length)out.push(f);
  return new Blob(out,{type:'audio/mpeg'});
}

/* ---------- GitHub: one commit with the clips and the merged manifest ---------- */
function repoGuess(){const m=location.hostname.match(/^([^.]+)\.github\.io$/);const r=location.pathname.split('/').filter(Boolean)[0];return m&&r?`${m[1]}/${r}`:'ammarbadr1/deutsch-trainer'}
const b64=async blob=>{const u=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode(...u.subarray(i,i+0x8000));return btoa(s)};
const utf8b64=str=>{const u=new TextEncoder().encode(str);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode(...u.subarray(i,i+0x8000));return btoa(s)};
async function gh(token,method,url,body){
  const r=await fetch('https://api.github.com/'+url,{method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  if(r.status===404&&method==='GET')return null;
  if(!r.ok){const t=(await r.text()).slice(0,200);throw new Error(r.status===401?'رمز GitHub غير صالح أو انتهت صلاحيته.':r.status===403||r.status===404?'الرمز لا يملك صلاحية الكتابة على هذا الريبو (Contents: Read and write).':`GitHub ${r.status}: ${t}`)}
  return r.status===204?null:r.json();
}
async function publish(token,repo,clips,say){
  const ref=await gh(token,'GET',`repos/${repo}/git/ref/heads/main`);if(!ref)throw new Error('لم أجد الفرع main في '+repo);
  const head=ref.object.sha,base=(await gh(token,'GET',`repos/${repo}/git/commits/${head}`)).tree.sha;
  const cur=await gh(token,'GET',`repos/${repo}/contents/audio/manifest.json?ref=main`);
  const manifest=cur?JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(cur.content.replace(/\s/g,'')),c=>c.charCodeAt(0)))):{};
  const tree=[];let n=0;
  for(const c of clips){
    say(`أرفع ${++n} من ${clips.length}: ${c.id}…`);
    const blob=await gh(token,'POST',`repos/${repo}/git/blobs`,{content:await b64(c.mp3),encoding:'base64'});
    tree.push({path:c.file,mode:'100644',type:'blob',sha:blob.sha});
    manifest[c.id]={file:c.file,text:c.text,key:c.key,model:c.model,voices:c.voices,seconds:c.seconds,made:c.made};
  }
  const mf=await gh(token,'POST',`repos/${repo}/git/blobs`,{content:utf8b64(JSON.stringify(manifest,null,1)+'\n'),encoding:'base64'});
  tree.push({path:'audio/manifest.json',mode:'100644',type:'blob',sha:mf.sha});
  const t=await gh(token,'POST',`repos/${repo}/git/trees`,{base_tree:base,tree});
  const cm=await gh(token,'POST',`repos/${repo}/git/commits`,{message:`Add listening audio: ${clips.map(c=>c.id).join(', ')}\n\nGenerated in the app (استوديو الأصوات) with ${[...new Set(clips.map(c=>c.model))].join(', ')}.`,tree:t.sha,parents:[head]});
  await gh(token,'PATCH',`repos/${repo}/git/refs/heads/main`,{sha:cm.sha});
  return cm.sha;
}

/* ---------- UI ---------- */
function mount(){
  const card=document.getElementById('audioCard');if(!card)return;
  card.replaceChildren(h('h2',{class:'h2',style:'margin-top:0',text:'أصوات تمارين الاستماع'}),
    h('p',{class:'why',text:'تولّد أصواتاً طبيعية لكل تمارين الاستماع في الدروس بمفتاح Gemini الخاص بكِ، ثم ترفعينها إلى الموقع ليسمعها كل المستخدمين. بدونها يقرأ التطبيق النص بصوت الجهاز.'}),
    h('button',{class:'btn',type:'button',text:'افتحي استوديو الأصوات',onclick:open}));
}
async function open(){
  const card=document.getElementById('audioCard');
  if(!S.key){D.needKey();return}
  const box=h('div',{class:'studio'},h('div',{class:'typing',text:'أجهّز القائمة…'}));card.replaceChildren(h('h2',{class:'h2',style:'margin-top:0',text:'استوديو الأصوات'}),box);
  let models=[];try{models=await listModels()}catch(e){box.replaceChildren(h('p',{class:'why',text:'تعذّر جلب النماذج: '+D.failMsg(e)}));return}
  if(!models.length){box.replaceChildren(h('p',{class:'why',text:'مفتاحكِ لا يتيح أي نموذج لتحويل النص إلى صوت (TTS).'}));return}
  const pref=PREF_MODELS.find(m=>models.includes(m))||models[0];
  const modelSel=h('select',{dir:'ltr'},models.map(m=>h('option',{value:m,text:m,selected:m===pref?'':null})));
  const lvSel=h('select',{},h('option',{value:'',text:'كل المستويات'}),LEVELS.map(l=>h('option',{value:l,text:l.toUpperCase()})),h('option',{value:'abc',text:'الأبجدية'}));
  const delay=h('input',{type:'number',min:'0',max:'120',value:'8',dir:'ltr',style:'width:5em'});
  const status=h('p',{class:'hint',role:'status'});const list=h('div',{class:'studio-list'});
  const runBtn=h('button',{class:'btn',type:'button',text:'ولّدي الناقص'}),stopBtn=h('button',{class:'btn ghost',type:'button',text:'إيقاف',hidden:true});
  const tok=h('input',{type:'password',dir:'ltr',autocomplete:'off',placeholder:'github_pat_…',value:store.get(GH_KEY,{}).token||''});
  const repo=h('input',{type:'text',dir:'ltr',value:store.get(GH_KEY,{}).repo||repoGuess()});
  const pubBtn=h('button',{class:'btn',type:'button',text:'ارفعي إلى الموقع'});
  let all=[],stop=false,busy=false;const player=new Audio();
  const say=t=>{status.textContent=t};
  async function state(it,mf,local){const c=local[it.id],p=mf[it.id];
    if(c&&c.key===it.key&&!(p&&p.key===it.key))return'local';
    if(p&&p.key===it.key)return'site';
    if(p&&p.text===it.text)return'site-old';
    return'none'}
  const LABEL={site:'منشور ✓',local:'على جهازكِ، لم يُرفع بعد','site-old':'منشور بإعدادات أقدم',none:'لم يُولَّد'};
  async function draw(){
    all=await items(modelSel.value);const mf=await siteManifest(),local=Object.fromEntries((await db.all()).map(c=>[c.id,c]));
    const shown=all.filter(it=>!lvSel.value||it.lv===lvSel.value);const st={};
    for(const it of all)st[it.id]=await state(it,mf,local);
    const count=k=>shown.filter(it=>st[it.id]===k).length;
    const lettersOnly=shown.length&&shown.every(it=>it.lv==='abc'),piper=shown.filter(it=>st[it.id]==='site-old'&&/^piper/.test((mf[it.id]||{}).key||'')).length;
    say(lettersOnly?`${shown.length} حرفاً: ${count('site')} بصوت Gemini، ${count('local')} على جهازكِ ينتظر الرفع ${piper?`، ${piper} بصوت مؤقت (Piper)`:''}${count('none')+count('site-old')-piper?`، ${count('none')+count('site-old')-piper} بلا صوت`:''}. «ولّدي الناقص» يولّدها كلها في طلب واحد إلى Gemini.`
      :`${shown.length} تمريناً: ${count('site')} منشور، ${count('local')} على جهازكِ ينتظر الرفع، ${count('none')+count('site-old')} لم يُولَّد.`);
    list.replaceChildren(...shown.map(it=>h('div',{class:'exm studio-row'},
      h('div',{},h('b',{text:`${it.level} · ${it.title_ar}`}),h('div',{class:'why',style:'margin:0',text:`${it.unit} · ${Object.entries(it.voices).map(([s,v])=>`${s}: ${v}`).join('، ')}`}),h('span',{class:'badge'+(st[it.id]==='site'?' m':''),text:st[it.id]==='site-old'&&/^piper/.test((mf[it.id]||{}).key||'')?'صوت مؤقت (Piper)، سيُستبدل':LABEL[st[it.id]]})),
      h('div',{class:'acts',style:'margin:0'},
        st[it.id]!=='none'?h('button',{class:'mini spk',type:'button',text:'استمعي',onclick:async()=>{const c=local[it.id];player.src=c&&c.key===it.key?URL.createObjectURL(c.mp3):(mf[it.id]||{}).file;player.play().catch(()=>toast('تعذّر التشغيل'))}}):null,
        h('button',{class:'mini',type:'button',text:st[it.id]==='none'?'ولّدي':'أعيدي التوليد',onclick:()=>run([it],true)})))));
    pubBtn.disabled=!count('local')&&!Object.values(st).includes('local');
    return st;
  }
  async function run(list0,force){
    if(busy)return;busy=true;stop=false;runBtn.hidden=true;stopBtn.hidden=false;let made=0,failed=0;
    try{
      const st=await draw();let todo=list0||all.filter(it=>(!lvSel.value||it.lv===lvSel.value)&&(st[it.id]==='none'||st[it.id]==='site-old'));
      if(!todo.length){say('كل التمارين المختارة لها صوت. لا شيء لتوليده.');return}
      /* the letter names: one request for all of them, cut at the pauses (30 requests would hit the daily free limit) */
      const abc=todo.filter(it=>it.lv==='abc');todo=todo.filter(it=>it.lv!=='abc');
      if(abc.length&&!stop){say(`أولّد أسماء ${abc.length} حرفاً في طلب واحد…`);
        try{const n=await genAbc(abc,()=>stop,say);made+=n;await draw()}
        catch(e){failed+=abc.length;say(e&&e.message?e.message:'تعذّر توليد الأبجدية');if(e&&(e.code==='quota_day'||e.code==='quota_model'))return}
        if(todo.length&&!stop)await sleep((+delay.value||0)*1000)}
      for(let i=0;i<todo.length&&!stop;i++){const it=todo[i];
        say(`أولّد ${i+1} من ${todo.length}: ${it.level} · ${it.title_ar}…`);
        try{const{pcm,rate}=await tts(it,()=>stop,say);const secs=pcm.length/rate,words=it.lines.map(l=>l.de).join(' ').split(/\s+/).length;
          const blob=await mp3(pcm,rate);
          await db.put({id:it.id,file:it.file,text:it.text,key:it.key,model:it.model,voices:it.voices,seconds:Math.round(secs*10)/10,made:new Date().toISOString(),mp3:blob});made++;
          if(secs<words*.25)toast(`${it.title_ar}: المقطع أقصر من المتوقع، استمعي إليه`);
        }catch(e){failed++;if(e&&(e.code==='quota_day'||e.code==='quota_model')){say(e.message);break}say(`تعذّر ${it.title_ar}: ${e.message||e}`);if(todo.length>1)await sleep(3000)}
        await draw();if(i<todo.length-1&&!stop)await sleep((+delay.value||0)*1000);
      }
      if(!/حدّ اليوم|لا يتيح النموذج/.test(status.textContent))say(`انتهى: وُلّد ${made}${failed?`، وتعذّر ${failed}`:''}. استمعي إليها ثم ارفعيها إلى الموقع.`);
    }finally{busy=false;runBtn.hidden=false;stopBtn.hidden=true}
  }
  runBtn.onclick=()=>run(null);stopBtn.onclick=()=>{stop=true;say('سأتوقّف بعد المقطع الحالي…')};
  modelSel.onchange=draw;lvSel.onchange=draw;
  pubBtn.onclick=async()=>{
    const token=tok.value.trim(),r=repo.value.trim();if(!token){toast('ضعي رمز GitHub أولاً');tok.focus();return}
    store.set(GH_KEY,{token,repo:r});pubBtn.disabled=true;
    try{const mf=await siteManifest();const clips=(await db.all()).filter(c=>{const it=all.find(x=>x.id===c.id);return it&&c.key===it.key&&!(mf[c.id]&&mf[c.id].key===c.key)});
      if(!clips.length){say('لا مقاطع جديدة للرفع.');return}
      const sha=await publish(token,r,clips,say);
      siteMf=null;const m=await siteManifest();for(const c of clips)m[c.id]={file:c.file,text:c.text,key:c.key};siteMf=Promise.resolve(m);
      await draw();say(`رُفع ${clips.length} مقطعاً إلى GitHub (${sha.slice(0,7)}). يسمعها المستخدمون بعد أن يُحدَّث الموقع، عادة خلال دقيقة أو دقيقتين.`);
    }catch(e){say('تعذّر الرفع: '+(e.message||e))}finally{pubBtn.disabled=false}
  };
  box.replaceChildren(
    h('div',{class:'grid2'},h('label',{class:'f'},'النموذج',modelSel),h('label',{class:'f'},'المستوى',lvSel)),
    h('label',{class:'f'},'انتظار بين الطلبات (ثوانٍ)',delay),
    h('p',{class:'hint',text:'كل مقطع طلب واحد إلى Gemini. مع المفتاح المجاني الحدّ اليومي لنماذج الصوت صغير: إن انتهى، توقّفي وتابعي غداً. ما وُلّد يبقى محفوظاً على جهازكِ ويُستعمل فيه فوراً.'}),
    h('div',{class:'acts'},runBtn,stopBtn),status,list,
    h('h3',{text:'الرفع إلى الموقع',style:'margin:16px 0 4px'}),
    h('p',{class:'hint',text:'يحتاج رمز GitHub بصلاحية «Contents: Read and write» على ريبو التطبيق فقط. يُحفظ على هذا الجهاز فقط.'}),
    h('a',{href:'https://github.com/settings/personal-access-tokens/new',target:'_blank',rel:'noopener',text:'أنشئي رمزاً على GitHub ↗'}),
    h('div',{class:'grid2'},h('label',{class:'f'},'رمز GitHub',tok),h('label',{class:'f'},'الريبو',repo)),
    h('div',{class:'acts'},pubBtn));
  /* letters still without a Gemini voice: open on «الأبجدية», so «ولّدي الناقص» makes only them (one request) */
  const st0=await draw();if(Object.entries(st0).some(([id,v])=>id.startsWith('abc-')&&v!=='site')){lvSel.value='abc';await draw()}
}
D.audioStudioMount=mount;D.audioStudioItems=items;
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
