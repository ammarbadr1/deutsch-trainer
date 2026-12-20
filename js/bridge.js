/* bridge.js — جسر اللغات (Multilingual Thinking).
   1) compare any expression across Arabic / German / English: literal trap, natural German, culture, thinking pattern
   2) library of expressions that must not be translated literally (bridge-data.js)
   3) "think in German": progressive tasks that fade Arabic support (trap, define, monologue, reformulate) + Denk-Index */
(()=>{
'use strict';
const D=window.DT,{$,h,de,store,norm,toast,LV,S,shuffle}=D;
const KEY='dt_bridge_v1';
const st=()=>store.get(KEY,{log:[],seen:{}});
const put=x=>store.set(KEY,x);
const lvl=()=>D.skillLevel?D.skillLevel('speak'):(D.P().level||'A2');
const NL=()=>D.nativeName?D.nativeName():'Arabisch';const isAr=()=>!D.native||D.native()==='ar';
const ausNL=()=>({Arabisch:'aus dem Arabischen',Englisch:'aus dem Englischen'})[NL()]||'aus der Muttersprache';
const lvIdx=()=>Math.max(0,LV.indexOf(lvl()));

/* ---------- Denk-Index (thinking in German) ---------- */
D.thinkLog=(ok,help,mode)=>{const x=st();x.log.push({t:Date.now(),ok:!!ok,help:!!help,mode});if(x.log.length>200)x.log=x.log.slice(-200);put(x)};
function thinkIndex(){const L=st().log.slice(-40);if(L.length<3)return null;const v=L.reduce((a,e)=>a+(e.ok?(e.help?.5:1):0),0)/L.length;const noHelp=L.filter(e=>!e.help).length/L.length;return{v:Math.round(v*100),noHelp:Math.round(noHelp*100),n:L.length}}
D.thinkIndex=thinkIndex;
function aidLevel(){const p=S.prefs.bridgeAid;if(p&&p!=='auto')return p;const t=thinkIndex();if(lvIdx()<=1||!t||t.v<45)return'full';return t.v<75||lvIdx()<3?'partial':'de'}
const AID_AR={full:'العربية ظاهرة دائماً',partial:'العربية عند الطلب للتعليمات',de:'بالألمانية فقط (العربية عند الطلب)'};
function instr(deT,arT){
  const a=aidLevel();const arEl=h('p',{class:'why',style:'margin:2px 0 0',text:arT});const box=h('div',{class:'instr'},de('p',deT,'it'));
  if(a==='full')box.append(arEl);else{const b=h('button',{class:'mini',type:'button',text:'بالعربية',onclick:()=>{b.replaceWith(arEl)}});box.append(b)}
  return box;
}

/* ---------- German input with mic ---------- */
D.deInput=({rows=3,label='نصّكِ بالألمانية',placeholder=''}={})=>{
  const ta=h('textarea',{class:'de',dir:'ltr',lang:'de',rows:String(rows),spellcheck:'false',autocomplete:'off',autocorrect:'off','aria-label':label,placeholder});
  const wrap=h('div',{class:'deinput'},ta);
  if(D.makeListener){const mic=h('button',{class:'mini',type:'button',text:'تكلّمي'});let base='';
    const L=D.makeListener({onText:t=>{ta.value=(base+' '+t).trim()},onState:on=>{mic.textContent=on?'إيقاف':'تكلّمي';mic.classList.toggle('on',on)},onDenied:()=>toast('اسمحي باستخدام الميكروفون')});
    if(L.supported){mic.addEventListener('click',()=>{if(L.active)L.stop();else{base=ta.value;wrap.usedMic=true;L.start()}});wrap.append(mic)}
    wrap.stop=()=>L.active&&L.stop()}
  wrap.ta=ta;return wrap;
};

/* ---------- one-at-a-time multiple choice with instant feedback ---------- */
function mcRun(box,items,{onDone,mode}){
  let i=0,ok=0;
  const step=()=>{
    if(i>=items.length){box.replaceChildren(h('div',{class:'lvlhero'},h('div',{class:'lv',text:`${ok}/${items.length}`}),h('div',{},h('p',{style:'font-weight:700',text:ok===items.length?'ممتاز! تفكيركِ ألماني':'انتهت الجولة'}),h('p',{style:'opacity:.85',text:'الأخطاء هنا تكشف أين يتدخّل التفكير العربي. كرّري الجولة بعد أيام.'}))));onDone&&onDone(Math.round(ok/items.length*100));return}
    const q=items[i];const opts=shuffle(q.opts.map((o,k)=>({...o,k})));let done=false;
    const ex=h('div');
    const card=h('div',{class:'q'},h('p',{class:'why',style:'margin:0',text:`${i+1} / ${items.length}`}),q.instr||null,q.qLang==='de'?de('p',q.q,'qt'):h('p',{class:'qt',text:q.q}),
      h('div',{class:'opts2'},opts.map(o=>{const b=h('button',{type:'button',class:'opt'+(o.lang==='de'?' de':''),lang:o.lang==='de'?'de':null,dir:o.lang==='de'?'ltr':null,text:o.t,onclick:()=>{if(done)return;done=true;const right=o.k===q.ans;if(right)ok++;
        b.classList.add(right?'right':'wrong');const rb=[...b.parentNode.children].find((c,j)=>opts[j].k===q.ans);
        mode&&D.thinkLog(right,false,mode);
        ex.append(q.why?h('p',{class:'ex',text:(right?'✓ ':'✗ ')+q.why}):null,q.say?h('div',{class:'acts'},D.sayBtn(q.say)):null);
        /* right: on by itself (longer when there is an explanation to read); wrong: she taps the right one, then on */
        const on=d=>D.autoNext(card,()=>{i++;step()},{delay:d,label:i+1<items.length?'التالي':'النتيجة'});
        if(right)on(q.why?2200:900);else D.fixChoice(b.parentNode,rb,()=>on(q.why?1800:700));
      }});return b})),ex);
    box.replaceChildren(card);
  };
  step();
}

/* =================== view =================== */
let area=null,tab='compare';
D.bridgeShow=sub=>{area=$('#br-area');if(sub)tab=sub;for(const b of document.querySelectorAll('#v-bridge [data-b]'))b.setAttribute('aria-pressed',String(b.dataset.b===tab));({compare:compareView,lib:libView,think:thinkView})[tab]()};
document.addEventListener('click',e=>{const b=e.target.closest('#v-bridge [data-b]');if(b)D.bridgeShow(b.dataset.b)});
D.bridgeCompare=text=>{D.show('bridge','compare');compareView(text)};
D.bridgeShowShared=x=>{D.show('bridge','compare');area.append(D.sharedBadge(x.data),compareCard(x.title||x.key,x.data));area.lastChild.scrollIntoView({block:'start'})};

/* ---------- 1) compare ---------- */
const EX_CHIPS=['على راسي','خلّيها علينا','الله يرحم والديك','Ich habe keinen Bock','Feierabend','I miss you'];
function compareView(pre){
  const inp=h('textarea',{rows:'2',dir:'auto','aria-label':'عبارة بالعربية أو الألمانية أو الإنجليزية',placeholder:'اكتبي عبارة بالعربية أو الألمانية أو الإنجليزية: «على راسي»، «Feierabend»، «I miss you» …'});
  const ctx=h('input',{type:'text',dir:'auto','aria-label':'الموقف (اختياري)',placeholder:'الموقف (اختياري): مع مديري، رسالة لصديقة…'});
  const out=h('div');
  const go=h('button',{class:'btn',type:'button',text:'اعبري الجسر',onclick:()=>run()});
  async function run(){const q=inp.value.trim();if(!q){inp.focus();return}if(!S.key){toast(D.failMsg({code:'no_key'}));return}
    go.disabled=true;out.replaceChildren(h('div',{class:'typing',text:'أقارن بين اللغات…'}));
    const personal=!!ctx.value.trim();
    const gen=shared=>D.ask(`${D.personaFor(shared)} Du bist eine Sprachbrücke zwischen ${NL()}, Deutsch und Englisch für Niveau ${lvl()}. Eingabe: """${q}"""${ctx.value.trim()?` Situation: ${ctx.value.trim()}`:''}
Erkläre nicht nur die Übersetzung, sondern das Denken dahinter. Gib NUR JSON:
{"input_lang":"ar|de|en","literal":"wörtliche Übersetzung (Eingabe in ${NL()}/Englisch → wörtlich ins Deutsche; deutsche Eingabe → wörtlich ins ${NL()})","literal_ok":false,"why_literal_ar":"warum die wörtliche Übersetzung nicht funktioniert oder seltsam klingt (1–2 Sätze); leer wenn sie funktioniert","natural":[{"de":"natürlicher deutscher Ausdruck","register":"neutral|formell|umgangssprachlich|herzlich","when_ar":"wann man ihn benutzt"}],"arabic":${isAr()?'{"fusha":"","dialect":"levantinisch/syrisch, falls passend"}':`{"fusha":"Entsprechung auf ${NL()}","dialect":""}`},"english":"","compare_ar":"welches Bild oder Konzept benutzt jede der drei Sprachen (2–3 Sätze)","culture_ar":"kultureller Unterschied, sonst leer","think_ar":"wie man auf Deutsch über diese Situation denkt – ein Denkmuster, das sie übernehmen kann","examples":[{"de":"","ar":""}],"practice":{"situation_ar":"kleine Situation, in der sie den Ausdruck benutzen soll","answer_de":"mögliche Antwort"}}
natural: 1–4 Einträge, vom häufigsten zum seltensten; examples: 2–3 auf Niveau ${lvl()}.`,{temp:.4,neutral:shared});
    try{const r=D.shared?await D.shared.cached('bridge',norm(q),lvl(),gen,{title:q,personal}):await gen(false);
      out.replaceChildren(D.sharedBadge?D.sharedBadge(r):null,compareCard(q,r));
    }catch(e){out.replaceChildren(h('div',{class:'empty',text:D.failMsg(e)}))}finally{go.disabled=false}}
  area.replaceChildren(h('div',{class:'task-card'},h('h3',{text:'جسر بين اللغات'}),h('p',{style:'margin:0',text:'لا نكتفي بالترجمة الحرفية: نرى كيف تعبّر كل لغة عن الفكرة نفسها، ولماذا تفشل الترجمة كلمة بكلمة، وكيف يفكّر الألماني في الموقف.'})),
    inp,ctx,h('div',{class:'chips'},EX_CHIPS.map(c=>h('button',{class:'chip',type:'button',text:c,onclick:ev=>{inp.value=ev.currentTarget.textContent;run()}}))),h('div',{class:'acts'},go),out,todayCard());
  if(pre){inp.value=pre;run()}
}
const REG_AR={neutral:'محايد',formell:'رسمي',umgangssprachlich:'عامّي',herzlich:'ودود'};
function compareCard(q,r){
  const nat=r.natural||[];
  const tri=h('div',{class:'tri'},
    h('div',{class:'trow'},h('b',{text:'العربية'}),h('div',{},r.arabic&&r.arabic.fusha?h('div',{text:r.arabic.fusha}):null,r.arabic&&r.arabic.dialect&&r.arabic.dialect!==r.arabic.fusha?h('div',{class:'why',style:'margin:0',text:'بالعامية: '+r.arabic.dialect}):null)),
    h('div',{class:'trow'},h('b',{text:'Deutsch'}),nat[0]?de('div',nat[0].de,'big'):h('div',{text:'—'})),
    r.english?h('div',{class:'trow'},h('b',{text:'English'}),h('div',{dir:'ltr',lang:'en',style:'text-align:left',text:r.english})):null);
  const lit=r.literal?h('div',{class:'litbox'+(r.literal_ok?' ok':'')},h('span',{class:'tag',text:r.literal_ok?'الترجمة الحرفية تنجح هنا ✓':'حرفياً ✗'}),r.input_lang==='de'?h('span',{class:'lit',text:r.literal}):de('span',r.literal,'lit'),r.why_literal_ar?h('p',{class:'why',style:'margin:4px 0 0',text:r.why_literal_ar}):null):null;
  const sec=(t,x)=>x?h('div',{class:'bsec'},h('h4',{text:t}),h('p',{text:x})):null;
  const card=h('div',{class:'bridge'},tri,lit,
    nat.length?h('div',{class:'bsec'},h('h4',{text:'كيف يقولها الألمان'}),h('div',{class:'natlist'},nat.map(n=>h('div',{class:'nat'},h('div',{class:'acts',style:'margin:0;align-items:baseline'},de('b',n.de),n.register?h('span',{class:'badge',text:REG_AR[n.register]||n.register}):null,D.sayBtn(n.de),addBtn(n.de,(r.arabic&&(r.arabic.fusha||r.arabic.dialect))||q)),n.when_ar?h('p',{class:'why',style:'margin:2px 0 0',text:n.when_ar}):null)))):null,
    sec('مقارنة اللغات',r.compare_ar),sec('الفرق الثقافي',r.culture_ar),
    r.think_ar?h('div',{class:'bsec think'},h('h4',{text:'فكّري بالألمانية'}),h('p',{text:r.think_ar})):null,
    (r.examples||[]).length?h('div',{class:'bsec'},h('h4',{text:'أمثلة'}),(r.examples||[]).map(x=>h('div',{class:'exm'},h('div',{},de('div',x.de),h('div',{class:'why',style:'margin:0',text:x.ar||''})),D.sayBtn(x.de)))):null,
    r.practice&&r.practice.situation_ar?practiceBox(q,r):null);
  return card;
}
function addBtn(deT,ar){const saved=S.words.has('w'+D.hid(norm(deT)));return saved?h('span',{class:'badge m',text:'في كلماتي'}):h('button',{class:'mini',type:'button',text:'+ كلماتي',onclick:ev=>{D.addWord({de:deT,ar:String(ar).slice(0,80)});ev.currentTarget.replaceWith(h('span',{class:'badge m',text:'أُضيفت ✓'}))}})}
function practiceBox(q,r){
  const inp=D.deInput({rows:2});const res=h('div');
  const b=h('button',{class:'btn',type:'button',text:'تحقّقي',onclick:async()=>{const t=inp.ta.value.trim();if(!t)return;inp.stop&&inp.stop();b.disabled=true;
    try{const x=await D.ask(`${D.persona()} Situation: ${r.practice.situation_ar}. Zielausdruck: ${(r.natural||[]).map(n=>n.de).join(' / ')}. Ihre Antwort: """${t}""". Bewerte, ob das natürlich deutsch ist oder wörtlich aus dem Arabischen gedacht. Gib NUR JSON: {${D.CORR_SCHEMA},"corrected":"","natural":true,"literal_transfer":false,"feedback_ar":"1–2 Sätze"} ${D.BETTER_RULE}`,{temp:.2});
      const{card,cs}=D.fixCard(x,{pron:false});cs.forEach(c=>D.addMistake(c));res.replaceChildren(card,x.feedback_ar?h('p',{class:'tip',text:x.feedback_ar}):null);
      D.thinkLog(x.natural&&!x.literal_transfer,false,'compare');D.memUsage&&D.memUsage(t,cs);D.act&&D.act('write');
    }catch(e){toast(D.failMsg(e))}finally{b.disabled=false}}});
  return h('div',{class:'bsec'},h('h4',{text:'جرّبي بنفسكِ'}),h('p',{text:r.practice.situation_ar}),inp,h('div',{class:'acts'},b,h('button',{class:'mini',type:'button',text:'جواب ممكن',onclick:ev=>ev.currentTarget.replaceWith(de('span',r.practice.answer_de,'why'))})),res);
}
function todayCard(){
  const x=st();const L=D.BRIDGE.L;const pool=L.filter(i=>!x.seen[i.id]&&LV.indexOf(i.lv)<=lvIdx()+1&&(isAr()||!['ar2de','think'].includes(i.cat)));const it=(pool.length?pool:L)[Math.floor(Date.now()/864e5)%(pool.length||L.length)];
  return h('div',{},h('h3',{text:'جسر اليوم',style:'margin:18px 0 6px'}),itemCard(it,true));
}

/* ---------- 2) library ---------- */
let libCat='all';
function itemCard(it,open){
  const C=D.BRIDGE.CATS;
  const head=it.tl==='de'?de('b',it.t):h('b',{text:it.t});
  const body=h('div',{class:'bbody'},
    it.lit?h('div',{class:'litbox'},h('span',{class:'tag',text:it.cat==='en'?'الفخّ الإنجليزي ✗':'حرفياً ✗'}),it.tl==='de'||it.cat==='en'?h('span',{class:'lit',dir:it.cat==='en'?'ltr':null,text:it.lit}):de('span',it.lit,'lit')):null,
    it.mean?h('p',{style:'margin:6px 0 0'},h('b',{text:'المعنى: '}),it.mean):null,
    it.ar&&isAr()?h('p',{style:'margin:4px 0 0'},h('b',{text:'بالعربية: '}),it.ar):null,
    it.en&&it.cat!=='en'?h('p',{style:'margin:4px 0 0'},h('b',{text:'بالإنجليزية: '}),h('span',{dir:'ltr',lang:'en',text:it.en})):null,
    (it.de||[]).length?h('div',{class:'natlist',style:'margin-top:6px'},it.de.map(x=>h('div',{class:'nat acts',style:'margin:0;align-items:baseline'},de('span',x),D.sayBtn(x.replace(/\(.*?\)/g,''))))):null,
    h('p',{class:'bnote',text:it.note}),
    it.ex?h('div',{class:'exm'},de('div',it.ex),D.sayBtn(it.ex)):null,
    h('div',{class:'acts'},addBtn(it.tl==='de'?it.t:(it.de||[])[0]||it.t,it.tl==='de'?(it.mean||it.note.slice(0,60)):it.t.split('←')[0].trim()),S.key?h('button',{class:'mini',type:'button',text:'تعمّقي أكثر',onclick:()=>D.bridgeCompare(it.tl==='de'?it.t:it.t.split('←')[0].trim())}):null));
  const d=h('details',{class:'bitem',open:open?'':null},h('summary',{},head,h('span',{class:'badge de',text:it.lv}),h('span',{class:'why',style:'margin:0',text:C[it.cat]})),body);
  d.addEventListener('toggle',()=>{if(d.open){const x=st();if(!x.seen[it.id]){x.seen[it.id]=Date.now();put(x)}}});
  return d;
}
function libView(){
  const C=D.BRIDGE.CATS;const q=h('input',{type:'search',dir:'auto',placeholder:'ابحثي: Feierabend، معلش، Gift…','aria-label':'بحث'});const list=h('div',{class:'blist'});
  const render=()=>{const s=norm(q.value);const items=D.BRIDGE.L.filter(i=>(isAr()||!['ar2de','think'].includes(i.cat))&&(libCat==='all'||i.cat===libCat)&&(!s||norm([i.t,i.mean,i.ar,i.note,(i.de||[]).join(' '),i.lit].join(' ')).includes(s)));
    const seen=st().seen;list.replaceChildren(...items.map(i=>{const c=itemCard(i,false);if(seen[i.id])c.classList.add('seen');return c}),items.length?null:h('div',{class:'empty',text:'لا نتائج. جرّبي «قارني» لأي عبارة.'}))};
  q.addEventListener('input',render);
  const chips=h('div',{class:'chips'},[['all','الكل'],...Object.entries(C).filter(([k])=>isAr()||!['ar2de','think'].includes(k))].map(([k,t])=>h('button',{class:'chip',type:'button','aria-pressed':String(libCat===k),text:t,onclick:ev=>{libCat=k;[...ev.currentTarget.parentNode.children].forEach(c=>c.setAttribute('aria-pressed',String(c===ev.currentTarget)));render()}})));
  const seenN=Object.keys(st().seen).length;
  area.replaceChildren(h('div',{class:'skillstat',text:`اكتشفتِ ${seenN} من ${D.BRIDGE.L.length}`}),q,chips,h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:'اختبري نفسكِ',onclick:()=>libQuiz()})),list);
  render();
}
function libQuiz(){
  const L=D.BRIDGE.L.filter(i=>(libCat==='all'||i.cat===libCat)&&i.cat!=='culture'&&(isAr()||!['ar2de','think'].includes(i.cat)));const pool=shuffle(L).slice(0,8);if(pool.length<3){toast('اختاري فئة فيها عناصر أكثر');return}
  const items=pool.map(it=>{
    const others=shuffle(D.BRIDGE.L.filter(o=>o.id!==it.id&&o.cat===it.cat));
    if(it.cat==='idiom'||it.cat==='en')return{q:it.t,qLang:'de',instr:h('p',{class:'why',style:'margin:2px 0',text:it.cat==='en'?'ماذا تعني بالألمانية؟ انتبهي للفخّ الإنجليزي':'ماذا تعني هذه العبارة؟'}),opts:[{t:it.mean},...others.slice(0,2).map(o=>({t:o.mean}))],ans:0,why:it.note,say:it.ex};
    return{q:it.t.split('←')[0].trim(),qLang:'ar',instr:h('p',{class:'why',style:'margin:2px 0',text:'كيف يقولها الألماني فعلاً؟'}),opts:[{t:it.de[0].replace(/\(.*?\)/g,'').trim(),lang:'de'},{t:it.lit,lang:'de'},{t:(others[0].de||[])[0].replace(/\(.*?\)/g,'').trim(),lang:'de'}],ans:0,why:it.note,say:it.de[0].replace(/\(.*?\)/g,'')};
  });
  const box=h('div');area.replaceChildren(h('button',{class:'mini',type:'button',text:'← المكتبة',onclick:libView}),box);
  mcRun(box,items,{mode:'lib',onDone:sc=>{D.gainXP&&D.gainXP(Math.round(sc/10));D.act&&D.act('read')}});
}

