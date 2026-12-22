/* alphabet.js — «البداية: الأبجدية»: the German letters with their names and sounds, special letters and letter
   combinations, and five exercises (all letters by ear, all combinations by ear, complete the word, letter dictation,
   spelling / Buchstabieren). Static content and
   recorded clips only (device voice as fallback): no Gemini request, works without a key. Shown before unit 1 for A1, and in «القواعد» for all. */
(()=>{
'use strict';
if(LANG.has.alphabet===false)return; // no alphabet page: the path and «القواعد» skip it when D.alphabetOpen is missing
const D=window.DT,{h,de,store,toast,S}=D;
const K='dt_abc_v1';
const arUI=()=>D.lang()==='ar';
/* how a word sounds, in Latin letters, for a language with another script (LANG.latin) */
const lat=t=>LANG.latin?h('small',{class:'lat',dir:'ltr','data-noi18n':'',text:LANG.latin(t)}):null;
/* letter, German name (Duden), what the voice says, Arabic sound, example, Arabic, English, note for Arabic speakers */
const clipOf=(id,de,say,ipa)=>({id,lines:[{speaker:'Alphabet',gender:'f',de}],say,ipa});
const ABC=LANG.ABC_ROWS.map(([l,name,say,ar,ex,exAr,exEn,note])=>({l,name,say,ar,ex,exAr,exEn,note}));
/* recorded letter names («استوديو الأصوات» makes them once; the device voice is only the fallback) */
const IPA=LANG.IPA;
const CODE=LANG.CODE;
/* how the name is written for the voice (clipSay): spellings a German voice cannot misread */
const SAY=LANG.SAY;
for(const x of ABC){x.ipa=IPA[x.l];x.clipId='abc-'+(CODE[x.l]||x.l);x.clipSay=SAY[x.l];x.clipLines=[{speaker:'Alphabet',gender:'f',de:x.name}]}
D.ABC=ABC;
const BY=Object.fromEntries(ABC.map(x=>[x.l,x]));
/* letters read together: spelling, Arabic sound, clip code, what the voice says, IPA, wrong choices, words (German|Arabic|English; the first
   one is on the card). A sound that Germans never say alone (ck, tz, pf, ng, the two ch) is said in a tiny syllable: ack, atz … */
const COMBOS=LANG.COMBO_ROWS.map(([c,ar,code,say,ipa,no,ws])=>({c,ar,code,no:no.split(' '),snd:clipOf('snd-'+code,say,say,ipa),
  words:ws.split(',').map(w=>{const[de,ar,en]=w.split('|');return{de,ar,en,clip:clipOf('w-'+(D.RTL?D.hid(de):de).replace(/[äöüßÄÖÜ]/g,m=>({'ä':'ae','ö':'oe','ü':'ue','ß':'ss','Ä':'Ae','Ö':'Oe','Ü':'Ue'})[m]),de,de)}})}));
/* everything «استوديو الأصوات» records for this page; each group is asked for in as few requests as possible */
D.ABC_CLIPS=[...ABC.map(x=>({group:'letters',id:x.clipId,lines:x.clipLines,say:x.clipSay,ipa:x.ipa,title:x.l})),
  ...COMBOS.map(x=>({group:'sounds',...x.snd,title:x.c+' ('+x.words[0].de+')'})),
  ...COMBOS.flatMap(x=>x.words.map(w=>({group:'words',...w.clip,title:w.de})))];
const CONFUSE=LANG.CONFUSE;
const ABBR=LANG.ABBR;
const SURNAMES=LANG.SURNAMES;

const st=()=>store.get(K,{ex:{},done:false});
D.abcDone=()=>!!st().done;
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const say=t=>D.speak(t,{rate:.8});
/* clips one after another with a pause; a newer tap ends the older sequence. false: a clip is missing (nothing was played) */
let spellRun=0;
const urlOf=async c=>{try{return D.courseAudio?await D.courseAudio(c.id,c.lines):null}catch{return null}};
async function playSeq(clips,gap,run=++spellRun){
  const urls=await Promise.all(clips.map(urlOf));if(run!==spellRun)return true;if(!urls.every(Boolean))return false;
  for(let i=0;i<urls.length;i++){if(i)await new Promise(r=>setTimeout(r,gap));if(run!==spellRun)return true;if(!await D.playClip(urls[i],{rate:1}))return i>0}
  return true;
}
const sayOr=async(clips,gap,text)=>{const run=++spellRun;if(!await playSeq(clips,gap,run)&&run===spellRun)say(text)};
const letterClip=x=>({id:x.clipId,lines:x.clipLines});
/* a letter name: the recorded clip when there is one, else the device voice */
const sayL=x=>sayOr([letterClip(x)],0,x.say);
const spell=w=>[...String(w)].filter(c=>/\p{L}/u.test(c)).map(c=>{const x=BY[c.toUpperCase()]||BY[c];return x?x.say:c}).join(', ');
const spellShown=w=>[...String(w)].filter(c=>/\p{L}/u.test(c)).map(c=>{const x=BY[c.toUpperCase()]||BY[c];return x?x.name:c}).join(' – ');
/* a spelled word: the recorded letter names one after another (the device voice reads letter names badly);
   if a letter has no recording, the device voice reads the whole spelling as before */
const lettersOf=w=>[...String(w)].filter(c=>/\p{L}/u.test(c)).map(c=>BY[c.toUpperCase()]||BY[c]);
const saySpelled=w=>{const xs=lettersOf(w);return xs.every(Boolean)?sayOr(xs.map(letterClip),250,spell(w)):(spellRun++,say(spell(w)))};
const sayWord=w=>sayOr([w.clip],0,w.de);
/* clips put together into one, with exactly `pause` seconds of silence between them (Ammar, 2026-12-22): the quiet edges of each clip
   are cut and nothing is loaded between two clips, so the pause heard is the pause asked for. null when a clip is missing */
const joined=new Map();
async function joinClips(clips,pause){
  const urls=await Promise.all(clips.map(urlOf));if(!urls.every(Boolean))return null;
  const key=urls.join('|');if(joined.has(key))return joined.get(key);
  const rate=24000,ctx=new OfflineAudioContext(1,1,rate),got={};
  for(const u of new Set(urls)){const r=await fetch(u);if(!r.ok)return null;const a=(await ctx.decodeAudioData(await r.arrayBuffer())).getChannelData(0);
    const fr=240,en=[];for(let i=0;i<a.length;i+=fr){let m=0;const n=Math.min(fr,a.length-i);for(let k=i;k<i+n;k++)m+=a[k]*a[k];en.push(Math.sqrt(m/n))}
    const th=Math.max(...en)*.03,on=en.findIndex(v=>v>th);let off=en.length;while(off>on&&en[off-1]<=th)off--;if(on<0)return null;
    const c=a.slice(Math.max(0,on-1)*fr,Math.min(a.length,(off+1)*fr)),f=Math.min(fr,c.length>>1);
    for(let k=0;k<f;k++){c[k]*=k/f;c[c.length-1-k]*=k/f}
    got[u]=c}
  const gap=Math.round(pause*rate)-480,edge=2400,n=urls.reduce((t,u)=>t+got[u].length,0)+gap*(urls.length-1)+2*edge; /* 480: the soft 10 ms edges on both sides */
  const v=new DataView(new ArrayBuffer(44+2*n)),str=(o,t)=>[...t].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
  str(0,'RIFF');v.setUint32(4,36+2*n,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,2*rate,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,2*n,true);
  let o=44+2*edge;for(const u of urls){for(const x of got[u]){v.setInt16(o,Math.max(-1,Math.min(1,x))*32767,true);o+=2}o+=2*gap}
  const url=URL.createObjectURL(new Blob([v.buffer],{type:'audio/wav'}));joined.set(key,url);return url;
}
/* letters read together: the sound, half a second, the sound again, half a second, then the word. Until the sound is recorded in the studio, the older clip
   (audio/abc/combo-*.mp3, a temporary voice; ch-c has the sound without a word) plays; the device voice is the last resort */
async function sayCombo(x,word=true){
  const run=++spellRun,clips=word?[x.snd,x.snd,x.words[0].clip]:[x.snd,x.snd];
  try{const u=await joinClips(clips,.5);if(run!==spellRun)return;if(u&&await D.playClip(u,{rate:1})||run!==spellRun)return}catch{}
  if(run!==spellRun||await playSeq(clips,500,run)||run!==spellRun)return;
  try{if(await D.playClip(`audio/abc/combo-${x.code}.mp3`,{rate:1})||run!==spellRun)return}catch{}
  say(x.words[0].de);
}
/* the example word with the letters that are read together in bold */
const cut=(c,w)=>{const i=w.toLowerCase().indexOf(c);return[w.slice(0,i),w.slice(i,i+c.length),w.slice(i+c.length)]};
const markCombo=(c,w)=>{const[a,b,z]=cut(c,w);return h('span',{class:'de',lang:'de',dir:'ltr'},a,h('b',{class:'abc-hl',text:b}),z)};
const meaning=w=>arUI()?w.ar:w.en;
const playBtn=(get,text='استمعي')=>h('button',{class:'mini abc-play',type:'button',text,onclick:()=>saySpelled(get())});

function saveEx(n,score){
  const s=st();s.ex[n]=Math.max(s.ex[n]||0,score);
  const was=s.done,E=[1,2,3,4,5];s.done=was||E.every(k=>s.ex[k]!=null)&&E.reduce((a,k)=>a+s.ex[k],0)/E.length>=60;store.set(K,s);
  if(s.done&&!was){D.act&&D.act('path');D.gainXP&&D.gainXP(10);toast('✓ أكملتِ «البداية: الأبجدية»')}
  D.emit&&D.emit();
}

/* a small quiz shell: items → render(q, item, onAnswer) one at a time, then the score. A missed item comes back at the end of its
   round (the score counts first tries). round: a break after that many items, with the rest kept for later: id(item) names an item,
   so an exercise that covers everything can be done in parts */
function quiz(box,n,items,render,{round=0,id,again}={}){
  const all=items,saved=round&&st().run&&st().run[n];let ok=0,total=items.length;
  if(saved&&saved.left.length){const left=saved.left.map(k=>items.find(x=>id(x)===k)).filter(Boolean);if(left.length){items=left;ok=saved.ok;total=Math.max(all.length,left.length)}}
  const keep=left=>{if(!round)return;const s=st();s.run={...s.run};if(left.length)s.run[n]={left:left.map(id),ok};else delete s.run[n];store.set(K,s)};
  const restart=()=>again?again():quiz(box,n,shuffle(all),render,{round,id,again});
  const result=()=>{keep([]);saveEx(n,Math.round(ok/total*100));
    box.replaceChildren(h('p',{class:'abc-res',text:`${ok} من ${total} صحيحة`}),h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:'أعيدي التمرين',onclick:restart})))};
  const run=()=>{
    const now=round?items.slice(0,round):items,rest=items.slice(now.length),queue=now.map(x=>({x,first:true})),before=total-items.length;let i=0,seen=0;
    const step=()=>{
      if(i>=queue.length){items=rest;if(!rest.length)return result();keep(rest);
        const b=h('button',{class:'btn',type:'button',text:'الجولة التالية',onclick:run});
        box.replaceChildren(h('p',{class:'abc-res',text:`أنهيتِ ${total-rest.length} من ${total}`}),h('p',{class:'why',text:'يمكنكِ المتابعة الآن أو لاحقاً، مكانكِ محفوظ.'}),h('div',{class:'acts'},b));b.focus({preventScroll:true});return}
      const{x,first}=queue[i];if(first)seen++;
      const q=h('div',{class:'abc-q'});box.replaceChildren(h('p',{class:'why',text:first?`${before+seen} / ${total}`:'مرة أخرى'}),q);
      /* right: on by itself; wrong: fix(then) has her give the right answer first, then on */
      render(q,x,(right,fix)=>{if(right&&first)ok++;if(!right&&first)queue.push({x,first:false});q.append(h('p',{class:right?'ok':'bad',text:right?'صحيح':'ليس تماماً'}));
        const on=()=>D.autoNext(q,()=>{i++;step()},{delay:right?900:700,label:i+1<queue.length||rest.length?'التالي':'النتيجة'});
        if(right||!fix)on();else fix(on)});
    };
    step();
  };
  run();
}
/* the choices of one question; after(right) runs once she has answered */
function choices(q,opts,right,done,after){
  let answered=false;
  q.append(h('div',{class:'abc-opts',dir:'ltr'},opts.map(l=>h('button',{class:'opt de',type:'button',text:l,onclick:ev=>{if(answered)return;answered=true;const r=l===right;ev.currentTarget.classList.add(r?'right':'wrong');
    const rb=[...q.querySelectorAll('.opt')].find(o=>o.textContent===right);if(!r)rb.classList.add('right');if(after)after(r);done(r,then=>D.fixChoice(rb.parentNode,rb,then))}}))));
}
function ex1(box){ // hear a letter name → choose the letter: all 30, in rounds of 10
  quiz(box,1,shuffle(ABC),(q,x,done)=>{
    const g=CONFUSE.find(c=>c.includes(x.l))||[],pool=[...shuffle(g.filter(l=>l!==x.l)),...shuffle(ABC.map(y=>y.l).filter(l=>l!==x.l&&!g.includes(l)))].slice(0,3);
    q.append(h('p',{text:'اسمعي اسم الحرف واختاريه:'}),h('button',{class:'mini abc-play spk',type:'button',text:'استمعي للحرف',onclick:()=>sayL(x)}));
    choices(q,shuffle([x.l,...pool]),x.l,done);sayL(x);
  },{round:10,id:x=>x.l});
}
function ex4(box){ // hear a sound → choose the letters that make it: all 14, in rounds of 7
  quiz(box,4,shuffle(COMBOS),(q,x,done)=>{
    q.append(h('p',{text:'اسمعي الصوت واختاري الحروف التي تُكتب له:'}),h('button',{class:'mini abc-play spk',type:'button',text:'استمعي للصوت',onclick:()=>sayCombo(x,false)}));
    choices(q,shuffle([x.c,...x.no]),x.c,done,()=>q.append(h('p',{class:'why'},markCombo(x.c,x.words[0].de),' = '+meaning(x.words[0]))));sayCombo(x,false);
  },{round:7,id:x=>x.code});
}
/* complete the word: one word for every combination; the next run takes the next word of each */
function ex5(box){
  const s=st(),k=s.word||0;s.word=k+1;store.set(K,s);
  quiz(box,5,shuffle(COMBOS.map((x,i)=>({x,w:x.words[(k+i)%x.words.length]}))),(q,{x,w},done)=>{
    const[a,,z]=cut(x.c,w.de);const word=h('p',{class:'abc-word de',lang:'de',dir:'ltr'},a,h('span',{class:'abc-gap',text:'__'}),z);
    q.append(h('p',{text:'اسمعي الكلمة وأكمليها:'}),h('button',{class:'mini abc-play spk',type:'button',text:'استمعي للكلمة',onclick:()=>sayWord(w)}),word);
    choices(q,shuffle([x.c,...x.no]),x.c,done,()=>{word.replaceChildren(markCombo(x.c,w.de));q.append(h('p',{class:'why',text:meaning(w)}))});sayWord(w);
  },{again:()=>ex5(box)});
}
function typed(q,prompt,get,check,show,done){
  const inp=h('input',{type:'text',dir:'ltr',lang:'de',autocomplete:'off',autocapitalize:'characters',spellcheck:'false'});
  const b=h('button',{class:'btn abc-check',type:'button',text:'تحقّقي',onclick:()=>{if(b.disabled)return;const v=inp.value.trim();if(!v)return;b.disabled=true;inp.disabled=true;const r=check(v);if(!r)q.append(h('p',{class:'why'},h('span',{text:'الصحيح: '}),de('b',show())));done(r,then=>D.fixTyped(q.lastElementChild,check,then))}});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')b.click()});
  q.append(h('p',{text:prompt}),playBtn(get),inp,b);setTimeout(()=>inp.focus(),30);saySpelled(get());
}
function ex2(box){ // letter dictation: abbreviations she will meet
  quiz(box,2,shuffle(ABBR).slice(0,6),(q,a,done)=>typed(q,'اسمعي الحروف واكتبيها:',()=>a[0],v=>v.replace(/[\s.\-]/g,'').toUpperCase()===a[0],
    ()=>a[0]+' — '+(arUI()?a[1]:a[2]),(r,fix)=>{q.append(h('p',{class:'why'},de('b',a[0]),' = '+(arUI()?a[1]:a[2])));done(r,fix&&(then=>D.fixTyped(q.lastElementChild,v=>v.replace(/[\s.\-]/g,'').toUpperCase()===a[0],then)))}),{again:()=>ex2(box)});
}
function ex3(box){ // Buchstabieren: her own name, then spelled surnames
  const nm=D.RTL?D.nameAr():D.nameLat&&D.nameLat();
  const own=nm?h('div',{class:'abc-name card'},h('p',{style:'margin:0 0 4px',text:'هكذا تتهجّين اسمكِ:'}),de('p',nm,'abc-word'),de('p',spellShown(nm),'abc-spelled'),playBtn(()=>nm,'استمعي')):null;
  const tip=h('p',{class:'why'},h('span',{text:'في الهاتف أو في الدائرة يسألونكِ: '}),de('b',LANG.P.spellPlease));
  const qbox=h('div');box.replaceChildren(...[own,tip,qbox].filter(Boolean));
  quiz(qbox,3,shuffle(SURNAMES).slice(0,5),(q,w,done)=>typed(q,'اسمعي التهجئة واكتبي الاسم:',()=>w,v=>v.toLowerCase()===w.toLowerCase()||v.toLowerCase()===w.toLowerCase().replace(LANG.P.eszett,'ss'),()=>w,done),{again:()=>ex3(box)});
}

