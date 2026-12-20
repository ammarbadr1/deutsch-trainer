/* pronlab.js — Pronunciation Lab: recording, local acoustic analysis (pitch, rhythm, pauses, intonation),
   Gemini audio analysis (words, syllables, sounds), native reference, weak-sound tracking, perception and production drills */
(()=>{
'use strict';
const D=window.DT,{$,h,de,store,norm,toast,S}=D;

/* =================== sound library (Arabic-speaker focus) =================== */
const SOUNDS=[
 {id:'p_b',t:'P و B',ipa:'p / b',tip:'العربية لا تفرّق بينهما. مع P: أغلقي الشفتين ثم أطلقي نفخة هواء قوية دون صوت من الحنجرة (ضعي ورقة أمام فمكِ: يجب أن تتحرّك). مع B: الحنجرة تهتزّ ولا نفخة.',ex:['Paar','Post','Papier','Bus','Brot'],pairs:[['Paar','Bar'],['packen','backen'],['Pein','Bein'],['Pass','Bass']],s:'Peter packt das Paket, Bernd backt Brot.'},
 {id:'ue',t:'Ü',ipa:'yː / ʏ',tip:'قولي «إي» طويلة (i) وأبقي اللسان مكانه، ثم دوّري شفتيكِ كأنكِ تقولين «أو». ليست «يو» ولا «أو».',ex:['müde','für','Tür','Bücher','Glück'],pairs:[['Kiste','Küste'],['vier','für'],['liegen','lügen'],['Mutter','Mütter']],s:'Die müden Kühe stehen früh vor der Tür.'},
 {id:'oe',t:'Ö',ipa:'øː / œ',tip:'قولي «إي» كما في e، ثم دوّري شفتيكِ دون تحريك اللسان. ليست «أو».',ex:['schön','hören','möchte','Öl','können'],pairs:[['lesen','lösen'],['kennen','können'],['schon','schön'],['Hefe','Höfe']],s:'Ich möchte zwei schöne Brötchen und etwas Öl.'},
 {id:'ich',t:'ch بعد e/i (ich-Laut)',ipa:'ç',tip:'ليست «ش» وليست «خ». ضعي اللسان كما في «ي»، ثم أخرجي هواءً بلا صوت. كأنكِ تهمسين «ي» بقوة.',ex:['ich','nicht','Milch','sprechen','Bücher'],pairs:[['Kirche','Kirsche'],['mich','misch'],['Löcher','Löscher']],s:'Ich spreche manchmal nicht mit euch, sondern mit mir.'},
 {id:'ach',t:'ch بعد a/o/u (ach-Laut)',ipa:'x',tip:'قريبة من «خ» العربية لكن أخفّ وأقلّ احتكاكاً. لا تستخدميها بعد e أو i.',ex:['Bach','Buch','noch','auch','kochen'],pairs:[['Dach','dich'],['Buch','Bücher'],['Nacht','nicht']],s:'Am Sonntag lache ich und koche Kuchen.'},
 {id:'r',t:'R الألمانية',ipa:'ʁ / ɐ',tip:'في أول الكلمة: من الحلق، قريبة جداً من «غ» خفيفة دون اهتزاز اللسان. في آخر الكلمة بعد حرف علة تتحوّل إلى «ا» قصيرة: Wasser ≈ فاسا، Lehrer ≈ ليهرا.',ex:['rot','Rad','drei','Uhr','Wasser'],pairs:[['Rand','Land'],['rot','Lot'],['Reis','leis']],s:'Rita fährt drei Runden mit dem roten Rad.'},
 {id:'len',t:'الحروف الطويلة والقصيرة',ipa:'aː / a',tip:'الطول يغيّر المعنى. قاعدة تقريبية: قبل حرف ساكن واحد (أو مع h أو حرف مضاعف مثل aa) الحرف طويل، وقبل حرفين ساكنين (tt, ss, ck…) قصير.',ex:['Staat','Stadt','Miete','Mitte','Ofen'],pairs:[['Staat','Stadt'],['Miete','Mitte'],['Ofen','offen'],['bieten','bitten'],['Saat','satt']],s:'Im Staat gibt es eine Stadt, und der Ofen ist offen.'},
 {id:'ei_e',t:'E و I',ipa:'eː / iː',tip:'العربية تخلط بينهما أحياناً. e الطويلة: الفم أقلّ انغلاقاً (مثل «إي» مع فتح خفيف). i: الشفاه ممدودة كابتسامة واللسان أعلى.',ex:['Meer','mir','leben','lieben','Weg'],pairs:[['Meer','mir'],['leben','lieben'],['Fehl','viel']],s:'Wir leben und lieben das Meer.'},
 {id:'o_u',t:'O و U',ipa:'oː / uː',tip:'o: الشفاه مدوّرة والفم أكثر انفتاحاً. u: الشفاه مدوّرة ومضمومة أكثر كأنكِ تصفّرين.',ex:['Ton','tun','Mond','Mund','Sohn'],pairs:[['Ton','tun'],['Mond','Mund'],['Sohle','Suhle']],s:'Der Mond scheint, und mein Sohn tut nichts.'},
 {id:'final',t:'تصلّب الحرف الأخير',ipa:'-b→p, -d→t, -g→k',tip:'b و d و g في آخر الكلمة أو المقطع تُنطق p و t و k: Tag = تاك، Hund = هونت، gelb = غيلب.',ex:['Tag','Hund','gelb','Kind','Weg'],pairs:[['Rad','Rat'],['Bund','bunt']],s:'Am Tag geht das Kind mit dem Hund in den Wald.'},
 {id:'cluster',t:'تجمّع الحروف الساكنة',ipa:'ʃtʁ, ʃpʁ, mpf',tip:'لا تضيفي حرف علة قبل الكلمة أو بين الحروف: Straße وليس «إستراسه»، Schmerz وليس «شِمِرتس». ابدئي مباشرة بالصوت الأول.',ex:['Straße','Sprache','Herbst','Strumpf','Schmerz'],pairs:[],s:'Die Straße zum Strand ist sehr schmal.'},
 {id:'z',t:'Z = تس',ipa:'ts',tip:'Z تُنطق دائماً «تس»: Zeit = تسايت، Zug = تسوك. ولا تُنطق «ز».',ex:['Zeit','Zug','zehn','Platz','Zimmer'],pairs:[['Zoo','so'],['zehn','sehen']],s:'Zehn Zimmer sind jetzt zu teuer.'},
 {id:'spst',t:'sp و st في أول الكلمة',ipa:'ʃp / ʃt',tip:'في أول الكلمة أو المقطع: sp = «شب»، st = «شت». Sport = شبورت، Stadt = شتات. في وسط الكلمة تبقى s عادية (Fenster).',ex:['Sport','Stadt','spielen','Stunde','verstehen'],pairs:[],s:'Am Sonntag spielen wir Sport in der Stadt.'},
 {id:'ei_ie',t:'ei و ie',ipa:'aɪ / iː',tip:'ei = «آي» (Wein = فاين)، ie = «إي» طويلة (Wien = فين). القاعدة: يُنطق الحرف الثاني.',ex:['Wein','Wien','mein','Liebe','drei'],pairs:[['Wein','Wien'],['Leid','Lied'],['reisen','Riesen']],s:'Wir fahren nach Wien und trinken dort Wein.'},
 {id:'eu',t:'eu و äu و au',ipa:'ɔʏ / aʊ',tip:'eu و äu = «أوي» (heute = هويته)، au = «آو» (Haus = هاوس).',ex:['heute','neun','Häuser','Haus','Frau'],pairs:[['Haus','Häuser'],['Baum','Bäume']],s:'Heute gehen neun Leute nach Hause.'},
 {id:'ng',t:'ng',ipa:'ŋ',tip:'ng صوت واحد يخرج من الأنف دون نطق g في النهاية: Ring وليس «رينغ». مثل نون خفيفة من مؤخرة الفم.',ex:['lang','Ring','singen','Zeitung','jung'],pairs:[],s:'Die Zeitung liegt schon lange auf dem Tisch.'},
 {id:'h',t:'H المنطوقة والصامتة',ipa:'h / ː',tip:'H في أول المقطع تُنطق «هـ» خفيفة (Haus). بعد حرف علة تكون صامتة وتطيل الحرف فقط (gehen = غيئن، Uhr = أور).',ex:['Haus','heute','gehen','Uhr','Kuh'],pairs:[],s:'Hanna geht heute mit ihrem Hund nach Hause.'},
 {id:'w_v',t:'W و V',ipa:'v / f',tip:'W تُنطق مثل V الإنجليزية (الأسنان العليا على الشفة السفلى مع صوت). V في كلمات ألمانية كثيرة تُنطق F: Vater = فاتا.',ex:['Wasser','wir','Wohnung','Vater','vier'],pairs:[['Wein','fein'],['wir','vier']],s:'Wir wohnen mit vier Freunden in einer warmen Wohnung.'},
 {id:'schwa',t:'e الخفيفة و ‑er في الآخر',ipa:'ə / ɐ',tip:'e غير المنبورة في آخر الكلمة خفيفة جداً (bitte = بِتّه، لا «بِتّي»). ‑er في الآخر ≈ «ا» قصيرة (Lehrer = ليهرا).',ex:['bitte','Tasche','Lehrer','Mutter','gehen'],pairs:[],s:'Bitte gib dem Lehrer die Tasche.'}
];
const SBYID=Object.fromEntries(SOUNDS.map(x=>[x.id,x]));
const stats=()=>store.get('dt_sounds_v1',{});
function bump(id,ok){if(!SBYID[id])return;const s=stats();const x=s[id]||(s[id]={err:0,ok:0});ok?x.ok++:x.err++;x.last=Date.now();store.set('dt_sounds_v1',s)}
function weakSounds(){const s=stats();return SOUNDS.map(x=>{const v=s[x.id]||{err:0,ok:0};return{...x,err:v.err,ok:v.ok,rate:(v.err+0.5)/(v.err+v.ok+1)}}).sort((a,b)=>b.err-a.err||b.rate-a.rate)}

/* =================== audio capture =================== */
const AC=window.AudioContext||window.webkitAudioContext;
const WK=`class C extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c)this.port.postMessage(c.slice(0));return true}}registerProcessor('cap',C);`;
const R={ctx:null,stream:null,node:null,src:null,chunks:[],rate:48000,t0:0,timer:null,on:false};
async function recStart(onLevel){
  R.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:true,autoGainControl:true,channelCount:1}});
  R.ctx=new AC();R.rate=R.ctx.sampleRate;R.chunks=[];
  const url=URL.createObjectURL(new Blob([WK],{type:'application/javascript'}));await R.ctx.audioWorklet.addModule(url);URL.revokeObjectURL(url);
  R.src=R.ctx.createMediaStreamSource(R.stream);R.node=new AudioWorkletNode(R.ctx,'cap');
  R.node.port.onmessage=e=>{R.chunks.push(e.data);if(onLevel){let m=0;for(const v of e.data)m=Math.max(m,Math.abs(v));onLevel(m)}};
  R.src.connect(R.node);R.on=true;R.t0=Date.now();
}
function recStop(){
  R.on=false;try{R.src&&R.src.disconnect();R.node&&R.node.disconnect()}catch{}
  if(R.stream)for(const t of R.stream.getTracks())t.stop();try{R.ctx&&R.ctx.close()}catch{}
  let n=0;for(const c of R.chunks)n+=c.length;const out=new Float32Array(n);let o=0;for(const c of R.chunks){out.set(c,o);o+=c.length}
  R.chunks=[];return{data:out,rate:R.rate};
}
function resample(x,from,to){if(from===to)return x;const r=from/to,n=Math.floor(x.length/r),y=new Float32Array(n);for(let i=0;i<n;i++){const p=i*r,j=Math.floor(p),f=p-j;y[i]=(x[j]||0)*(1-f)+(x[j+1]||0)*f}return y}
function wav16(x,rate){const b=new ArrayBuffer(44+x.length*2),v=new DataView(b);const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+x.length*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,x.length*2,true);
  for(let i=0;i<x.length;i++){const s=Math.max(-1,Math.min(1,x[i]));v.setInt16(44+i*2,s<0?s*0x8000:s*0x7fff,true)}return b}