/* ---------- 3) think in German ---------- */
const MODES=[
  {id:'trap',t:'فخّ الترجمة الحرفية',d:'جملة عربية وثلاث ترجمات: أيّها يقولها الألمان فعلاً؟'},
  {id:'reform',t:'من «ألمانية عربية» إلى ألمانية حقيقية',d:'جمل كتبها شخص يفكّر بالعربية. أعيدي صياغتها كما يقولها الألمان.'},
  {id:'define',t:'خمّني من التعريف',d:'تعريف بالألمانية فقط، وعليكِ إيجاد الكلمة دون المرور بالعربية.'},
  {id:'monolog',t:'مونولوج داخلي',d:'سؤال بالألمانية عن حياتكِ الآن. أجيبي بالألمانية كتابةً أو كلاماً، ونكشف أين تسلّل التفكير العربي.'}
];
function thinkView(){
  const t=thinkIndex();const a=aidLevel();
  const sel=h('select',{'aria-label':'مستوى المساعدة العربية'},[['auto','تلقائي'],['full','العربية ظاهرة دائماً'],['partial','العربية عند الطلب للتعليمات'],['de','بالألمانية فقط']].map(([v,x])=>h('option',{value:v,text:x})));
  sel.value=S.prefs.bridgeAid||'auto';sel.addEventListener('change',()=>{D.savePrefs({bridgeAid:sel.value});thinkView()});
  area.replaceChildren(
    h('div',{class:'lvlhero'},h('div',{class:'lv',text:t?t.v+'%':'—'}),h('div',{style:'flex:1;min-width:200px'},h('p',{style:'font-weight:700;font-size:18px',text:'مؤشر التفكير بالألمانية'}),
      h('p',{style:'opacity:.85',text:t?`يقيس مدى استخدامكِ للألمانية دون المرور بالعربية في آخر ${D.n(t.n,'tamrin')}: إجابات صحيحة دون مساعدة عربية (${t.noHelp}% بلا مساعدة).`:'يبدأ بعد ثلاثة تمارين. يقيس قدرتكِ على الفهم والتعبير بالألمانية مباشرة، دون ترجمة في رأسكِ.'}))),
    h('div',{class:'acts',style:'align-items:center'},h('span',{class:'why',style:'margin:0',text:'المساعدة العربية الآن: '+AID_AR[a]}),sel),
    h('p',{class:'hint',text:'كلما تحسّن المؤشر، تقلّ العربية في التعليمات تلقائياً، لتنتقلي تدريجياً إلى التفكير بالألمانية.'}),
    h('div',{class:'weak'},MODES.map(m=>h('div',{class:'wk'},h('b',{text:m.t}),h('p',{class:'why',style:'margin:4px 0',text:m.d}),h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'ابدئي',onclick:()=>RUN[m.id]()}))))));
}
const back=()=>h('button',{class:'mini',type:'button',text:'← فكّري بالألمانية',onclick:thinkView});
const need=()=>{if(!S.key){toast(D.failMsg({code:'no_key'}));return false}return true};

