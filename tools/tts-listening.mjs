#!/usr/bin/env node
/* Generates studio-quality audio for every course listening exercise (D.COURSE.<LEVEL>[i].listen) with the
   Gemini TTS API (the same API key as Google AI Studio), plus a transcript list for review.

   The course files are the only source: the transcript list and the audio are rebuilt from them, so they
   never drift apart. Each clip is regenerated only when its text, voices, style or model change.

   Usage:
     node tools/tts-listening.mjs --transcripts            write audio/transcripts.md only (no API calls)
     node tools/tts-listening.mjs --list-models            list the TTS models your key can use
     GEMINI_API_KEY=… node tools/tts-listening.mjs         generate every missing or changed clip
   Options:
     --level a1,b2     only these levels          --id a1-3        only this listening part
     --force           regenerate even if unchanged
     --model NAME      TTS model (default: gemini-2.5-pro-preview-tts)
     --delay SEC       wait between requests (default 6; raise it on the free tier)
     --dry-run         print the requests instead of sending them

   Output: audio/<level>/<id>-listen.mp3 (needs ffmpeg on PATH; otherwise .wav), audio/manifest.json,
   audio/transcripts.md. The app (js/core.js courseAudio) plays a clip from the manifest when its text
   fingerprint matches the lesson, and otherwise falls back to the device voice. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const OUT=path.join(root,'audio');
const API='https://generativelanguage.googleapis.com/v1beta/';
const LEVELS=['a1','a2','b1','b2','c1','c2'];

/* ---------- arguments ---------- */
const argv=process.argv.slice(2);
const flag=n=>argv.includes('--'+n);
const opt=(n,d)=>{const i=argv.indexOf('--'+n);return i>=0&&argv[i+1]?argv[i+1]:d};
const MODEL=opt('model','gemini-2.5-pro-preview-tts');
const DELAY=+opt('delay',6)*1000;
const onlyLv=opt('level','')?opt('level').toLowerCase().split(','):LEVELS;
const onlyId=opt('id','');
const KEY=process.env.GEMINI_API_KEY||'';

/* ---------- voices: fixed characters always sound the same, across all levels ---------- */
const FIXED={'Lina':'Kore','Tom':'Puck','Frau Becker':'Aoede','Samira':'Leda','Herr Wagner':'Charon'};
const POOL={f:['Zephyr','Autonoe','Despina','Erinome','Laomedeia','Achernar','Gacrux','Pulcherrima','Vindemiatrix','Sulafat','Callirrhoe'],
            m:['Orus','Fenrir','Iapetus','Algieba','Alnilam','Schedar','Achird','Sadaltager','Rasalgethi','Enceladus','Umbriel']};
const hash=s=>crypto.createHash('sha1').update(s).digest('hex');
/* fingerprint of the transcript; js/core.js computes the same and plays a clip only when it matches the current text */
const textKey=lines=>{let x=0x811c9dc5;const s=(lines||[]).map(l=>`${l.speaker}: ${l.de}`).join('\n');for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)>>>0}return x.toString(16)};
function castVoices(lines){
  const out={},used=new Set();
  for(const l of lines){
    if(out[l.speaker])continue;
    let v=FIXED[l.speaker];
    if(!v||used.has(v)){const pool=POOL[l.gender==='m'?'m':'f'];let k=parseInt(hash(l.speaker).slice(0,8),16)%pool.length;
      while(used.has(pool[k]))k=(k+1)%pool.length;v=pool[k]}
    out[l.speaker]=v;used.add(v);
  }
  return out;
}

/* ---------- delivery: slower and clearer at low levels, natural speed from B2 ---------- */
const PACE={A1:'very slowly and very clearly, with short pauses between sentences, for absolute beginners',
            A2:'slowly and clearly, for elementary learners',
            B1:'clearly, a little slower than normal conversation',
            B2:'at a natural pace',C1:'at a natural native pace',C2:'at a natural native pace, with natural intonation and nuance'};