const b64=buf=>{let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>{const bin=atob(s);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u};
let playCtx=null;
function playPCM(x,rate){try{if(!playCtx)playCtx=new AC();const buf=playCtx.createBuffer(1,x.length,rate);buf.copyToChannel(x,0);const s=playCtx.createBufferSource();s.buffer=buf;s.connect(playCtx.destination);s.start();return s}catch{return null}}

/* =================== acoustic analysis (local, free) =================== */
function analyze(x16){ // x16: Float32 @16k
  const SR=16000,W=512,HOP=160,minT=Math.floor(SR/500),maxT=Math.floor(SR/70);
  const frames=[];let maxE=0;
  for(let s=0;s+W<x16.length;s+=HOP){let e=0;for(let i=0;i<W;i++)e+=x16[s+i]*x16[s+i];e=Math.sqrt(e/W);frames.push({t:s/SR,e,f0:0});if(e>maxE)maxE=e}
  const thr=Math.max(0.01,maxE*0.08);
  const d=new Float32Array(maxT+1),N=W-maxT;
  for(const f of frames){if(f.e<thr)continue;const s0=Math.round(f.t*SR);if(s0+W>x16.length)continue;
    let sum=0;d[0]=1;
    for(let tau=1;tau<=maxT;tau++){let v=0;for(let i=0;i<N;i++){const df=x16[s0+i]-x16[s0+i+tau];v+=df*df}sum+=v;d[tau]=sum>0?v*tau/sum:1}
    for(let tau=minT;tau<=maxT;tau++){if(d[tau]<0.15){while(tau+1<=maxT&&d[tau+1]<d[tau])tau++;f.f0=SR/tau;break}}}
  const sp=frames.filter(f=>f.e>=thr);if(!sp.length)return null;
  const t0=sp[0].t,t1=sp[sp.length-1].t+W/SR;
  // pauses
  let pauses=0,pauseT=0,run=0;for(const f of frames){if(f.t<t0||f.t>t1)continue;if(f.e<thr){run+=HOP/SR}else{if(run>=0.25){pauses++;pauseT+=run}run=0}}
  // pitch in semitones rel. median
  const v=frames.filter(f=>f.f0>0&&f.t>=t0&&f.t<=t1);const fs=v.map(f=>f.f0).sort((a,b)=>a-b);const med=fs.length?fs[Math.floor(fs.length/2)]:0;
  const st=v.map(f=>({t:(f.t-t0)/(t1-t0),s:12*Math.log2(f.f0/med)})).filter(p=>Math.abs(p.s)<14);
  const sm=st.map((p,i)=>{const w=st.slice(Math.max(0,i-2),i+3);return{t:p.t,s:w.reduce((a,b)=>a+b.s,0)/w.length}});
  const ss=sm.map(p=>p.s).sort((a,b)=>a-b);const range=ss.length>5?ss[Math.floor(ss.length*.9)]-ss[Math.floor(ss.length*.1)]:0;
  const tail=sm.filter(p=>p.t>=.75);let slope=0;
  if(tail.length>3){const mt=tail.reduce((a,b)=>a+b.t,0)/tail.length,ms=tail.reduce((a,b)=>a+b.s,0)/tail.length;let num=0,den=0;for(const p of tail){num+=(p.t-mt)*(p.s-ms);den+=(p.t-mt)**2}slope=den?num/den*.25/((t1-t0)*.25||1):0}
  // intensity envelope for display + syllable nuclei estimate
  const env=frames.filter(f=>f.t>=t0&&f.t<=t1).map(f=>({t:(f.t-t0)/(t1-t0),e:f.e/maxE}));
  let peaks=0;for(let i=2;i<env.length-2;i++){const e=env[i].e;if(e>.25&&e>=env[i-1].e&&e>=env[i+1].e&&e>env[i-2].e&&e>env[i+2].e)peaks++}
  return{dur:t1-t0,speech:t1-t0-pauseT,pauses,pauseT,contour:sm,range,slope,env,peaks,voiced:fs.length};
}
const sylCount=t=>(String(t).toLowerCase().match(/(äu|eu|ei|ie|au|aa|ee|oo|[aeiouäöüy])+/g)||[]).length;
const WQ=/^(wer|was|wo|wann|wie|warum|wieso|weshalb|welche[rsnm]?|woher|wohin|wem|wen|wessen|womit|wofür|worüber)\b/i;
function expectedTune(text){const t=String(text).trim();if(/\?\s*$/.test(t))return WQ.test(t)?'fall':'rise';return'fall'}
const tuneOf=slope=>slope>2?'rise':slope<-2?'fall':'flat';
const TUNE_AR={rise:'صاعدة ↗',fall:'هابطة ↘',flat:'مستوية →'};

function drawPlot(canvas,me,ref){
  const dpr=window.devicePixelRatio||1,W=canvas.clientWidth,H=canvas.clientHeight;canvas.width=W*dpr;canvas.height=H*dpr;
  const g=canvas.getContext('2d');g.scale(dpr,dpr);g.clearRect(0,0,W,H);
  const cs=getComputedStyle(document.body),ink=cs.color,mut=getComputedStyle(document.documentElement).getPropertyValue('--line')||'#ccc';
  const y=s=>H/2-s/10*(H/2-10),x=t=>8+t*(W-16);
  g.strokeStyle=mut;g.lineWidth=1;g.beginPath();g.moveTo(8,H/2);g.lineTo(W-8,H/2);g.stroke();
  const env=a=>{g.fillStyle='rgba(127,127,127,.18)';for(const p of a.env)g.fillRect(x(p.t),H-4-p.e*(H*.35),Math.max(1,(W-16)/a.env.length),p.e*(H*.35))};
  env(me);
  const line=(c,col,dash)=>{g.strokeStyle=col;g.lineWidth=3;g.setLineDash(dash||[]);g.beginPath();let prev=null;for(const p of c){if(prev&&p.t-prev.t>.04){g.stroke();g.beginPath();g.moveTo(x(p.t),y(p.s))}else if(!prev)g.moveTo(x(p.t),y(p.s));else g.lineTo(x(p.t),y(p.s));prev=p}g.stroke();g.setLineDash([])};
  if(ref)line(ref.contour,'#e0a800',[6,4]);
  line(me.contour,ink);
}

/* =================== native reference =================== */
const refCache=new Map();
async function nativeRef(text){
  if(refCache.has(text))return refCache.get(text);
  const m=S.ttsModel;if(!m||S.ttsOff)return null;
  try{
    const res=await fetch(D.API+'models/'+encodeURIComponent(m)+':generateContent?key='+encodeURIComponent(S.key),{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({contents:[{role:'user',parts:[{text}]}],generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:'Kore'}}}}})});
    if(!res.ok){if([400,403,404,429].includes(res.status)&&res.status!==429)S.ttsOff=true;return null}
    const j=await res.json();const p=((((j.candidates||[])[0]||{}).content||{}).parts||[]).find(x=>x.inlineData);if(!p)return null;
    const mt=p.inlineData.mimeType||'';let u=unb64(p.inlineData.data),rate=+(mt.match(/rate=(\d+)/)||[])[1]||24000,off=0;
    if(u[0]===82&&u[1]===73&&u[2]===70&&u[3]===70){const dv=new DataView(u.buffer);rate=dv.getUint32(24,true);off=44}
    const n=Math.floor((u.length-off)/2),dv=new DataView(u.buffer,u.byteOffset+off),f=new Float32Array(n);for(let i=0;i<n;i++)f[i]=dv.getInt16(i*2,true)/32768;
    const r={data:f,rate,an:analyze(resample(f,rate,16000))};refCache.set(text,r);return r;
  }catch{return null}
}