/* reviewed bank (js/bridge-bank.js) for Arabic speakers: items of her level and the one below, unseen first;
   Gemini writes a round only when the bank has no unseen ones left for her */
const BSEEN='dt_bridge_bank_seen_v1';
function bankSet(list,n){
  if(!isAr()||!Array.isArray(list)||!list.length)return null;
  const i=lvIdx(),seen=store.get(BSEEN,[]);
  const fit=list.filter(x=>{const k=LV.indexOf(x.lv);return k>=0&&k<=i&&k>=i-1});
  const fresh=shuffle(fit.filter(x=>!seen.includes(x.id)));
  if(fresh.length<n&&S.key||fit.length<n)return null;
  const pick=[...fresh,...shuffle(fit.filter(x=>seen.includes(x.id)))].slice(0,n);
  store.set(BSEEN,[...seen.filter(id=>!pick.some(x=>x.id===id)),...pick.map(x=>x.id)].slice(-400));
  return pick;
}
async function trapMode(){
  const box=h('div');area.replaceChildren(back(),box);
  let items=null;
  const bk=bankSet(D.BRIDGE.TRAPS,6);
  if(bk)items=bk.map(x=>({q:x.ar,qLang:'ar',opts:[{t:x.natural,lang:'de'},{t:x.literal,lang:'de'},{t:x.other||'—',lang:'de'}],ans:0,why:x.why_ar,say:x.natural}));
  if(!items&&S.key){box.replaceChildren(h('div',{class:'typing',text:'أجهّز الجمل…'}));
    try{const r=await D.ask(`${D.persona()} Erstelle 6 Aufgaben gegen "Denken in der Muttersprache (${NL()})", Niveau ${lvl()}. Jede Aufgabe: ein Alltagssatz auf ${NL()}${isAr()?' (levantinisch oder Hocharabisch)':''} und drei deutsche Varianten: "natural" (was Deutsche wirklich sagen), "literal" (eine typische wörtliche Übersetzung, die Muttersprachler von ${NL()} wirklich bilden – Lehnübersetzung oder arabische Struktur), "other" (eine andere unpassende Variante). Wähle verschiedene Bereiche: Gefühle, Höflichkeit, Zeit, Wohnen, Arbeit, Einkaufen. Gib NUR JSON: {"items":[{"ar":"","natural":"","literal":"","other":"","why_ar":"warum Deutsche es so sagen (1 Satz)"}]}`,{temp:.9});
      items=(r.items||[]).filter(x=>x.ar&&x.natural&&x.literal).map(x=>({q:x.ar,qLang:'ar',opts:[{t:x.natural,lang:'de'},{t:x.literal,lang:'de'},{t:x.other||'—',lang:'de'}],ans:0,why:x.why_ar,say:x.natural}))}
    catch(e){toast(D.failMsg(e))}}
  if((!items||!items.length)&&isAr()){const pool=shuffle(D.BRIDGE.L.filter(i=>(i.cat==='think'||i.cat==='ar2de')&&i.lit)).slice(0,6);
    items=pool.map(it=>{const o=shuffle(D.BRIDGE.L.filter(x=>x.id!==it.id&&x.de&&x.cat===it.cat))[0];const c=s=>s.replace(/\(.*?\)/g,'').trim();return{q:it.t.split('←')[0].trim(),qLang:'ar',opts:[{t:c(it.de[0]),lang:'de'},{t:it.lit,lang:'de'},{t:c(o.de[0]),lang:'de'}],ans:0,why:it.note,say:c(it.de[0])}})}
  if(!items||!items.length){box.replaceChildren(h('div',{class:'empty',text:D.failMsg({code:'no_key'})}));return}
  items.forEach(x=>x.instr=instr('Welchen Satz würde eine Deutsche wirklich sagen?','أيّ جملة يقولها الألمان فعلاً؟'));
  mcRun(box,items,{mode:'trap',onDone:sc=>{D.gainXP&&D.gainXP(Math.round(sc/10))}});
}

