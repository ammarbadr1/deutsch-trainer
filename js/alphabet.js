/* alphabet.js — «البداية: الأبجدية»: the German letters with their names and sounds, special letters and letter
   combinations, and three exercises (hear → letter, letter dictation, spelling / Buchstabieren). Static content and
   the device voice only: no Gemini request, works without a key. Shown before unit 1 for A1, and in «القواعد» for all. */
(()=>{
'use strict';
const D=window.DT,{h,de,store,toast,S}=D;
const K='dt_abc_v1';
const arUI=()=>D.lang()==='ar';
/* letter, German name (Duden), what the voice says, Arabic sound, example, Arabic, English, note for Arabic speakers */
const ABC=[
['A','A','A','آ','Apfel','تفاحة','apple',''],
['B','Be','Be','بيه','Brot','خبز','bread',''],
['C','Ce','Zeh','تسيه','Computer','حاسوب','computer','نادر وحده؛ يأتي غالباً في ch وck وsch.'],
['D','De','De','ديه','danke','شكراً','thanks','في آخر الكلمة يُلفظ «ت»: Hund = هونت.'],
['E','E','E','إيه','Essen','طعام','food','في آخر الكلمة خفيفة جداً: Name = نامِه.'],
['F','Ef','Eff','إف','Frau','امرأة','woman',''],
['G','Ge','Geh','گيه','Geld','مال','money','دائماً مثل الجيم المصرية، لا مثل الجيم العربية.'],
['H','Ha','Ha','ها','Haus','بيت','house','بعد حرف علّة لا تُلفظ بل تُطيله: Uhr = أوور.'],
['I','I','I','إي','Insel','جزيرة','island',''],
['J','Jot','Jott','يوت','Jahr','سنة','year','تُلفظ «ي»: Jahr = يار.'],
['K','Ka','Ka','كا','Kind','طفل','child',''],
['L','El','Ell','إل','Lampe','مصباح','lamp',''],
['M','Em','Emm','إم','Milch','حليب','milk',''],
['N','En','Enn','إن','Nacht','ليل','night',''],
['O','O','O','أوه','Obst','فواكه','fruit',''],
['P','Pe','Pe','پيه','Post','بريد','post office','ليست «ب»: أطلقي نفخة هواء.'],
['Q','Qu','Kuh','كو','Quittung','إيصال','receipt','تأتي دائماً qu وتُلفظ «كڤ»: Quittung = كڤيتونگ.'],
['R','Er','Err','إر','Reis','أرز','rice','من الحلق، قريبة من «غ» خفيفة.'],
['S','Es','Ess','إس','Salz','ملح','salt','قبل حرف علّة تُلفظ «ز»: Salz = زالتس.'],
['T','Te','Te','تيه','Tee','شاي','tea',''],
['U','U','U','أوو','Uhr','ساعة','clock',''],
['V','Vau','Fau','فاو','Vogel','طائر','bird','غالباً «ف»: Vogel = فوگل.'],
['W','We','Weh','ڤيه','Wasser','ماء','water','«ڤ» مثل v الإنجليزية: Wasser = ڤاسر.'],
['X','Ix','Icks','إكس','Taxi','تاكسي','taxi',''],
['Y','Ypsilon','Üpsilon','إپسيلون','Yoga','يوغا','yoga','نادر.'],
['Z','Zet','Zett','تسِت','Zug','قطار','train','دائماً «تس»: Zug = تسوگ.'],
['Ä','Ä','Ä','إيه مفتوحة','Bär','دبّ','bear','مثل e المفتوحة.'],
['Ö','Ö','Ö','إيه بشفاه مدوّرة','Öl','زيت','oil','قولي «إيه» ودوّري شفتيكِ.'],
['Ü','Ü','Ü','إي بشفاه مدوّرة','Tür','باب','door','قولي «إي» ودوّري شفتيكِ.'],
['ß','Eszett','Eszett','إس-تسِت','Straße','شارع','street','«س» قوية، ولا تأتي في أول كلمة.'],
].map(([l,name,say,ar,ex,exAr,exEn,note])=>({l,name,say,ar,ex,exAr,exEn,note}));
/* recorded letter names («استوديو الأصوات» makes them once; the device voice is only the fallback) */
const IPA={A:'aː',B:'beː',C:'tseː',D:'deː',E:'eː',F:'ɛf',G:'ɡeː',H:'haː',I:'iː',J:'jɔt',K:'kaː',L:'ɛl',M:'ɛm',N:'ɛn',O:'oː',P:'peː',Q:'kuː',R:'ɛʁ',S:'ɛs',T:'teː',U:'uː',V:'faʊ̯',W:'veː',X:'ɪks',Y:'ˈʏpsilɔn',Z:'tsɛt','Ä':'ɛː','Ö':'øː','Ü':'yː','ß':'ɛsˈtsɛt'};
const CODE={'Ä':'AE','Ö':'OE','Ü':'UE','ß':'SZ'};
for(const x of ABC){x.ipa=IPA[x.l];x.clipId='abc-'+(CODE[x.l]||x.l);x.clipLines=[{speaker:'Alphabet',gender:'f',de:x.name}]}
D.ABC=ABC;
const BY=Object.fromEntries(ABC.map(x=>[x.l,x]));
const COMBOS=[
['sch','ش','Schule','مدرسة','school','sch'],['ch','خ بعد a/o/u','Buch','كتاب','book','ch-x'],['ch','«ي» مهموسة بعد e/i','ich','أنا','I','ch-c'],
['ei','آي','drei','ثلاثة','three','ei'],['ie','إي طويلة','sieben','سبعة','seven','ie'],['eu','أوي','neu','جديد','new','eu'],['äu','أوي، مثل eu','Häuser','بيوت','houses','aeu'],
['au','آو','Auto','سيارة','car','au'],['sp','شپ في أول الكلمة','Sport','رياضة','sport','sp'],['st','شت في أول الكلمة','Stadt','مدينة','city','st'],
['ck','ك','Zucker','سكّر','sugar','ck'],['tz','تس','Katze','قطة','cat','tz'],['pf','پف','Apfel','تفاحة','apple','pf'],['ng','نغ أنفية، بلا غ واضحة','lang','طويل','long','ng'],
];
const CONFUSE=[['B','P'],['E','I','Ä'],['V','F','W'],['G','J','K','Q'],['O','U','Ö','Ü'],['C','Z','S','ß'],['M','N'],['D','T'],['A','R','H'],['L','X','Y']];
const ABBR=[['ICE','قطار سريع','high-speed train'],['DB','السكك الحديدية الألمانية','German railways'],['LKW','شاحنة','lorry'],['PKW','سيارة','car'],['WLAN','واي فاي','Wi-Fi'],['VW','فولكسفاغن','Volkswagen'],['EU','الاتحاد الأوروبي','EU'],['BMW','بي إم دبليو','BMW']];
const SURNAMES=['Müller','Weiß','Schulz','Krüger','Fischer','Becker','Wagner','Hoffmann'];

const st=()=>store.get(K,{ex:{},done:false});
D.abcDone=()=>!!st().done;
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const say=t=>D.speak(t,{rate:.8});
/* a letter name: the recorded clip when there is one, else the device voice */
const sayL=async x=>{try{const u=D.courseAudio&&await D.courseAudio(x.clipId,x.clipLines);if(u&&await D.playClip(u,{rate:1}))return}catch{}say(x.say)};
const spell=w=>[...String(w)].filter(c=>/\p{L}/u.test(c)).map(c=>{const x=BY[c.toUpperCase()]||BY[c];return x?x.say:c}).join(', ');
const spellShown=w=>[...String(w)].filter(c=>/\p{L}/u.test(c)).map(c=>{const x=BY[c.toUpperCase()]||BY[c];return x?x.name:c}).join(' – ');
/* a spelled word: the recorded letter names one after another (the device voice reads letter names badly);
   if a letter has no recording, the device voice reads the whole spelling as before */
const lettersOf=w=>[...String(w)].filter(c=>/\p{L}/u.test(c)).map(c=>BY[c.toUpperCase()]||BY[c]);
let spellRun=0;
async function saySpelled(w){
  const run=++spellRun,xs=lettersOf(w);
  try{if(xs.every(Boolean)&&D.courseAudio){const urls=await Promise.all(xs.map(x=>D.courseAudio(x.clipId,x.clipLines)));
    if(urls.every(Boolean)){for(const u of urls){if(run!==spellRun)return;if(!await D.playClip(u,{rate:1}))break;await new Promise(r=>setTimeout(r,250))}return}}}catch{}
  if(run===spellRun)say(spell(w));
}
/* letters read together: a recorded clip with the sound alone, then the example word(s) (audio/abc/combo-*.mp3,
   made with Piper thorsten-high); the device voice reads the word if the clip cannot play */
const sayCombo=async(clip,ex)=>{try{if(await D.playClip(`audio/abc/combo-${clip}.mp3`,{rate:1}))return}catch{}say(ex.split(' · ')[0])};
/* the example word with the letters that are read together in bold */
const markCombo=(c,ex)=>{const keys=c.split(' · ').sort((a,b)=>b.length-a.length);const re=new RegExp('('+keys.join('|')+')','i');
  return h('span',{class:'de',lang:'de',dir:'ltr'},...ex.split(' · ').flatMap((w,i)=>{const m=w.match(re);const parts=m?[w.slice(0,m.index),h('b',{class:'abc-hl',text:m[0]}),w.slice(m.index+m[0].length)]:[w];return i?[' · ',...parts]:parts}))};
const playBtn=(get,text='استمعي')=>h('button',{class:'mini abc-play',type:'button',text,onclick:()=>saySpelled(get())});

function saveEx(n,score){
  const s=st();s.ex[n]=Math.max(s.ex[n]||0,score);
  const was=s.done;s.done=[1,2,3].every(k=>s.ex[k]!=null)&&[1,2,3].reduce((a,k)=>a+s.ex[k],0)/3>=60;store.set(K,s);
  if(s.done&&!was){D.act&&D.act('path');D.gainXP&&D.gainXP(10);toast('✓ أكملتِ «البداية: الأبجدية»')}
  D.emit&&D.emit();
}

/* a small quiz shell: items → render(q, onAnswer) one at a time, then the score */
function quiz(box,n,items,render){
  let i=0,ok=0;
  const step=()=>{
    if(i>=items.length){const sc=Math.round(ok/items.length*100);saveEx(n,sc);
      box.replaceChildren(h('p',{class:'abc-res',text:`${ok} من ${items.length} صحيحة`}),h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:'أعيدي التمرين',onclick:()=>quiz(box,n,shuffle(items),render)})));return}
    const q=h('div',{class:'abc-q'});box.replaceChildren(h('p',{class:'why',text:`${i+1} / ${items.length}`}),q);
    /* right: on by itself; wrong: fix(then) has her give the right answer first, then on */
    render(q,items[i],(right,fix)=>{if(right)ok++;q.append(h('p',{class:right?'ok':'bad',text:right?'صحيح':'ليس تماماً'}));
      const on=()=>D.autoNext(q,()=>{i++;step()},{delay:right?900:700,label:i+1<items.length?'التالي':'النتيجة'});
      if(right||!fix)on();else fix(on)});
  };
  step();
}
function ex1(box){ // hear a letter name → choose the letter
  const items=shuffle(ABC).slice(0,8).map(x=>{const g=CONFUSE.find(c=>c.includes(x.l))||[];const pool=[...shuffle(g.filter(l=>l!==x.l)),...shuffle(ABC.map(y=>y.l).filter(l=>l!==x.l&&!g.includes(l)))].slice(0,3);return{x,opts:shuffle([x.l,...pool])}});
  quiz(box,1,items,(q,it,done)=>{let answered=false;
    q.append(h('p',{text:'اسمعي اسم الحرف واختاريه:'}),h('button',{class:'mini abc-play spk',type:'button',text:'استمعي للحرف',onclick:()=>sayL(it.x)}),
      h('div',{class:'abc-opts'},it.opts.map(l=>h('button',{class:'opt de',type:'button',text:l,onclick:ev=>{if(answered)return;answered=true;const r=l===it.x.l;ev.currentTarget.classList.add(r?'right':'wrong');
        const rb=[...q.querySelectorAll('.opt')].find(o=>o.textContent===it.x.l);if(!r)rb.classList.add('right');done(r,then=>D.fixChoice(rb.parentNode,rb,then))}}))));
    sayL(it.x);
  });
}
function typed(q,prompt,get,check,show,done){
  const inp=h('input',{type:'text',dir:'ltr',lang:'de',autocomplete:'off',autocapitalize:'characters',spellcheck:'false'});
  const b=h('button',{class:'btn abc-check',type:'button',text:'تحقّقي',onclick:()=>{if(b.disabled)return;const v=inp.value.trim();if(!v)return;b.disabled=true;inp.disabled=true;const r=check(v);if(!r)q.append(h('p',{class:'why'},h('span',{text:'الصحيح: '}),de('b',show())));done(r,then=>D.fixTyped(q.lastElementChild,check,then))}});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')b.click()});
  q.append(h('p',{text:prompt}),playBtn(get),inp,b);setTimeout(()=>inp.focus(),30);saySpelled(get());
}
function ex2(box){ // letter dictation: abbreviations she will meet
  quiz(box,2,shuffle(ABBR).slice(0,5),(q,a,done)=>typed(q,'اسمعي الحروف واكتبيها:',()=>a[0],v=>v.replace(/[\s.\-]/g,'').toUpperCase()===a[0],
    ()=>a[0]+' — '+(arUI()?a[1]:a[2]),(r,fix)=>{q.append(h('p',{class:'why'},de('b',a[0]),' = '+(arUI()?a[1]:a[2])));done(r,fix&&(then=>D.fixTyped(q.lastElementChild,v=>v.replace(/[\s.\-]/g,'').toUpperCase()===a[0],then)))}));
}
function ex3(box){ // Buchstabieren: her own name, then spelled surnames
  const nm=D.nameLat&&D.nameLat();
  const own=nm?h('div',{class:'abc-name card'},h('p',{style:'margin:0 0 4px',text:'هكذا تتهجّين اسمكِ:'}),de('p',nm,'abc-word'),de('p',spellShown(nm),'abc-spelled'),playBtn(()=>nm,'استمعي')):null;
  const tip=h('p',{class:'why'},h('span',{text:'في الهاتف أو في الدائرة يسألونكِ: '}),de('b','Können Sie das bitte buchstabieren?'));
  const qbox=h('div');box.replaceChildren(...[own,tip,qbox].filter(Boolean));
  quiz(qbox,3,shuffle(SURNAMES).slice(0,4),(q,w,done)=>typed(q,'اسمعي التهجئة واكتبي الاسم:',()=>w,v=>v.toLowerCase()===w.toLowerCase()||v.toLowerCase()===w.toLowerCase().replace('ß','ss'),()=>w,done));
}