/* =================== Gemini audio analysis =================== */
async function geminiAnalyze(text,wavB64,an,lvl){
  const ids=SOUNDS.map(x=>`${x.id} (${x.t}, ${x.ipa})`).join('; ');
  return D.ask(`Du bist eine erfahrene Phonetiktrainerin für Deutsch als Fremdsprache und spezialisiert auf Lernende mit Arabisch als Muttersprache. Höre die Aufnahme genau an. Zieltext, den die Lernerin vorlesen sollte: "${text}". Niveau: ${lvl}.
Analysiere auf Ebene von Lauten, Silben und Wörtern: falsche Laute (z. B. p→b, ü→u/i, ö→o/e, ich-Laut→sch/ch, e↔i, o↔u, Vokallänge, Auslautverhärtung, eingeschobene Vokale bei Konsonantenclustern, r, h, z, sp/st), Wortakzent, Rhythmus und Satzmelodie. Beurteile nur, was hörbar ist; sei streng, aber fair. Wenn die Aufnahme unklar, leer oder zu leise ist, setze "audio_ok": false.
Akustische Messwerte (lokal berechnet, als Hinweis): Dauer ${an?an.dur.toFixed(1):'?'} s, Pausen ${an?an.pauses:'?'}, Tonhöhenumfang ${an?an.range.toFixed(1):'?'} Halbtöne, Satzende ${an?tuneOf(an.slope):'?'}.
Verwende für "sound_id" nur diese IDs: ${ids}; sonst "other".
Gib NUR JSON: {"audio_ok":true,"heard":"was du tatsächlich gehört hast","overall":0-100,"scores":{"sounds":0-100,"stress_rhythm":0-100,"intonation":0-100,"fluency":0-100},"words":[{"word":"","ipa":"Ziel-IPA","syllables":["Sil","be"],"stress":0,"status":"ok|minor|error","issues":[{"sound_id":"","expected":"IPA","heard":"IPA","tip_ar":"kurzer Tipp auf Arabisch zur Artikulation"}]}],"rhythm_ar":"ein Satz","intonation_ar":"ein Satz","top_tips_ar":["bis zu 3 Tipps"]}
"stress" = Index der betonten Silbe. Für jedes Wort des Zieltexts genau ein Eintrag in Reihenfolge.`,{parts:[{inlineData:{mimeType:'audio/wav',data:wavB64}}],temp:.2});
}