async function reformMode(){
  if(!need())return;const box=h('div');area.replaceChildren(back(),box,h('div',{class:'typing',text:'أجهّز الجمل…'}));
  const bk=bankSet(D.BRIDGE.CALQUES,5);
  let r;try{r=bk?{items:bk.map(x=>({...x,natural_de:x.natural_de+((x.alt_de||[]).length?' / '+x.alt_de.join(' / '):'')}))}:await D.ask(`${D.persona()} Erstelle 5 deutsche Sätze auf Niveau ${lvl()}, wie sie Lernende mit Muttersprache ${NL()} typischerweise bilden: verständlich, aber wörtlich ${ausNL()} gedacht (Struktur der Muttersprache, Lehnübersetzung, Redewendung, falsche Verbwahl wie "Ich bin kalt", "Mein Alter ist 30", "Ich habe gesagt ihm die Wahrheit"). Jeweils verschiedene Phänomene. Gib NUR JSON: {"items":[{"calque_de":"","arabic_source":"der Gedanke dahinter auf ${NL()}","natural_de":"","why_ar":"1 Satz"}]}`,{temp:.9})}catch(e){box.nextSibling&&box.nextSibling.remove();box.replaceChildren(h('div',{class:'empty',text:D.failMsg(e)}));return}
  area.lastChild.remove();
  const items=(r.items||[]).filter(x=>x.calque_de&&x.natural_de);const ins=[];const helps=items.map(()=>false);
  box.append(instr('So denkt man auf Arabisch. Schreib die Sätze so, wie Deutsche sie sagen.','هكذا يفكّر من يترجم من العربية. أعيدي كتابة الجمل كما يقولها الألمان.'));
  items.forEach((x,i)=>{const inp=D.deInput({rows:1,label:'صياغتكِ'});ins.push(inp);
    const src=h('button',{class:'mini',type:'button',text:'الفكرة بالعربية',onclick:ev=>{helps[i]=true;ev.currentTarget.replaceWith(h('span',{class:'why',style:'margin:0',text:x.arabic_source}))}});
    box.append(h('div',{class:'q',id:'rf'+i},h('div',{class:'acts',style:'margin:0;align-items:baseline'},de('p',x.calque_de,'qt lit2'),src),inp))});
  const b=h('button',{class:'btn',type:'button',text:'تحقّقي',onclick:async()=>{
    const ans=ins.map(x=>x.ta.value.trim());if(ans.some(a=>!a)){toast('أعيدي صياغة كل الجمل');return}b.disabled=true;
    try{const v=await D.ask(`Bewerte Umformulierungen von Lehnübersetzungen. Für jeden Punkt: Ist ihre Version natürliches Deutsch (kleine Tippfehler zählen nicht)? Gib NUR JSON: {"results":[{"ok":true,"comment_ar":"kurz","better_de":"natürliche Version (ggf. ihre verbessert)"}]}\n${items.map((x,i)=>`${i+1}. Lehnübersetzung: ${x.calque_de} | Musterlösung: ${x.natural_de} | Ihre Version: ${ans[i]}`).join('\n')}`,{temp:0});
      let ok=0;(v.results||[]).forEach((res,i)=>{const it=items[i];if(!it)return;if(res.ok)ok++;D.thinkLog(res.ok,helps[i],'reform');
        $('#rf'+i).append(h('div',{class:'fix'+(res.ok?' good':'')},h('p',{style:'margin:0',text:(res.ok?'✓ ':'✗ ')+(res.comment_ar||'')}),h('div',{class:'acts',style:'margin:4px 0 0;align-items:baseline'},de('b',res.better_de||it.natural_de),D.sayBtn(res.better_de||it.natural_de)),h('p',{class:'why',style:'margin:2px 0 0',text:it.why_ar})))});
      b.replaceWith(h('div',{class:'acts'},h('p',{style:'font-weight:700;margin:0',text:`${ok} من ${items.length}`}),h('button',{class:'btn',type:'button',text:'جولة جديدة',onclick:reformMode})));
      D.addScore&&D.addScore('write',Math.round(ok/items.length*100),{lvl:lvl(),bridge:true});
    }catch(e){b.disabled=false;toast(D.failMsg(e))}}});
  box.append(b);
}