D.alphabetOpen=(area,{back}={})=>{
  D.activityStart&&D.activityStart(area.closest('section')&&area.closest('section').id.replace('v-',''),'الأبجدية');
  const s=st();const exBox=h('div',{class:'abc-ex'});
  const exBtn=(n,t)=>h('button',{class:'btn'+(s.ex[n]!=null?' ghost':''),type:'button','data-ex':String(n),text:t+(s.ex[n]!=null?` ✓ ${s.ex[n]}%`:''),onclick:()=>[null,ex1,ex2,ex3][n](exBox)});
  const card=x=>h('button',{type:'button',class:'abc-l',title:x.name,onclick:()=>sayL(x)},
    h('span',{class:'abc-big de',text:x.l===x.l.toLowerCase()?x.l:x.l+' '+x.l.toLowerCase()}),de('span',x.name,'abc-nm'),arUI()?h('span',{class:'abc-ar',text:x.ar}):null,
    h('span',{class:'abc-ex1'},de('span',x.ex),' ',h('small',{text:arUI()?x.exAr:x.exEn})),arUI()&&x.note?h('small',{class:'abc-note',text:x.note}):null);
  area.replaceChildren(h('div',{class:'abc lesson'},
    back?h('button',{class:'mini',type:'button',text:back.text||'رجوع',onclick:back.fn}):null,
    h('h2',{text:'البداية: الأبجدية الألمانية'}),
    h('p',{class:'why',text:'اضغطي على أي حرف لتسمعي اسمه. الأبجدية 26 حرفاً، ومعها Ä وÖ وÜ وß.'}),
    (()=>{const w=h('p',{class:'tip',hidden:true,role:'note',text:D.NO_DE_VOICE});D.noGermanVoice&&D.noGermanVoice().then(n=>{w.hidden=!n});return w})(),
    h('div',{class:'abc-grid'},ABC.map(card)),
    h('p',{class:'abc-cap'},h('span',{text:'في الألمانية تبدأ كل الأسماء بحرف كبير: '}),de('b','das Haus, die Frau, der Tisch')),
    h('h3',{text:'حروف تُقرأ معاً'}),
    h('p',{class:'hint',text:'اضغطي على البطاقة: تسمعين الصوت وحده مرتين، ثم في الكلمة.'}),
    h('div',{class:'abc-combos'},COMBOS.map(([c,ar,ex,exAr,exEn,clip])=>h('button',{type:'button',class:'abc-c',onclick:()=>sayCombo(clip,ex)},de('b',c),arUI()?h('span',{text:ar}):null,
      h('span',{class:'abc-ex1'},markCombo(c,ex),' ',h('small',{text:arUI()?exAr:exEn}))))),
    h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:'تدرّبي على الأصوات الصعبة في صفحة النطق',onclick:()=>D.show('pron')})),
    h('h3',{text:'تمارين'}),
    h('div',{class:'acts'},exBtn(1,'اسمعي واختاري الحرف'),exBtn(2,'إملاء الحروف'),exBtn(3,'التهجئة')),
    exBox));
  area.scrollIntoView&&area.scrollIntoView({block:'start'});
};
})();