/* =================== UI =================== */
let tab='analyze',target='',last=null;
D.pronLabShow=(sub,text)=>{if(sub)tab=sub;if(text)target=text;for(const b of document.querySelectorAll('[data-pl]'))b.setAttribute('aria-pressed',b.dataset.pl===tab);({analyze:analyzeView,sounds:soundsView,ear:earView})[tab]()};
for(const b of document.querySelectorAll('[data-pl]'))b.addEventListener('click',()=>D.pronLabShow(b.dataset.pl));
D.pronLab=text=>{D.show('pron');D.pronLabShow('analyze',text)};
const area=()=>$('#pl-area');

function suggestions(){
  const out=[];const ws=weakSounds().slice(0,3);for(const s of ws)out.push(s.s);
  const m=[...S.mistakes.values()].sort((a,b)=>b.last-a.last).slice(0,2);for(const x of m)if(x.right.split(' ').length>2)out.push(x.right);
  return[...new Set(out)].slice(0,5);
}
function analyzeView(){
  const a=area();a.replaceChildren();
  const ta=h('textarea',{class:'de',dir:'ltr',lang:'de',rows:'2',spellcheck:'false','aria-label':'الجملة المستهدفة',placeholder:'Schreib einen Satz, den du üben möchtest …'});ta.value=target||suggestions()[0]||'Ich möchte einen Termin beim Arzt machen.';
  ta.addEventListener('input',()=>target=ta.value.trim());target=ta.value;
  const chips=h('div',{class:'words'},suggestions().map(s=>h('button',{class:'mini de',type:'button',text:s,onclick:()=>{ta.value=s;target=s}})));
  const meter=h('div',{class:'bar meter'},h('i',{style:'width:0'}));const time=h('span',{class:'calltime de',text:'0.0 s',style:'font-size:20px'});
  const rec=h('button',{class:'callbtn rec',type:'button','aria-label':'ابدئي التسجيل'},h('span',{class:'dot'}));
  const status=h('p',{class:'callstate',text:'اضغطي الزرّ الأحمر واقرئي الجملة بصوت واضح'});
  const res=h('div',{class:'s-area'});
  a.append(h('div',{class:'task-card'},h('h3',{text:'الجملة التي ستقرئينها'}),ta,h('p',{class:'why',text:'اقتراحات حسب أصواتكِ الأضعف وأخطائكِ الأخيرة:',style:'margin:8px 0 4px'}),chips,
      h('div',{class:'acts'},h('button',{class:'mini',type:'button',text:'استمعي (صوت المتصفح)',onclick:()=>D.speak(ta.value.trim(),{rate:.85})}),
        h('button',{class:'mini',type:'button',text:'صوت مرجعي أصلي (Gemini)',onclick:async e=>{const b=e.currentTarget;b.disabled=true;const r=await nativeRef(ta.value.trim());b.disabled=false;if(r)playPCM(r.data,r.rate);else{toast('الصوت المرجعي من Gemini غير متاح بمفتاحكِ الآن، استخدمي صوت المتصفح');D.speak(ta.value.trim(),{rate:.85})}}}))),
    h('div',{class:'call'},rec,h('div',{style:'flex:1'},status,time,meter)),res);
  rec.addEventListener('click',async()=>{
    if(R.on){finish();return}
    if(!S.key){toast(D.failMsg({code:'no_key'}));return}
    target=ta.value.trim();if(!target){toast('اكتبي جملة أولاً');return}
    D.stopSpeak();res.replaceChildren();
    try{await recStart(l=>meter.firstChild.style.width=Math.min(100,l*140)+'%')}catch{status.textContent='الميكروفون غير مسموح. اسمحي به من إعدادات المتصفح.';return}
    rec.classList.add('on');rec.setAttribute('aria-label','إيقاف التسجيل');status.textContent='أسجّل… اقرئي الآن، ثم اضغطي الزرّ مرة أخرى';
    R.timer=setInterval(()=>{const s=(Date.now()-R.t0)/1000;time.textContent=s.toFixed(1)+' s';if(s>20)finish()},100);
  });
  async function finish(){
    clearInterval(R.timer);rec.classList.remove('on');rec.setAttribute('aria-label','ابدئي التسجيل');meter.firstChild.style.width='0';
    const{data,rate}=recStop();
    if(data.length<rate*.6){status.textContent='التسجيل قصير جداً، حاولي مرة أخرى.';return}
    status.textContent='أحلّل نطقكِ…';
    const x16=resample(data,rate,16000);const an=analyze(x16);
    if(!an){status.textContent='لم أسمع صوتاً واضحاً. اقتربي من الميكروفون وحاولي مرة أخرى.';return}
    const refP=nativeRef(target);
    let g;try{g=await geminiAnalyze(target,b64(wav16(x16,16000)),an,D.P().level||'A2')}catch(e){status.textContent=D.failMsg(e);return}
    const ref=await refP;
    last={text:target,data,rate,an,g,ref};status.textContent='النتيجة جاهزة';
    render(res,last);
  }
}
function render(res,L){
  const{an,g,ref,text}=L;res.replaceChildren();
  if(g.audio_ok===false){res.append(h('div',{class:'empty',text:'التسجيل غير واضح بما يكفي للتحليل. سجّلي في مكان هادئ وقرّبي الهاتف قليلاً.'}));return}
  const sc=g.scores||{};
  // words with issues
  const words=h('div',{class:'target de pl-words'});
  (g.words||[]).forEach((w,i)=>{const sp=h('button',{type:'button',class:'w pw '+(w.status==='error'?'no':w.status==='minor'?'mid':'ok'),text:w.word,onclick:()=>wordDetail(w)});words.append(i?' ':'',sp)});
  const detail=h('div',{id:'pl-detail'});
  function wordDetail(w){
    detail.replaceChildren(h('div',{class:'q'},h('div',{class:'acts',style:'margin:0;align-items:baseline'},de('b',w.word),h('span',{class:'de why',text:'/'+(w.ipa||'')+'/'}),D.sayBtn(w.word)),
      h('div',{class:'syl de'},(w.syllables||[w.word]).map((s,k)=>h('span',{class:k===+w.stress?'st':'',text:s}))),
      (w.issues||[]).length?h('div',{},(w.issues).map(x=>h('div',{class:'issue'},h('div',{class:'de'},h('span',{text:'المتوقّع '}),h('b',{text:'/'+x.expected+'/'}),h('span',{text:'  سمعتُ '}),h('b',{class:'bad',text:'/'+x.heard+'/'})),h('p',{class:'why',style:'margin:2px 0',text:x.tip_ar||''}),
        SBYID[x.sound_id]?h('button',{class:'mini',type:'button',text:'تدرّبي على صوت «'+SBYID[x.sound_id].t+'»',onclick:()=>{D.pronLabShow('sounds');setTimeout(()=>openSound(x.sound_id),0)}}):null))):h('p',{class:'why',text:'نطق جيد لهذه الكلمة ✓'})));
  }
  // stats
  const exp=expectedTune(text),got=tuneOf(an.slope);const sylls=sylCount(text);const rateMe=an.speech>0?sylls/an.speech:0;const rateRef=ref&&ref.an&&ref.an.speech?sylls/ref.an.speech:null;
  const cv=h('canvas',{class:'plot','aria-label':'منحنى التنغيم'});
  const rows=[['الأصوات',sc.sounds],['النبر والإيقاع',sc.stress_rhythm],['التنغيم',sc.intonation],['الطلاقة',sc.fluency]];
  res.append(h('div',{class:'result'},h('div',{class:'big de',text:(g.overall??'—')+'%'}),h('p',{class:'why',text:'تقييم تقريبي من نموذج ذكاء اصطناعي، يُفيد في اكتشاف الأنماط أكثر من الحكم الدقيق على كل صوت.'}),
      h('div',{class:'crit'},rows.map(([k,v])=>h('div',{class:'crow'},h('b',{text:k}),h('div',{class:'bar'},h('i',{style:`width:${v||0}%`})),h('span',{text:(v??'—')+'%'}))))),
    h('h3',{text:'كلمة بكلمة (اضغطي على أي كلمة)',style:'margin:0'}),words,h('p',{class:'hint',text:'أخضر: جيد · برتقالي: ملاحظة بسيطة · أحمر: خطأ في صوت أو نبر'}),detail,
    g.heard?h('p',{class:'why'},'ما سمعه المحلّل: ',de('span',g.heard)):null,
    h('h3',{text:'الإيقاع والتنغيم',style:'margin:0'}),
    h('div',{class:'plotwrap'},cv,h('div',{class:'legend'},h('span',{class:'lg lgme',text:'نطقكِ'}),ref?h('span',{class:'lg ref',text:'النطق الأصلي'}):h('span',{class:'why',text:'(الصوت المرجعي غير متاح: المقارنة بالقيم المعتادة)'}))),
    h('div',{class:'kpis pl-kpis'},
      h('div',{class:'kpi'},h('b',{class:'de',text:rateMe>0.8&&rateMe<9?rateMe.toFixed(1):'—'}),h('span',{text:'مقطع/ثانية'+(rateRef&&rateRef<9?` (الأصلي ${rateRef.toFixed(1)})`:' (المعتاد 4–6)')+(rateMe>=9||rateMe<=0.8?' · القياس غير موثوق في هذا التسجيل':'')})),
      h('div',{class:'kpi'},h('b',{text:an.pauses}),h('span',{text:'وقفات داخل الجملة'})),
      h('div',{class:'kpi'},h('b',{class:'de',text:an.voiced>15?an.range.toFixed(1):'—'}),h('span',{text:'مدى النغمة (نصف نغمة)'+(an.voiced>15&&an.range<3?' · مسطّحة':'')})),
      h('div',{class:'kpi'},h('b',{text:TUNE_AR[got]}),h('span',{text:'نهاية جملتكِ · المتوقّع '+TUNE_AR[exp]}),h('small',{class:got===exp?'up':'down',text:got===exp?'مطابق ✓':'غير مطابق'}))),
    g.rhythm_ar?h('p',{text:'الإيقاع: '+g.rhythm_ar}):null,g.intonation_ar?h('p',{text:'التنغيم: '+g.intonation_ar}):null,
    (g.top_tips_ar||[]).length?h('div',{class:'tip'},h('b',{text:'أهم ما تحسّنينه:'}),h('ul',{style:'margin:4px 0 0'},g.top_tips_ar.map(t=>h('li',{text:t})))):null,
    h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:'▶ تسجيلي',onclick:()=>playPCM(L.data,L.rate)}),
      h('button',{class:'btn ghost',type:'button',text:'▶ الأصلي',onclick:()=>ref?playPCM(ref.data,ref.rate):D.speak(text,{rate:.9})}),
      h('button',{class:'btn ghost',type:'button',text:'▶ بالتناوب',onclick:async()=>{if(ref){const s=playPCM(ref.data,ref.rate);await new Promise(r=>setTimeout(r,ref.data.length/ref.rate*1000+400))}else await D.speak(text,{rate:.9});playPCM(L.data,L.rate)}}),
      h('button',{class:'btn',type:'button',text:'سجّلي مرة أخرى',onclick:()=>{area().querySelector('.callbtn.rec').click()}})));
  requestAnimationFrame(()=>drawPlot(cv,an,ref&&ref.an));
  // track
  const issues=(g.words||[]).flatMap(w=>w.issues||[]);const seen=new Set();
  for(const x of issues){bump(x.sound_id,false);seen.add(x.sound_id)}
  for(const w of g.words||[])if(w.status==='ok')for(const s of SOUNDS)if(s.ex.some(e=>norm(e)===norm(w.word))&&!seen.has(s.id))bump(s.id,true);
  if(typeof g.overall==='number'){D.addScore('pron',g.overall,{text});D.act('pron');D.gainXP(Math.round(g.overall/10))}
  const firstBad=(g.words||[]).find(w=>w.status==='error');if(firstBad)wordDetail(firstBad);
}

