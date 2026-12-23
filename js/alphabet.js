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
const lat=t=>LANG.latin?h('small',{class:'lat',dir:LANG.latinDir||'ltr','data-noi18n':'',text:LANG.latin(t)}):null;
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
/* capital and small letter, where the script has both */
const shown=x=>x.l===x.l.toLowerCase()?x.l:x.l+' '+x.l.toLowerCase();
const say=t=>D.speak(t,{rate:.8});
/* clips one after another with a pause; a newer tap ends the older sequence. false: a clip is missing (nothing was played) */
let spellRun=0;window.addEventListener('dt:quiet',()=>{spellRun++});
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
/* letters read together: the sound, the sound again, then the word. Until the sound is recorded in the studio, the older clip
   (audio/abc/combo-*.mp3, a temporary voice; ch-c has the sound without a word) plays; the device voice is the last resort */
async function sayCombo(x,word=true){
  const run=++spellRun,gap=LANG.COMBO_GAP;if(await playSeq(word?[x.snd,x.snd,x.words[0].clip]:[x.snd,x.snd],gap||450,run)||run!==spellRun)return;
  /* LANG.COMBO_GAP: the device voice says the same sequence, sound · pause · sound · pause · word (Ammar, 2026-12-22, Arabic app) */
  if(gap){for(const[i,t]of[x.snd.say,x.snd.say,...(word?[x.words[0].de]:[])].entries()){
    if(i)await new Promise(r=>setTimeout(r,gap));if(run!==spellRun)return;await D.speak(t,{rate:.8,raw:i<2,hl:i>1})}return}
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
  if(s.done&&!was){D.chime('done');D.act&&D.act('path');D.gainXP&&D.gainXP(10);toast('✓ أكملتِ «البداية: الأبجدية»')}
  D.emit&&D.emit();
}

/* a small quiz shell: items → render(q, item, onAnswer) one at a time, then the score. A missed item comes back at the end of its
   round (the score counts first tries). round: a break after that many items, with the rest kept for later: id(item) names an item,
   so an exercise that covers everything can be done in parts */