function style(level,x){
  const base=`Standard German (Hochdeutsch) without regional accent, ${PACE[level]}. This is a listening exercise for learners of German (CEFR ${level}).`;
  /* competency clips (cp-*): real speed and casual speech at every level, fillers and contractions spoken as written */
  if(x.comp)return `Standard German as native speakers really talk in everyday life: natural native speed, casual and relaxed, fillers, contractions and self-corrections spoken exactly as written. Do not slow down for learners.${new Set(x.lines.map(l=>l.speaker)).size>1?' Each speaker with a clearly different voice.':''}`;
  if(x.kind==='dialog')return `${base} Make it sound like a real everyday conversation: natural intonation, each speaker with a clearly different voice.`;
  if(x.kind==='story')return `${base} It is a short story told by a narrator: warm, lively storytelling.`;
  const who=x.lines[0].speaker;
  return `${base} It is a recorded message or announcement by "${who}" (for example a voicemail, a loudspeaker announcement or a radio item): speak it as a real one would sound, with numbers, times and names pronounced very clearly.`;
}

/* ---------- read the course ---------- */
function loadCourse(lv){
  const f=path.join(root,'pack',`course-${lv}.js`);if(!fs.existsSync(f))return[];
  const w={DT:{}};vm.runInNewContext(fs.readFileSync(f,'utf8'),{window:w});
  return[...((w.DT.COURSE_START||{})[lv.toUpperCase()]||[]),...(w.DT.COURSE[lv.toUpperCase()]||[]),...((w.DT.COURSE_EXTRA||{})[lv.toUpperCase()]||[])].filter(L=>L.listen&&(L.listen.lines||[]).length);
}
const items=[];
for(const lv of LEVELS)for(const L of loadCourse(lv)){
  const x=L.listen,lines=x.lines.map(l=>({speaker:String(l.speaker).trim(),gender:l.gender,de:String(l.de).trim()}));
  const voices=castVoices(lines),level=lv.toUpperCase();
  const it={id:L.id,text:textKey(x.lines),level,unit:L.title_de,grammar:L.grammar,kind:x.kind,title_ar:x.title_ar,lines,voices,style:style(level,{...x,lines})};
  it.key=hash(JSON.stringify([MODEL,it.style,it.voices,it.lines]));
  items.push(it);
}
/* the practice bank (pack/bank-<lv>.js): skills listening (sb-*) and competency clips (cp-*), same file naming */
function loadBank(lv){
  const f=path.join(root,'pack',`bank-${lv}.js`);if(!fs.existsSync(f))return[];
  const w={DT:{}};vm.runInNewContext(fs.readFileSync(f,'utf8'),{window:w});const B=(w.DT.BANK||{})[lv.toUpperCase()]||{};
  return[...(B.listen||[]).map(x=>({x,unit:'Übung (Fertigkeiten)'})),...(B.comp||[]).map(x=>({x:{...x,comp:true,kind:new Set(x.lines.map(l=>l.speaker)).size>1?'dialog':'announce',title_ar:'اختبار الكفاءة: استماع'},unit:'Kompetenztest'}))]
    .filter(({x})=>(x.lines||[]).length);
}
for(const lv of LEVELS)for(const {x,unit} of loadBank(lv)){
  const lines=x.lines.map(l=>({speaker:String(l.speaker).trim(),gender:l.gender,de:String(l.de).trim()}));
  const voices=castVoices(lines),level=lv.toUpperCase();
  const it={id:x.id,text:textKey(x.lines),level,unit,grammar:'—',kind:x.kind,title_ar:x.title_ar||'',lines,voices,style:style(level,{...x,lines})};
  it.key=hash(JSON.stringify([MODEL,it.style,it.voices,it.lines]));
  items.push(it);
}
const selected=items.filter(it=>onlyLv.includes(it.level.toLowerCase())&&(!onlyId||it.id===onlyId));