const lev=(a,b)=>{const m=a.length,n=b.length;const d=Array.from({length:m+1},(_,i)=>[i,...Array(n).fill(0)]);for(let j=1;j<=n;j++)d[0][j]=j;for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[m][n]};
const bare=s=>norm(s).replace(/^(der|die|das|sich|zu) /,'').replace(/[.!?,]/g,'').trim();
async function defineMode(){
  const box=h('div');area.replaceChildren(back(),box,h('div',{class:'typing',text:'أجهّز التعريفات…'}));
  const mine=shuffle([...S.words.values()].filter(w=>w.de&&w.de.split(' ').length<=3)).slice(0,6);
  let items=[];
  /* her own words, defined by the local dictionary; Gemini only fills up a round the dictionary cannot */
  for(const w of mine){const base=w.de.replace(/^(der|die|das) /,'');const e=(await D.dictLookup(base).catch(()=>[]))[0];const s=e&&(e.parts||[]).flatMap(p=>p.senses||[]).find(s=>s.de&&!norm(s.de).includes(norm(base)));
    if(s)items.push({word:w.de,def_de:s.de,gap_de:s.ex&&new RegExp(base,'i').test(s.ex)?s.ex.replace(new RegExp(base,'i'),'___'):'',ar:w.ar})}
  if(items.length<4&&S.key){try{const r=await D.ask(`Schreibe einfache deutsche Definitionen auf Niveau ${lvl()} (ohne das Wort selbst, ohne Wörter derselben Wortfamilie, ohne Übersetzung). ${mine.length?`Nimm diese Wörter: ${mine.map(w=>w.de).join(', ')}${mine.length<6?` und ergänze nützliche Wörter auf Niveau ${lvl()} bis 6`:''}.`:`Wähle 6 nützliche Alltagswörter auf Niveau ${lvl()}.`} Gib NUR JSON: {"items":[{"word":"Grundform, bei Nomen mit Artikel","def_de":"","gap_de":"Beispielsatz, in dem das Wort durch ___ ersetzt ist","ar":"arabische Bedeutung"}]}`,{temp:.5});const have=new Set(items.map(x=>bare(x.word)));items=[...items,...(r.items||[]).filter(x=>x.word&&x.def_de&&!have.has(bare(x.word)))].slice(0,6)}catch(e){toast(D.failMsg(e))}}
  area.lastChild.remove();
  if(!items.length){box.replaceChildren(h('div',{class:'empty',text:'أضيفي كلمات إلى بطاقاتكِ أو مفتاح Gemini أولاً.'}));return}
  let i=0,ok=0;
  const step=()=>{
    if(i>=items.length){box.replaceChildren(h('div',{class:'lvlhero'},h('div',{class:'lv',text:`${ok}/${items.length}`}),h('div',{},h('p',{style:'font-weight:700',text:'فكّرتِ بالألمانية مباشرة'}),h('p',{style:'opacity:.85',text:'كل كلمة وجدتِها من تعريف ألماني تُبني رابطاً مباشراً بين الفكرة والكلمة دون العربية.'}))),h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'جولة جديدة',onclick:defineMode})));D.gainXP&&D.gainXP(ok*2);return}
    const x=items[i];let help=false,hints=0,done=false;const inp=h('input',{class:'de',dir:'ltr',lang:'de',autocomplete:'off',spellcheck:'false','aria-label':'الكلمة'});const fb=h('div');
    const hintBox=h('div');
    const check=()=>{if(done)return;const a=bare(inp.value),w=bare(x.word);if(!a)return;const right=a===w||(w.length>5&&lev(a,w)<=1);
      if(!right&&hints<3){fb.replaceChildren(h('p',{class:'ex',text:'ليست هي. جرّبي مرة أخرى أو اطلبي تلميحاً.'}));return}
      done=true;if(right)ok++;D.thinkLog(right,help,'define');D.memUsage&&right&&D.memUsage(x.word,[]);
      fb.replaceChildren(h('div',{class:'fix'+(right?' good':'')},h('div',{class:'acts',style:'margin:0;align-items:baseline'},de('b',x.word),D.sayBtn(x.word),h('span',{class:'why',style:'margin:0',text:x.ar||''}))));
      const on=d=>D.autoNext(fb,()=>{i++;step()},{delay:d,label:i+1<items.length?'التالي':'النتيجة'});
      if(right)on(1200);else{inp.disabled=true;D.fixTyped(fb.lastElementChild,v=>bare(v)===bare(x.word),()=>on(700))}};
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')check()});
    const hint=h('button',{class:'mini',type:'button',text:'تلميح',onclick:()=>{hints++;
      if(hints===1&&x.gap_de)hintBox.append(de('p',x.gap_de,'why'));
      else if(hints<=2){const w=bare(x.word);hintBox.append(de('p',w[0].toUpperCase()+'…  ('+w.length+')','why'))}
      else{help=true;hintBox.append(h('p',{class:'why',text:'بالعربية: '+(x.ar||'—')}));hint.remove()}}});
    const give=h('button',{class:'mini',type:'button',text:'أظهري الكلمة',onclick:()=>{hints=3;help=true;inp.value='';check()}});
    box.replaceChildren(h('p',{class:'why',style:'margin:0',text:`${i+1} / ${items.length}`}),instr('Welches Wort ist das?','ما الكلمة؟ فكّري بالألمانية مباشرة'),
      h('div',{class:'task-card'},de('p',x.def_de,'big')),hintBox,h('div',{class:'keyrow'},inp,h('button',{class:'btn',type:'button',text:'تحقّقي',onclick:check})),h('div',{class:'acts'},hint,give),fb);
    inp.focus();
  };
  step();
}