D.alphabetOpen=(area,{back}={})=>{
  D.activityStart&&D.activityStart(area.closest('section')&&area.closest('section').id.replace('v-',''),'الأبجدية');
  const s=st();const exBox=h('div',{class:'abc-ex'});
  const exBtn=(n,t)=>h('button',{class:'btn'+(s.ex[n]!=null?' ghost':''),type:'button','data-ex':String(n),text:t+(s.ex[n]!=null?` ✓ ${s.ex[n]}%`:''),onclick:()=>[null,ex1,ex2,ex3,ex4,ex5][n](exBox)});
  const card=x=>h('button',{type:'button',class:'abc-l',title:x.name,onclick:()=>sayL(x)},
    h('span',{class:'abc-big de',text:x.l===x.l.toLowerCase()?x.l:x.l+' '+x.l.toLowerCase()}),de('span',x.name,'abc-nm'),lat(x.name),LANG.ABC_FORMS?h('span',{class:'abc-forms de',lang:'de',dir:'ltr',text:LANG.ABC_FORMS(x.l)}):null,arUI()||D.RTL?h('span',{class:'abc-ar',text:x.ar}):null,
    h('span',{class:'abc-ex1'},de('span',x.ex),' ',lat(x.ex),' ',h('small',{text:arUI()?x.exAr:x.exEn})),(arUI()||D.RTL)&&x.note?h('small',{class:'abc-note',text:x.note}):null);
  area.replaceChildren(h('div',{class:'abc lesson'},
    back?h('button',{class:'mini',type:'button',text:back.text||'رجوع',onclick:back.fn}):null,
    h('h2',{text:'البداية: الأبجدية الألمانية'}),
    h('p',{class:'why',text:LANG.ABC_INTRO}),LANG.LATIN_NOTE?h('p',{class:'hint',text:LANG.LATIN_NOTE}):null,
    (()=>{const w=h('p',{class:'tip',hidden:true,role:'note',text:D.NO_DE_VOICE});D.noGermanVoice&&D.noGermanVoice().then(n=>{w.hidden=!n});return w})(),
    h('div',{class:'abc-grid'},ABC.map(card)),
    h('p',{class:'abc-cap'},h('span',{text:LANG.ABC_CAPS}),de('b',LANG.P.articleExample)),
    h('h3',{text:'حروف تُقرأ معاً'}),
    h('p',{class:'hint',text:'اضغطي على البطاقة: تسمعين الصوت مرتين، ثم الكلمة.'}),
    h('div',{class:'abc-combos'},COMBOS.map(x=>h('button',{type:'button',class:'abc-c',onclick:()=>sayCombo(x)},de('b',x.c),arUI()||D.RTL?h('span',{text:x.ar}):null,
      h('span',{class:'abc-ex1'},markCombo(x.c,x.words[0].de),' ',lat(x.words[0].de),' ',h('small',{text:meaning(x.words[0])}))))),
    h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:'تدرّبي على الأصوات الصعبة في صفحة النطق',onclick:()=>D.show('pron')})),
    h('h3',{text:'تمارين'}),
    h('div',{class:'acts'},exBtn(1,'كل الحروف: اسمعي واختاري'),exBtn(4,'حروف تُقرأ معاً: اسمعي واختاري'),exBtn(5,'أكملي الكلمة'),exBtn(2,'إملاء الحروف'),exBtn(3,'التهجئة')),
    exBox));
  area.scrollIntoView&&area.scrollIntoView({block:'start'});
};
})();