/* ---------- transcript list (for review, and for pasting into AI Studio by hand) ---------- */
function writeTranscripts(){
  const md=['# Listening transcripts','',
    'Generated from `pack/course-*.js` and `pack/bank-*.js` by `tools/tts-listening.mjs --transcripts`. Do not edit here: change the course file and regenerate.','',
    `Model: \`${MODEL}\`. To make one clip by hand in Google AI Studio → Generate speech: choose multi-speaker for a dialog (single-speaker for an announcement), set the speaker names and voices as listed, paste the style line into the style instructions and the lines below it as the text.`,''];
  for(const lv of LEVELS){
    const xs=items.filter(it=>it.level===lv.toUpperCase());if(!xs.length)continue;
    md.push(`## ${lv.toUpperCase()}`,'');
    for(const it of xs){
      md.push(`### ${it.id} — ${it.title_ar} (${it.kind})`,'',
        `Unit: ${it.unit} · Grammar: ${it.grammar} · File: \`audio/${lv}/${it.id}-listen.mp3\``,'',
        `Voices: ${Object.entries(it.voices).map(([s,v])=>`${s} → ${v}`).join(', ')}`,'',
        `Style: ${it.style}`,'','```',...it.lines.map(l=>`${l.speaker}: ${l.de}`),'```','');
    }
  }
  fs.mkdirSync(OUT,{recursive:true});fs.writeFileSync(path.join(OUT,'transcripts.md'),md.join('\n'));
  console.log(`audio/transcripts.md: ${items.length} listening parts, ${items.reduce((n,it)=>n+it.lines.map(l=>l.de).join(' ').split(/\s+/).length,0)} words`);
}