const MONO=[
  ['A1','Was siehst du gerade? Nenne drei Dinge um dich herum.','ماذا ترين الآن؟ اذكري ثلاثة أشياء حولكِ.'],
  ['A1','Was hast du heute gegessen und getrunken?','ماذا أكلتِ وشربتِ اليوم؟'],
  ['A1','Beschreibe dein Zimmer.','صفي غرفتكِ.'],
  ['A2','Was machst du heute noch? Erzähl deinen Plan.','ماذا ستفعلين بقية اليوم؟ احكي خطّتكِ.'],
  ['A2','Was hast du am Wochenende gemacht?','ماذا فعلتِ في عطلة نهاية الأسبوع؟'],
  ['A2','Wer ist ein wichtiger Mensch in deinem Leben? Warum?','من شخص مهم في حياتكِ؟ ولماذا؟'],
  ['B1','Was war heute schwierig, und wie hast du es gelöst?','ما الصعب اليوم، وكيف حللتِه؟'],
  ['B1','Was vermisst du aus deiner Heimat, und was gefällt dir in Deutschland?','ماذا تفتقدين من بلدكِ، وماذا يعجبكِ في ألمانيا؟'],
  ['B1','Wie würde dein perfekter Tag aussehen?','كيف سيكون يومكِ المثالي؟'],
  ['B2','Beschreib ein Missverständnis, das du wegen der Sprache erlebt hast.','صفي سوء فهم حدث لكِ بسبب اللغة.'],
  ['B2','Worüber hast du dich in letzter Zeit geärgert? Erklär die Situation.','ما الذي أزعجكِ مؤخراً؟ اشرحي الموقف.'],
  ['C1','Welche Gewohnheit möchtest du ändern, und was hindert dich daran?','ما العادة التي تريدين تغييرها، وما الذي يمنعكِ؟']
];
async function monoMode(){
  if(!need())return;const L=lvIdx();const pool=MONO.filter(m=>Math.abs(LV.indexOf(m[0])-L)<=1);const [ ,qde,qar]=pool[Math.floor(Math.random()*pool.length)]||MONO[0];
  let help=false;const inp=D.deInput({rows:5,label:'مونولوجكِ'});const res=h('div');
  const arBtn=h('button',{class:'mini',type:'button',text:'بالعربية',onclick:()=>{help=true;arBtn.replaceWith(h('p',{class:'why',style:'margin:2px 0 0',text:qar}))}});
  const b=h('button',{class:'btn',type:'button',text:'أرسلي',onclick:async()=>{const t=inp.ta.value.trim();if(t.split(/\s+/).length<5){toast('اكتبي أو قولي جملتين على الأقل');return}inp.stop&&inp.stop();b.disabled=true;res.replaceChildren(h('div',{class:'typing',text:'أقرأ أفكاركِ الألمانية…'}));
    try{const r=await D.ask(`${D.persona()} Innerer Monolog auf Deutsch, Niveau ${lvl()}. Frage: ${qde} Text: """${t}"""
1) Korrigiere Fehler. 2) Finde Stellen, an denen sie in der Muttersprache (${NL()}) gedacht und wörtlich übersetzt hat (deren Satzstruktur, Lehnübersetzung, Redewendung, falsche Verbwahl) – nur echte Fälle. 3) Schreibe eine kurze, warme Rückmeldung NUR auf einfachem Deutsch (Niveau ${lvl()}), mit einer Anschlussfrage, die zum Weiterdenken auf Deutsch anregt.
Gib NUR JSON: {${D.CORR_SCHEMA},"corrected":"","interference":[{"arabic_thought":"der Gedanke in der Muttersprache (auf ${NL()})","literal_de":"ihre Formulierung","natural_de":"wie Deutsche es sagen","why_ar":"1 Satz"}],"feedback_de":"","feedback_ar":"dieselbe Rückmeldung auf Arabisch","score":0} — score 0–100 für Verständlichkeit und Natürlichkeit. ${D.BETTER_RULE}`,{temp:.3});
      const{card,cs}=D.fixCard(r,{pron:false});cs.forEach(c=>D.addMistake(c));
      const inter=(r.interference||[]).filter(x=>x.literal_de&&x.natural_de);
      inter.forEach(x=>D.addMistake({wrong:x.literal_de,right:x.natural_de,explain_ar:x.why_ar,category:'woertlich'}));
      const fbAr=h('button',{class:'mini',type:'button',text:'بالعربية',onclick:ev=>ev.currentTarget.replaceWith(h('p',{class:'why',text:r.feedback_ar||''}))});
      res.replaceChildren(r.feedback_de?h('div',{class:'task-card'},de('p',r.feedback_de),r.feedback_ar?fbAr:null):null,
        inter.length?h('div',{class:'bsec'},h('h4',{text:'هنا فكّرتِ بالعربية'}),inter.map(x=>h('div',{class:'ifer'},h('p',{class:'why',style:'margin:0',text:'الفكرة: '+x.arabic_thought}),h('div',{class:'pair'},de('del',x.literal_de),h('span',{class:'arrow',text:'←'}),de('ins',x.natural_de)),h('p',{class:'why',style:'margin:2px 0 0',text:x.why_ar}),h('div',{class:'acts'},D.sayBtn(x.natural_de),S.key?h('button',{class:'mini',type:'button',text:'قارني في الجسر',onclick:()=>D.bridgeCompare(x.arabic_thought)}):null)))):h('p',{class:'tip',text:'لم يظهر أثر للتفكير العربي في نصّكِ. ممتاز!'}),
        card,h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'سؤال جديد',onclick:monoMode})));
      const sc=+r.score||0;D.thinkLog(sc>=60&&inter.length===0,help,'monolog');D.addScore&&D.addScore('write',sc,{lvl:lvl(),bridge:true});D.memUsage&&D.memUsage(t,cs);D.act&&D.act('write');
    }catch(e){res.replaceChildren(h('div',{class:'empty',text:D.failMsg(e)}))}finally{b.disabled=false}}});
  area.replaceChildren(back(),h('div',{class:'task-card'},h('p',{class:'why',style:'margin:0',text:'Innerer Monolog'}),de('p',qde,'big'),aidLevel()==='full'?h('p',{class:'why',style:'margin:2px 0 0',text:qar}):arBtn),
    instr('Denk direkt auf Deutsch. Kurze Sätze sind okay. Wenn dir ein Wort fehlt, beschreib es mit anderen Wörtern.','فكّري مباشرة بالألمانية. الجمل القصيرة مقبولة. إذا لم تعرفي كلمة فصفيها بكلمات أخرى.'),inp,h('div',{class:'acts'},b),res);
}
const RUN={trap:trapMode,reform:reformMode,define:defineMode,monolog:monoMode};
D.bridgeRun=id=>{D.show('bridge','think');RUN[id]&&RUN[id]()};
})();