/* sounds: weak-sound library + drills */
function soundsView(){
  const a=area();a.replaceChildren(h('p',{class:'why',text:'الأصوات مرتّبة حسب أخطائكِ: الأعلى هي الأضعف عندكِ. كل تحليل نطق يحدّث هذا الترتيب.'}));
  const list=h('div',{class:'weak'});
  for(const s of weakSounds()){const tot=s.err+s.ok;
    list.append(h('button',{type:'button',class:'wk sndrow',onclick:()=>openSound(s.id)},h('div',{class:'acts',style:'margin:0;justify-content:space-between;width:100%'},h('b',{text:s.t}),h('span',{class:'de why',style:'margin:0',text:'/'+s.ipa+'/'})),
      h('div',{class:'bar',style:'height:8px;margin-top:6px'},h('i',{style:`width:${tot?Math.round(s.ok/tot*100):0}%`})),h('span',{class:'why',style:'margin:0;font-size:13px',text:tot?`صحيح ${s.ok} · أخطاء ${s.err}`:'لم يُقيَّم بعد'})))}
  a.append(list);
}
function openSound(id){
  const s=SBYID[id];const a=area();a.replaceChildren();
  a.append(h('button',{class:'mini',type:'button',text:'← كل الأصوات',onclick:soundsView}),
    h('div',{class:'task-card'},h('h3',{text:s.t+'  '},h('span',{class:'de why',text:'/'+s.ipa+'/'})),h('p',{text:s.tip}),
      h('div',{class:'words'},s.ex.map(w=>h('button',{class:'mini de',type:'button',text:'🔊 '+w,onclick:()=>D.speak(w,{rate:.75})})))),
    s.pairs.length?h('div',{class:'q'},h('b',{text:'أزواج متقاربة (كلمتان تختلفان بهذا الصوت فقط)'}),h('div',{class:'examples',style:'margin-top:6px'},s.pairs.map(([x,y])=>h('div',{class:'exm'},h('div',{class:'de'},h('b',{text:x}),'  ↔  ',h('b',{text:y})),h('div',{class:'acts',style:'margin:0'},D.sayBtn(x,x),D.sayBtn(y,y)))))):null,
    h('div',{class:'acts'},
      s.pairs.length?h('button',{class:'btn',type:'button',text:'لعبة التمييز السمعي',onclick:()=>earGame([s])}):null,
      s.pairs.length&&D.SR?h('button',{class:'btn ghost',type:'button',text:'اختبار النطق بالأزواج',onclick:()=>pairSpeak(s)}):null,
      h('button',{class:'btn ghost',type:'button',text:'حلّلي جملة تدريبية',onclick:()=>D.pronLabShow('analyze',s.s)}),
      h('button',{class:'btn ghost',type:'button',text:'جمل جديدة لهذا الصوت',onclick:e=>moreSentences(s,e.currentTarget)})));
}
/* «جمل جديدة لهذا الصوت»: from the shared list (js/pron-bank.js), 4 sentences + 1 tongue twister per tap, the ones not shown yet first */
const pronSeen=()=>store.get('dt_pron_sent_v1',{});
function moreSentences(s,btn){
  const b=D.PRON_SENT&&D.PRON_SENT[s.id];if(!b){toast('لا جمل إضافية لهذا الصوت بعد');return}
  const seen=pronSeen(),mine=seen[s.id]||[];const pick=(list,n)=>{const fresh=list.filter(t=>!mine.includes(t));const out=D.shuffle(fresh).slice(0,n);
    if(out.length<n)out.push(...D.shuffle(list.filter(t=>!out.includes(t))).slice(0,n-out.length));return out};
  const ss=pick(b.s,4),tw=pick(b.tw,1);seen[s.id]=[...mine.filter(t=>![...ss,...tw].includes(t)),...ss,...tw].slice(-(b.s.length+b.tw.length-3));store.set('dt_pron_sent_v1',seen);
  const old=btn.parentNode.nextElementSibling;if(old&&old.classList.contains('pron-more'))old.remove();
  btn.parentNode.after(h('div',{class:'examples pron-more'},[...ss,...tw].map((t,k)=>h('div',{class:'exm'},k===ss.length?h('div',{class:'why',style:'margin:0',text:'جملة صعبة النطق:'}):null,de('div',t),h('div',{class:'acts',style:'margin:0'},D.sayBtn(t),h('button',{class:'mini',type:'button',text:'حلّلي',onclick:()=>D.pronLabShow('analyze',t)}))))));
}
/* production with minimal pairs via speech recognition */
function pairSpeak(s){
  const a=area();const items=D.shuffle(s.pairs.flat()).slice(0,6);let i=0,ok=0;
  const box=h('div',{class:'quiz'});a.replaceChildren(h('button',{class:'mini',type:'button',text:'← رجوع',onclick:()=>openSound(s.id)}),box);
  let heard='';const L=D.makeListener({onText:t=>{heard=t;out.textContent='سمعتُ: '+t},onInterim:t=>{if(t)out.textContent='… '+t},onState:on=>{btn.textContent=on?'انتهيت':'قوليها الآن'}});L.current=()=>'';
  const word=h('div',{class:'back de'}),out=h('p',{class:'heard de'}),btn=h('button',{class:'btn',type:'button',text:'قوليها الآن'});
  btn.addEventListener('click',async()=>{if(L.active){await L.stop();const target=items[i];const good=norm(heard).split(' ').includes(norm(target));if(good)ok++;bump(s.id,good);
    out.textContent=(good?'✓ ':'✗ ')+(heard?'سمعتُ «'+heard+'»':'لم أسمع شيئاً')+(good?'':' — المطلوب «'+target+'»');i++;setTimeout(next,1300);return}heard='';out.textContent='';L.start('')});
  function next(){if(i>=items.length){box.replaceChildren(h('div',{class:'score de',text:`${ok}/${items.length}`}),h('p',{class:'why',text:'التعرّف على الكلام يخلط أحياناً، لكن الخلط المتكرّر مع الكلمة الأخرى من الزوج علامة على صوت يحتاج تدريباً.'}),h('button',{class:'btn',type:'button',text:'مرة أخرى',onclick:()=>pairSpeak(s)}));D.act('pron');return}
    word.textContent=items[i];box.replaceChildren(h('p',{class:'why',text:`كلمة ${i+1} من ${items.length}: اقرئيها بوضوح`}),word,h('div',{class:'acts',style:'justify-content:center'},btn,D.sayBtn(items[i])),out)}
  next();
}
/* perception game */
function earView(){
  const a=area();a.replaceChildren(h('div',{class:'task-card'},h('h3',{text:'لعبة التمييز السمعي'}),h('p',{text:'تسمعين كلمة واحدة من زوج متقارب، واختاري ما سمعتِه. تدريب الأذن يسبق تحسين النطق: ما لا نسمعه لا نستطيع نطقه.',style:'margin:0'}),
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'ابدئي بأصواتي الأضعف',onclick:()=>earGame(weakSounds().filter(s=>s.pairs.length).slice(0,4))}),h('button',{class:'btn ghost',type:'button',text:'كل الأصوات',onclick:()=>earGame(SOUNDS.filter(s=>s.pairs.length))}))));
}
function earGame(sounds){
  const rounds=[...Array(10)].map(()=>{const s=D.pick(sounds);const p=D.pick(s.pairs);return{s,p,ans:Math.random()<.5?0:1}});let i=0,ok=0;
  const a=area();const box=h('div',{class:'quiz'});a.replaceChildren(box);
  function round(){
    if(i>=rounds.length){box.replaceChildren(h('div',{class:'score de',text:`${ok}/${rounds.length}`}),h('p',{class:'task',text:ok>=9?'أذن ممتازة! 🎧':ok>=7?'جيد جداً':'استمعي للأزواج في «أصواتي» ثم العبي مرة أخرى.'}),h('button',{class:'btn',type:'button',text:'جولة جديدة',onclick:()=>earGame(sounds)}));D.addScore('ear',ok*10);D.act('pron');D.gainXP(ok);return}
    const r=rounds[i];const word=r.p[r.ans];
    const opts=h('div',{class:'grade'},r.p.map((w,k)=>h('button',{class:'btn ghost de',type:'button',text:w,onclick:()=>{const good=k===r.ans;if(good)ok++;bump(r.s.id,good);opts.children[r.ans].classList.add('ok');if(!good)opts.children[k].classList.add('no');for(const b of opts.children)b.disabled=true;setTimeout(()=>{i++;round()},900)}})));
    box.replaceChildren(h('div',{class:'steps'},rounds.map((_,k)=>h('i',{class:k<i?'ok':k===i?'cur':''}))),h('p',{class:'why',text:'الصوت: '+r.s.t}),h('div',{class:'acts',style:'justify-content:center'},h('button',{class:'btn',type:'button',text:'🔊 استمعي',onclick:()=>D.speak(word,{rate:.8})})),opts);
    setTimeout(()=>D.speak(word,{rate:.8}),250);
  }
  round();
}
D.rec={start:recStart,stop:recStop,resample,wav16,b64,analyze,play:playPCM,state:R};D.nativeRef=nativeRef;D.SOUNDS=SOUNDS;D.pronAnalyze=analyze;D.pronResample=resample;D.pronWav=wav16;
})();