function quiz(box,n,items,render,{round=0,id,again,save=saveEx,run:runKey=''}={}){
  const rk=runKey+n; // where an unfinished exercise is kept
  const all=items,saved=round&&st().run&&st().run[rk];let ok=0,total=items.length;
  /* js/rest.js: exercises without rounds keep the drawn questions themselves, those with rounds keep the names of what is left */
  const kind=save===saveEx?'abc':'forms',place=D.rest.place(['quiz',kind,rk]),old=round?null:place.get(),where={k:kind+':'+rk,kind,title:kind==='abc'?'الأبجدية: تمرين':'أشكال الحروف: تمرين',d:{n}};
  let waiting=null;if(old&&old.left&&old.left.length){waiting=old.left;ok=old.ok;total=old.total}
  if(saved&&saved.left.length){const left=saved.left.map(k=>items.find(x=>id(x)===k)).filter(Boolean);if(left.length){items=left;ok=saved.ok;total=Math.max(all.length,left.length)}}
  const keep=left=>{if(!round)return;const s=st();s.run={...s.run};if(left.length)s.run[rk]={left:left.map(id),ok};else delete s.run[rk];store.set(K,s)};
  const restart=()=>again?again():quiz(box,n,shuffle(all),render,{round,id,again,save,run:runKey});
  const result=()=>{keep([]);place.drop();D.rest.done(where.k);save(n,Math.round(ok/total*100));
    box.replaceChildren(h('p',{class:'abc-res',text:`${ok} من ${total} صحيحة`}),h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:'أعيدي التمرين',onclick:restart})))};
  const run=()=>{
    const now=round?items.slice(0,round):items,rest=items.slice(now.length),queue=waiting||now.map(x=>({x,first:true})),before=waiting?total-waiting.filter(q=>q.first).length:total-items.length;waiting=null;let i=0,seen=0;
    const step=()=>{
      if(i>=queue.length){items=rest;if(!rest.length)return result();keep(rest);
        const b=h('button',{class:'btn',type:'button',text:'الجولة التالية',onclick:run});
        box.replaceChildren(h('p',{class:'abc-res',text:`أنهيتِ ${total-rest.length} من ${total}`}),h('p',{class:'why',text:'يمكنكِ المتابعة الآن أو لاحقاً، مكانكِ محفوظ.'}),h('div',{class:'acts'},b));b.focus({preventScroll:true});return}
      const{x,first}=queue[i];if(first)seen++;
      const q=h('div',{class:'abc-q'});box.replaceChildren(D.rest.row({where,n:Math.max(1,before+seen),of:total,pos:h('p',{class:'why qpos',text:first?`السؤال ${before+seen} من ${total}`:'مرة أخرى: سؤال أخطأتِ فيه'})}),q);
      /* right: on by itself; wrong: fix(then) has her give the right answer first, then on */
      render(q,x,(right,fix)=>{if(right&&first)ok++;if(!right&&first)queue.push({x,first:false});if(round)keep([...queue.slice(i+1).filter(y=>y.first).map(y=>y.x),...rest]);else place.set({left:queue.slice(i+1),ok,total});q.append(h('p',{class:right?'ok':'bad',text:right?'صحيح':'ليس تماماً'}));
        const on=()=>D.autoNext(q,()=>{i++;step()},{delay:right?900:700,label:i+1<queue.length||rest.length?'التالي':'النتيجة'});
        if(right||!fix)on();else fix(on)});
    };
    step();
  };
  run();
}
/* the choices of one question; after(right) runs once she has answered */
function choices(q,opts,right,done,after,{text=false}={}){ // text: the choices are explanations, not the language taught
  let answered=false;
  q.append(h('div',{class:'abc-opts'+(text?' words':''),dir:text?null:'ltr'},opts.map(l=>h('button',{class:text?'opt':'opt de',type:'button',text:l,onclick:ev=>{if(answered)return;answered=true;const r=l===right;ev.currentTarget.classList.add(r?'right':'wrong');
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
  const nm=D.RTL?D.ARS&&D.nameAr():D.nameLat&&D.nameLat();
  const own=nm?h('div',{class:'abc-name card'},h('p',{style:'margin:0 0 4px',text:'هكذا تتهجّين اسمكِ:'}),de('p',nm,'abc-word'),de('p',spellShown(nm),'abc-spelled'),playBtn(()=>nm,'استمعي')):null;
  const tip=h('p',{class:'why'},h('span',{text:'في الهاتف أو في الدائرة يسألونكِ: '}),de('b',LANG.P.spellPlease));
  const qbox=h('div');box.replaceChildren(...[own,tip,qbox].filter(Boolean));
  quiz(qbox,3,shuffle(SURNAMES).slice(0,5),(q,w,done)=>typed(q,'اسمعي التهجئة واكتبي الاسم:',()=>w,v=>v.toLowerCase()===w.toLowerCase()||v.toLowerCase()===w.toLowerCase().replace(LANG.P.eszett,'ss'),()=>w,done),{again:()=>ex3(box)});
}

/* letter cards: one letter at a time, instead of the whole table (Ammar, 2026-12-22). Moving to a card says its letter;
   the card she stopped at is kept. Buttons, a swipe or the arrow keys turn the cards. */
function deck(box,onAll){
  let i=Math.min(Math.max(st().card||0,0),ABC.length-1);
  const cnt=h('p',{class:'why abc-deck-n',dir:'ltr','aria-live':'polite'}),bar=h('progress',{max:String(ABC.length),'aria-hidden':'true'}),slot=h('div',{class:'abc-one'});
  const prev=h('button',{class:'btn ghost',type:'button',text:'السابقة',onclick:()=>go(i-1)}),next=h('button',{class:'btn',type:'button',text:'التالية',onclick:()=>go(i===ABC.length-1?0:i+1)});
  const draw=()=>{const x=ABC[i],m=arUI()?x.exAr:x.exEn;
    cnt.textContent=`${i+1} / ${ABC.length}`;bar.value=i+1;prev.disabled=!i;next.textContent=i===ABC.length-1?'من البداية':'التالية';
    slot.replaceChildren(...[
      h('button',{type:'button',class:'abc-one-l de',lang:'de','aria-label':x.name,text:shown(x),onclick:()=>sayL(x)}),
      h('p',{class:'abc-one-nm'},de('b',x.name),' ',lat(x.name)),
      LANG.ABC_FORMS?h('p',{class:'abc-forms de',lang:'de',dir:'ltr',text:LANG.ABC_FORMS(x.l)}):null,
      arUI()||D.RTL?h('p',{class:'abc-ar',text:x.ar}):null,
      h('button',{type:'button',class:'btn spk',text:'استمعي للحرف',onclick:()=>sayL(x)}),
      h('div',{class:'abc-one-w'},D.sayBtn(x.ex),de('b',x.ex),lat(x.ex),h('span',{class:'why',text:m})),
      (arUI()||D.RTL)&&x.note?h('p',{class:'abc-note',text:x.note}):null].filter(Boolean))};
  const go=n=>{if(n<0||n>=ABC.length)return;i=n;const s=st();s.card=i;store.set(K,s);draw();sayL(ABC[i])};
  const root=h('div',{class:'abc-deck',role:'group','aria-label':'بطاقات الحروف',onkeydown:e=>{
      const d=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;if(!d)return;e.preventDefault();go(i+(getComputedStyle(root).direction==='rtl'?-d:d))}},
    h('div',{class:'abc-deck-top'},cnt,h('button',{class:'mini',type:'button',text:'كل الحروف معاً',onclick:()=>{spellRun++;onAll()}})),bar,slot,h('div',{class:'fc-nav'},prev,next));
  /* swipe as in the lessons: in Arabic the next card lies to the left */
  let sx=0,sy=0;
  slot.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
  slot.addEventListener('touchend',e=>{const p=e.changedTouches[0],dx=p.clientX-sx,dy=p.clientY-sy;
    if(Math.abs(dx)>=60&&Math.abs(dx)>=2*Math.abs(dy))go(i+((dx>0)===(getComputedStyle(root).direction==='rtl')?1:-1))},{passive:true});
  draw();box.replaceChildren(root);next.focus({preventScroll:true});root.scrollIntoView({block:'start'});sayL(ABC[i]);
}

/* the signs above and below the letters, where a script has them (LANG.ABC_SIGNS): what each one does, with words to hear */
const signs=S=>[h('h3',{text:S.title}),h('p',{class:'why',text:S.intro}),h('div',{class:'examples'},S.rows.map(([sign,name,text,words])=>h('div',{class:'exm abc-sign'},
  h('div',{},h('p',{class:'abc-sign-h'},de('b',sign,'abc-big'),' ',de('b',name),' ',lat(name)),h('p',{text}),
    words.map(([w,m])=>h('div',{class:'abc-sign-w'},D.sayBtn(w),de('b',w),lat(w),h('span',{class:'why',text:m})))))))];
/* for js/letterforms.js */
D.abcKit={quiz,choices,shuffle,sayLetter:l=>BY[l]&&sayL(BY[l])};
D.alphabetOpen=(area,{back}={})=>{
  D.activityStart&&D.activityStart(area.closest('section')&&area.closest('section').id.replace('v-',''),'الأبجدية');
  const s=st();const exBox=h('div',{class:'abc-ex'});
  const exBtn=(n,t)=>h('button',{class:'btn'+(s.ex[n]!=null?' ghost':''),type:'button','data-ex':String(n),text:t+(s.ex[n]!=null?` ✓ ${s.ex[n]}%`:''),onclick:()=>[null,ex1,ex2,ex3,ex4,ex5][n](exBox)});
  const card=x=>h('button',{type:'button',class:'abc-l',title:x.name,onclick:()=>sayL(x)},
    h('span',{class:'abc-big de',text:shown(x)}),de('span',x.name,'abc-nm'),lat(x.name),LANG.ABC_FORMS?h('span',{class:'abc-forms de',lang:'de',dir:'ltr',text:LANG.ABC_FORMS(x.l)}):null,arUI()||D.RTL?h('span',{class:'abc-ar',text:x.ar}):null,
    h('span',{class:'abc-ex1'},de('span',x.ex),' ',lat(x.ex),' ',h('small',{text:arUI()?x.exAr:x.exEn})),(arUI()||D.RTL)&&x.note?h('small',{class:'abc-note',text:x.note}):null);
  /* the letters: all of them at once, or as cards */
  const letters=h('div',{class:'abc-letters'}),all=()=>letters.replaceChildren(
    h('button',{class:'btn abc-cards',type:'button',text:'بطاقات الحروف: حرف في كل بطاقة',onclick:()=>deck(letters,()=>{all();letters.querySelector('.abc-cards').focus({preventScroll:true})})}),
    h('div',{class:'abc-grid'},ABC.map(card)));
  all();
  area.replaceChildren(h('div',{class:'abc lesson'},
    h('h2',{text:'البداية: الأبجدية الألمانية'}),
    h('p',{class:'why',text:LANG.ABC_INTRO}),LANG.LATIN_NOTE?h('p',{class:'hint',text:LANG.LATIN_NOTE}):null,
    (()=>{const w=h('p',{class:'tip',hidden:true,role:'note',text:D.NO_DE_VOICE});D.noGermanVoice&&D.noGermanVoice().then(n=>{w.hidden=!n});return w})(),
    letters,
    h('p',{class:'abc-cap'},h('span',{text:LANG.ABC_CAPS}),de('b',LANG.P.articleExample)),
    LANG.ABC_SIGNS?signs(LANG.ABC_SIGNS):null,
    h('h3',{text:'حروف تُقرأ معاً'}),
    h('p',{class:'hint',text:'اضغطي على البطاقة: تسمعين الصوت مرتين، ثم الكلمة.'}),
    h('div',{class:'abc-combos'},COMBOS.map(x=>h('button',{type:'button',class:'abc-c',onclick:()=>sayCombo(x)},de('b',x.c),arUI()||D.RTL?h('span',{text:x.ar}):null,
      h('span',{class:'abc-ex1'},markCombo(x.c,x.words[0].de),' ',lat(x.words[0].de),' ',h('small',{text:meaning(x.words[0])}))))),
    h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:'تدرّبي على الأصوات الصعبة في صفحة النطق',onclick:()=>{if(D.over('pron','النطق'))D.pronLabShow()}})),
    h('h3',{text:'تمارين'}),
    h('div',{class:'acts'},exBtn(1,'كل الحروف: اسمعي واختاري'),exBtn(4,'حروف تُقرأ معاً: اسمعي واختاري'),exBtn(5,'أكملي الكلمة'),exBtn(2,'إملاء الحروف'),exBtn(3,'التهجئة')),
    exBox));
  area.scrollIntoView&&area.scrollIntoView({block:'start'});
};
})();
