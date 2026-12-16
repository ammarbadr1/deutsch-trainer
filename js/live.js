/* live.js — real-time voice conversation via Gemini Live API (WebSocket), corrections after the call */
(()=>{
'use strict';
const D=window.DT,{$,h,de,toast,LEVELS,EXAM,S}=D;
const WS='wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';
const L={ws:null,on:false,ctxIn:null,ctxOut:null,stream:null,node:null,src:null,playT:0,sources:[],turns:[],t0:0,timer:null,exam:null,lastRole:null,cur:null,wake:null,buf:[],bufLen:0,ratio:1};
const log=$('#l-log');
const state=t=>$('#l-state').textContent=t;
const scrollEnd=()=>{const l=log.lastElementChild;if(l)l.scrollIntoView({block:'end'})};

$('#l-level').addEventListener('change',()=>{const p=D.P();D.saveProfile({...p,level:$('#l-level').value})});

function sysPrompt(){
  const lvl=$('#l-level').value;
  if(L.exam)return `Du bist Prüfer in einer mündlichen Deutschprüfung (DTZ). ${D.persona()} ${L.exam.de}
Sprich langsam und deutlich, nur Deutsch, 1–3 Sätze pro Beitrag. Korrigiere während der Prüfung nicht. Wenn der Teil vollständig ist, sag freundlich, dass dieser Teil beendet ist.`;
  return `Du bist ein geduldiger, warmherziger Deutsch-Gesprächstrainer am Telefon. ${D.persona()} Niveau: ${lvl} (${LEVELS[lvl][1]}). Thema bzw. Rollenspiel: ${D.topicText($('#l-topic').value)}.${D.focusText()}
Regeln: Sprich langsam und deutlich, nur Deutsch, kurze Sätze passend zum Niveau, höchstens 2–3 Sätze, und ende meistens mit einer Frage. Wenn sie einen Fehler macht, unterbrich nicht und erkläre nichts, sondern wiederhole die richtige Form natürlich in deiner Antwort (Recast). Wenn sie nicht weiterweiß oder Arabisch spricht, hilf mit einem einfachen deutschen Satz, den sie nachsprechen kann. Beginne mit einer kurzen Begrüßung mit Namen.${D.memTargetText?D.memTargetText(3):''}`;
}

/* ---------- audio helpers ---------- */
const b64=buf=>{let s='';const b=new Uint8Array(buf);for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>{const bin=atob(s);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u.buffer};
const WORKLET=`class P extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c)this.port.postMessage(c.slice(0));return true}}registerProcessor('pcm-cap',P);`;
function onPCM(f32){
  // resample to 16 kHz if needed (linear), convert to Int16, send ~100 ms chunks
  let x=f32;if(L.ratio!==1){const n=Math.floor(f32.length/L.ratio);x=new Float32Array(n);for(let i=0;i<n;i++){const p=i*L.ratio,j=Math.floor(p),f=p-j;x[i]=(f32[j]||0)*(1-f)+(f32[j+1]||0)*f}}
  L.buf.push(x);L.bufLen+=x.length;
  if(L.bufLen>=1600){const out=new Int16Array(L.bufLen);let o=0;for(const c of L.buf)for(let i=0;i<c.length;i++){const v=Math.max(-1,Math.min(1,c[i]));out[o++]=v<0?v*0x8000:v*0x7fff}
    L.buf=[];L.bufLen=0;send({realtimeInput:{audio:{mimeType:'audio/pcm;rate=16000',data:b64(out.buffer)}}})}
}
function play(b64data){
  if(!L.ctxOut)return;const i16=new Int16Array(unb64(b64data));const f=new Float32Array(i16.length);for(let i=0;i<i16.length;i++)f[i]=i16[i]/32768;
  const buf=L.ctxOut.createBuffer(1,f.length,24000);buf.copyToChannel(f,0);const s=L.ctxOut.createBufferSource();s.buffer=buf;s.connect(L.ctxOut.destination);
  const t=Math.max(L.playT,L.ctxOut.currentTime+.03);s.start(t);L.playT=t+buf.duration;L.sources.push(s);s.onended=()=>{L.sources=L.sources.filter(x=>x!==s)};
}
const stopPlay=()=>{for(const s of L.sources)try{s.stop()}catch{}L.sources=[];if(L.ctxOut)L.playT=L.ctxOut.currentTime};
const send=o=>{if(L.ws&&L.ws.readyState===1)L.ws.send(JSON.stringify(o))};

/* ---------- transcript ---------- */
function addText(role,text){
  if(!text)return;
  if(L.lastRole!==role||!L.cur){
    L.cur={role,text:''};L.turns.push(L.cur);L.lastRole=role;
    L.cur.el=de('div','');log.append(h('div',{class:'msg '+(role==='me'?'me':'coach')},h('div',{class:'who',text:role==='me'?'أنتِ':(L.exam?'الممتحِن':'المدرّب')}),L.cur.el));
  }
  L.cur.text+=text;L.cur.el.textContent=L.cur.text.replace(/\s+/g,' ').trim();scrollEnd();
}

/* ---------- start / stop ---------- */
async function start(opts={}){
  if(L.on)return;
  if(!S.key){toast(D.failMsg({code:'no_key'}));D.show('settings');return}
  if(!navigator.mediaDevices||!window.AudioContext&&!window.webkitAudioContext){toast('هذا المتصفح لا يدعم المكالمة الصوتية. جرّبي Chrome.');return}
  L.exam=opts.exam?{...opts.exam,...opts.exam.make()}:null;
  if(opts.exam){$('#l-topic').value=opts.exam.id}else{const v=$('#l-topic').value;const ex=EXAM.find(x=>x.id===v);if(ex)L.exam={...ex,...ex.make()}}
  log.replaceChildren();L.turns=[];L.lastRole=null;L.cur=null;
  if(L.exam){const b=h('div',{class:'note'},h('h3',{text:L.exam.ar}),h('p',{text:L.exam.task_ar,style:'margin:0 0 6px'}));if(L.exam.points.length)b.append(h('div',{class:'words'},L.exam.points.map(p=>h('span',{class:'chip de',text:p}))));log.append(b)}
  const btn=$('#l-call');btn.disabled=true;state('يتّصل…');
  try{
    L.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}});
  }catch{btn.disabled=false;state('الميكروفون غير مسموح. اسمحي به من إعدادات المتصفح.');return}
  const AC=window.AudioContext||window.webkitAudioContext;
  try{L.ctxIn=new AC({sampleRate:16000})}catch{L.ctxIn=new AC()}
  L.ratio=L.ctxIn.sampleRate/16000;
  L.ctxOut=new AC({sampleRate:24000});L.playT=0;
  try{
    const url=URL.createObjectURL(new Blob([WORKLET],{type:'application/javascript'}));
    await L.ctxIn.audioWorklet.addModule(url);URL.revokeObjectURL(url);
  }catch{btn.disabled=false;cleanup();state('تعذّر تشغيل الصوت في هذا المتصفح.');return}
  const model=S.liveModel||'gemini-2.5-flash-native-audio-preview-12-2025';
  L.ws=new WebSocket(WS+'?key='+encodeURIComponent(S.key));
  L.ws.onopen=()=>send({setup:{model:'models/'+model,generationConfig:{responseModalities:['AUDIO']},systemInstruction:{parts:[{text:sysPrompt()}]},inputAudioTranscription:{},outputAudioTranscription:{}}});
  L.ws.onmessage=async e=>{
    let msg;try{msg=JSON.parse(typeof e.data==='string'?e.data:await e.data.text())}catch{return}
    if(msg.setupComplete){
      L.on=true;btn.disabled=false;btn.classList.add('on');btn.setAttribute('aria-label','إنهاء المكالمة');state('المكالمة جارية… تكلّمي');
      L.src=L.ctxIn.createMediaStreamSource(L.stream);L.node=new AudioWorkletNode(L.ctxIn,'pcm-cap');L.node.port.onmessage=ev=>onPCM(ev.data);L.src.connect(L.node);
      L.t0=Date.now();L.timer=setInterval(tick,1000);tick();
      try{L.wake=await navigator.wakeLock.request('screen')}catch{}
      send({clientContent:{turns:[{role:'user',parts:[{text:L.exam?'Bitte beginnen Sie jetzt die Prüfung.':'Bitte beginne jetzt das Gespräch.'}]}],turnComplete:true}});
      return;
    }
    const sc=msg.serverContent;
    if(sc){
      if(sc.interrupted)stopPlay();
      for(const p of (sc.modelTurn&&sc.modelTurn.parts)||[])if(p.inlineData&&/audio/.test(p.inlineData.mimeType||''))play(p.inlineData.data);
      if(sc.inputTranscription&&sc.inputTranscription.text)addText('me',sc.inputTranscription.text);
      if(sc.outputTranscription&&sc.outputTranscription.text)addText('coach',sc.outputTranscription.text);
    }
    if(msg.goAway)state('ستنتهي المكالمة قريباً (حدّ مدة الجلسة).');
  };
  L.ws.onerror=()=>{};
  L.ws.onclose=e=>{const was=L.on;btn.disabled=false;if(!was){cleanup();state(e.reason?'تعذّر الاتصال: '+e.reason:'تعذّر الاتصال. تحقّقي من المفتاح ومن «نموذج المكالمة» في الإعدادات.');return}stop(true)};
}
function tick(){const s=Math.floor((Date.now()-L.t0)/1000);$('#l-time').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function cleanup(){
  try{L.node&&L.node.disconnect();L.src&&L.src.disconnect()}catch{}
  if(L.stream)for(const t of L.stream.getTracks())t.stop();
  stopPlay();try{L.ctxIn&&L.ctxIn.close()}catch{}try{L.ctxOut&&L.ctxOut.close()}catch{}
  try{L.wake&&L.wake.release()}catch{}
  clearInterval(L.timer);L.timer=null;L.stream=L.ctxIn=L.ctxOut=L.node=L.src=L.wake=null;L.buf=[];L.bufLen=0;
}
async function stop(remote){
  if(!L.on&&!L.ws)return;
  const dur=L.t0?(Date.now()-L.t0)/60000:0;L.on=false;
  try{L.ws&&L.ws.readyState<2&&L.ws.close()}catch{}L.ws=null;cleanup();
  const btn=$('#l-call');btn.classList.remove('on');btn.setAttribute('aria-label','ابدئي المكالمة');
  state(remote?'انتهت المكالمة.':'انتهت المكالمة. أجهّز التصحيح…');
  const mine=L.turns.filter(t=>t.role==='me').map(t=>t.text.trim()).filter(Boolean);
  if(dur>0){D.addMinutes(dur);D.act('live');D.act('sent',mine.length);D.gainXP(Math.round(dur*3))}
  if(!mine.length){state('انتهت المكالمة. لم يُسجَّل كلام منكِ هذه المرة.');return}
  const hist=L.turns.map(t=>(t.role==='me'?'Lernerin: ':'Trainer: ')+t.text.trim()).join('\n');
  /* keep the conversation so the analysis can be repeated if Gemini fails (also after a reload) */
  const call={hist,mine,exam:L.exam,level:$('#l-level').value,t:Date.now()};
  try{localStorage.setItem('dt_lastcall_v1',JSON.stringify(call))}catch{}
  await analyse(call);
}
async function analyse(call){
  const{hist,mine,exam}=call;
  const wait=h('div',{class:'typing',text:'يحلّل كلامكِ…'});log.append(wait);scrollEnd();
  try{
    if(exam){const r=await D.ask(D.examEvalPrompt(exam,hist));wait.remove();D.renderEval(r,exam,log)}
    else{
      const r=await D.ask(`Du bist Deutschtrainer. ${D.persona()} Niveau ${call.level||$('#l-level').value}. Hier ist ein Telefongespräch zum Üben. Die Beiträge der Lernerin stammen aus automatischer Spracherkennung: ignoriere Zeichensetzung und Groß-/Kleinschreibung, und beachte, dass die Erkennung kleine Fehler manchmal glättet.
Gespräch:
${hist}
Gib NUR JSON zurück: {"summary_ar":"2 kurze ermutigende Sätze auf Arabisch","score":0-100,${D.CORR_SCHEMA},"focus_ar":["bis zu 3 Punkte"],"practice":[{"de":"","ar":""}],"new_words":[{"de":"","ar":""}]}
corrections: bis zu 6 wichtigste Fehler aus ihren Beiträgen. better: bis zu 3 bessere Formulierungen für richtige, aber einfache Sätze. practice: genau 3 Übungssätze.`);
      wait.remove();
      const{card,cs}=D.fixCard({corrections:r.corrections,better:r.better,praise_ar:''});log.append(card);
      for(const c of cs)D.addMistake(c);for(const w of r.new_words||[])D.addWord(w);if(D.memUsage)D.memUsage(mine.join(' '),cs);
      D.renderSummary(r,log);if(typeof r.score==='number')D.addScore('speak',r.score,{live:true});
    }
    state('انتهت المكالمة. التصحيح في الأسفل.');
    try{localStorage.removeItem('dt_lastcall_v1')}catch{}
  }catch(e){
    wait.remove();console.error('call analysis failed',e);
    state('انتهت المكالمة. لم يكتمل التحليل.');
    const again=h('button',{class:'btn',type:'button',text:'أعيدي التحليل'});
    const box=h('div',{class:'note'},h('h3',{text:'تعذّر التحليل'}),h('p',{text:D.failMsg(e),style:'margin:0 0 8px'}),h('p',{class:'hint',text:'كلامكِ في المكالمة محفوظ، ويمكنكِ إعادة التحليل الآن أو لاحقاً من هذه الصفحة.',style:'margin:0 0 8px'}),again);
    again.addEventListener('click',()=>{box.remove();analyse(call)});
    log.append(box);scrollEnd();
  }
}
/* a call whose analysis failed earlier (for example before a reload) can still be analysed */
{let p=null;try{p=JSON.parse(localStorage.getItem('dt_lastcall_v1')||'null')}catch{}
 if(p&&p.hist&&Date.now()-(p.t||0)<7*864e5&&!log.children.length){
   const again=h('button',{class:'btn',type:'button',text:'حلّلي المكالمة السابقة'});
   const box=h('div',{class:'note'},h('h3',{text:'مكالمة سابقة لم تُحلَّل'}),h('p',{text:'تعذّر تحليل آخر مكالمة لكِ، وكلامكِ فيها محفوظ.',style:'margin:0 0 8px'}),again);
   again.addEventListener('click',()=>{box.remove();analyse(p)});log.append(box)}}

$('#l-call').addEventListener('click',()=>{if(L.on)stop(false);else start()});
D.liveStart=start;
window.addEventListener('pagehide',()=>{if(L.on){try{L.ws.close()}catch{}cleanup()}});
})();