/* ---------- Gemini TTS ---------- */
/* speaker labels must be plain tokens that match the voice config; the spoken text keeps the real names */
const label=s=>s.normalize('NFKD').replace(/[^A-Za-z0-9]/g,'')||'Speaker';
function request(it){
  const speakers=Object.keys(it.voices);
  if(speakers.length===1){
    return{contents:[{parts:[{text:`${it.style}\nRead the following text aloud exactly as written, without adding anything:\n\n${it.lines.map(l=>l.de).join('\n')}`}]}],
      generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:it.voices[speakers[0]]}}}}};
  }
  if(speakers.length>2)throw new Error(`${it.id}: ${speakers.length} speakers; Gemini multi-speaker TTS supports 2`);
  return{contents:[{parts:[{text:`${it.style}\nPerform the following conversation between ${speakers.map(label).join(' and ')} exactly as written, without reading the speaker names:\n\n${it.lines.map(l=>`${label(l.speaker)}: ${l.de}`).join('\n')}`}]}],
    generationConfig:{responseModalities:['AUDIO'],speechConfig:{multiSpeakerVoiceConfig:{speakerVoiceConfigs:speakers.map(s=>({speaker:label(s),voiceConfig:{prebuiltVoiceConfig:{voiceName:it.voices[s]}}}))}}}};
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function tts(body){
  for(let attempt=1;;attempt++){
    const res=await fetch(`${API}models/${encodeURIComponent(MODEL)}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':KEY},body:JSON.stringify(body)});
    if(res.ok){
      const j=await res.json();const p=(((j.candidates||[])[0]||{}).content||{}).parts||[];const a=p.find(x=>x.inlineData);
      if(!a)throw new Error('no audio in the response: '+JSON.stringify(j).slice(0,300));
      const rate=+((a.inlineData.mimeType||'').match(/rate=(\d+)/)||[])[1]||24000;
      return{pcm:Buffer.from(a.inlineData.data,'base64'),rate};
    }
    const msg=(await res.text()).slice(0,400);
    if((res.status===429||res.status>=500)&&attempt<6){const wait=Math.min(120,15*2**(attempt-1));console.log(`  ${res.status}, retrying in ${wait}s`);await sleep(wait*1000);continue}
    throw new Error(`HTTP ${res.status}: ${msg}`);
  }
}
function wav(pcm,rate){const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);
  h.writeUInt32LE(rate,24);h.writeUInt32LE(rate*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);return Buffer.concat([h,pcm])}
const hasFfmpeg=spawnSync('ffmpeg',['-version']).status===0;
/* loudness-normalised mono MP3 at 64 kb/s: about 0.5 MB per minute, plays on every browser */
function save(base,pcm,rate){
  if(hasFfmpeg){
    const r=spawnSync('ffmpeg',['-y','-loglevel','error','-f','s16le','-ar',String(rate),'-ac','1','-i','pipe:0','-af','loudnorm=I=-16:TP=-1.5:LRA=11','-ar','24000','-c:a','libmp3lame','-b:a','64k',base+'.mp3'],{input:pcm});
    if(r.status===0){fs.rmSync(base+'.wav',{force:true});return base+'.mp3'}
    console.warn('  ffmpeg failed, keeping WAV: '+String(r.stderr).slice(0,200));
  }
  fs.writeFileSync(base+'.wav',wav(pcm,rate));return base+'.wav';
}

/* ---------- main ---------- */
async function listModels(){
  const res=await fetch(`${API}models?pageSize=200`,{headers:{'x-goog-api-key':KEY}});if(!res.ok)throw new Error(`HTTP ${res.status}`);
  const ms=((await res.json()).models||[]).filter(m=>/tts/i.test(m.name));
  console.log(ms.length?ms.map(m=>`${m.name.replace(/^models\//,'')}  ${m.displayName||''}`).join('\n'):'No TTS model is available for this key.');
}
async function generate(){
  if(!KEY&&!flag('dry-run')){console.error('Set GEMINI_API_KEY (an API key from Google AI Studio).');process.exit(1)}
  if(!hasFfmpeg)console.warn('ffmpeg not found: clips are saved as WAV (about 10× larger). Install it with: sudo apt install ffmpeg');
  const mf=path.join(OUT,'manifest.json');const manifest=fs.existsSync(mf)?JSON.parse(fs.readFileSync(mf,'utf8')):{};
  let made=0,skipped=0,failed=0;
  for(const it of selected){
    const dir=path.join(OUT,it.level.toLowerCase()),base=path.join(dir,`${it.id}-listen`),old=manifest[it.id];
    if(!flag('force')&&old&&old.key===it.key&&fs.existsSync(path.join(root,old.file))){if(old.text!==it.text){old.text=it.text;fs.writeFileSync(mf,JSON.stringify(manifest,null,1)+'\n')}skipped++;continue}
    const body=request(it);
    if(flag('dry-run')){console.log(`\n--- ${it.id} ---\n`+JSON.stringify(body,null,1));continue}
    process.stdout.write(`${it.id} (${it.kind}, ${Object.values(it.voices).join(' + ')}) … `);
    try{
      const {pcm,rate}=await tts(body);fs.mkdirSync(dir,{recursive:true});
      const secs=pcm.length/2/rate,words=it.lines.map(l=>l.de).join(' ').split(/\s+/).length;
      const file=save(base,pcm,rate);
      manifest[it.id]={file:path.relative(root,file).split(path.sep).join('/'),text:it.text,key:it.key,model:MODEL,voices:it.voices,seconds:Math.round(secs*10)/10,made:new Date().toISOString()};
      fs.writeFileSync(mf,JSON.stringify(manifest,null,1)+'\n');
      console.log(`${secs.toFixed(1)} s${secs<words*0.25?'  ⚠ shorter than expected: listen to it, the model may have cut the text':''}`);made++;
    }catch(e){console.log('FAILED: '+e.message);failed++}
    await sleep(DELAY);
  }
  console.log(`\n${made} generated, ${skipped} unchanged, ${failed} failed. Listen to every new clip before publishing.`);
  if(failed)process.exit(1);
}

if(flag('list-models'))await listModels();
else{writeTranscripts();if(!flag('transcripts'))await generate()}
