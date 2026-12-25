/* memory.js — Adaptive memory: forgetting-curve model per item (FSRS-style stability & difficulty),
   predicted recall, scheduling at 90% retention, weak-item detection, review modes that move from
   recognition to real use, implicit reviews from chat/writing/calls, and target words for new conversations. */
(()=>{
'use strict';
const D=window.DT,{$,h,de,store,norm,toast,S,CATS}=D;
const DAY=86400000,RET=0.9;

/* ---------------- model ---------------- */
function migrate(x){const INT=[0,1,2,4,8,16,32];const s=Math.max(0.4,INT[x.box||0]||0.4);let last=Date.now()-DAY;if(x.due){let due=new Date(x.due+'T08:00').getTime();if(x.due<=D.today())due=Math.min(due,Date.now());last=Math.min(Date.now(),due-s*DAY)}return{s,d:5,last,reps:x.box||0,lapses:0,used:0,misused:0}}
const M=x=>x.mem||migrate(x);
const R=(m,t=Date.now())=>Math.pow(1+Math.max(0,(t-m.last)/DAY)/(9*m.s),-1);         // probability of recall now
const dueAt=m=>m.last+9*m.s*(1/RET-1)*DAY;                                               // when recall drops to 90%
function grade(m,g){ // g: 1 again, 2 hard, 3 good, 4 easy
  const r=m.reps?R(m):0,n={...m};
  if(!m.reps){n.s=[0,0.3,1,3,7][g];n.d=Math.min(10,Math.max(1,5-1.1*(g-3)))}
  else if(g===1){n.lapses=(m.lapses||0)+1;n.s=Math.max(0.15,Math.min(m.s,2*Math.pow(m.d,-0.1)*(Math.pow(m.s+1,0.3)-1)*Math.exp(2.3*(1-r))));n.d=Math.min(10,m.d+1.4)}
  else{const inc=Math.exp(1.5)*(11-m.d)*Math.pow(m.s,-0.1)*(Math.exp(1-r)-1)*(g===2?0.45:g===4?1.6:1);n.s=Math.min(3650,Math.max(m.s*1.15,m.s*(1+inc)));n.d=Math.min(10,Math.max(1,m.d-0.7*(g-3)))}
  n.d=0.92*n.d+0.08*5;n.reps=(m.reps||0)+1;n.last=Date.now();n.lastG=g;return n;
}
const items=()=>[...[...S.words.values()].map(x=>({k:'w',x})),...[...S.mistakes.values()].filter(x=>!x.mastered).map(x=>({k:'m',x}))];
function save(it,mem){
  if(it.k==='w')D.updateWord({...S.words.get(it.x.id)||it.x,mem});
  else{const cur=S.mistakes.get(it.x.id)||it.x;D.updateMistake({...cur,mem,mastered:cur.mastered||mem.s>=21})}
}
const risk=it=>{const m=M(it.x);return R(m)};
const weakOf=it=>{const m=M(it.x);return m.reps>0&&(m.d>=7||(m.lapses||0)>=2||(m.misused||0)>=1||R(m)<0.7)};
D.memDue=(slack=2*3600e3)=>items().filter(it=>dueAt(M(it.x))<=Date.now()+slack).sort((a,b)=>risk(a)-risk(b));
D.memWeak=()=>items().filter(weakOf).sort((a,b)=>risk(a)-risk(b));
const fmtIn=ms=>{const d=ms/DAY;if(d<1/24)return'خلال دقائق';if(d<1)return`بعد ${D.n(Math.max(1,Math.round(d*24)),'saa')}`;if(d<30)return`بعد ${D.n(Math.round(d),'yawm')}`;return`بعد ${D.n(Math.round(d/30),'shahr')}`};
D.memFmt=fmtIn;
const label=it=>it.k==='w'?it.x.de:it.x.right;
const stemRe=w=>{const base=String(w).replace(LANG.re.articleReflI,'').trim();const core=base.length>5?base.slice(0,base.length-2):base;return new RegExp('(^|[^'+D.TL+'])'+core.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i')};

/* ---------------- target words for conversations ---------------- */
let targets=null,targetUses=0;
D.memTargets=(n=3,fresh)=>{
  if(targets&&targets.length&&!fresh&&targetUses<6)return targets;
  const ws=items().filter(it=>it.k==='w'&&it.x.kind!=='p');
  const weak=ws.filter(weakOf).sort((a,b)=>risk(a)-risk(b));
  const soon=ws.filter(it=>!weakOf(it)).sort((a,b)=>dueAt(M(a.x))-dueAt(M(b.x)));
  const pickN=[...weak.slice(0,2),...soon].slice(0,n);targets=pickN.map(it=>it.x.de);targetUses=0;return targets;
};
D.memSetTargets=list=>{targets=list;targetUses=0};
D.memTargetWords=(n=3)=>{const t=D.memTargets(n);targetUses++;return t};
D.memTargetText=(n=3)=>{const t=D.memTargets(n);targetUses++;return t.length?LANG.P.memoryTargets({t}):''};
/* implicit reviews: correct use counts as a successful review, a corrected use as a lapse */
D.memUsage=(text,corrections)=>{
  if(!text)return[];const wrongs=(corrections||[]).map(c=>String(c.wrong||'').toLowerCase());const out=[];
  for(const it of items()){if(it.k!=='w'||it.x.kind==='p')continue;const re=stemRe(it.x.de);if(!re.test(text))continue;
    const m=M(it.x);const bad=wrongs.some(w=>re.test(w));
    let n;if(bad){n=grade(m,1);n.misused=(m.misused||0)+1}else{n=R(m)<0.97?grade(m,3):{...m};n.used=(m.used||0)+1}
    save(it,n);out.push({w:it.x.de,ok:!bad,next:dueAt(n)});
  }
  const good=out.filter(x=>x.ok);
  if(good.length)setTimeout(()=>toast(`👍 استخدمتِ «${good[0].w}» في كلامكِ، فتقوّت في ذاكرتكِ`),300);
  return out;
};
D.memMark=(de0,ok)=>{const it=items().find(i=>i.k==='w'&&norm(i.x.de)===norm(de0));if(it)save(it,grade(M(it.x),ok?3:1))};

/* ---------------- overview ---------------- */
let box=null;
D.memShow=el=>{box=el||box;if(!box)return;if(D.dictCards)D.dictCards.promote();if(sess)return renderQ();overview()};
D.inner.review=()=>sess||box&&box.querySelector('.score,.gle')?{fn:()=>{sess=null;overview()}}:null;
/* ---------- «أراجع»: one review centre. Every kind keeps its own data and engine (words and mistakes here, the gender of nouns in
   genus.js, grammar in gle-ui.js); this screen only shows what is due in each, why, where it came from, and what is mastered. ---------- */
let kind='all';
const KINDS=[['all','الكل'],['w','كلمات'],['p','تعابير'],['m','أخطاء'],['g','جنس الكلمة'],['r','قواعد']];
const kindOf=it=>it.k==='m'?'m':it.x.kind==='p'?'p':'w';
const agoTxt=t=>{const d=Math.round((Date.now()-t)/DAY);return d<1?'اليوم':d===1?'أمس':'قبل '+D.n(d,'yawm')};
function whyOf(it){const m=M(it.x);
  if(!m.reps)return it.k==='m'?'خطأ جديد، لم تتدرّبي على تصحيحه بعد':'جديدة، لم تراجعيها بعد';
  const r=Math.round(R(m)*100),parts=[`احتمال أن تتذكّريها الآن ${r}%`,'آخر مراجعة '+agoTxt(m.last)];
  if((m.lapses||0)>=2)parts.push(`نسيتِها ${D.n(m.lapses,'marra')}`);return parts.join(' · ')}
function srcOf(it){
  if(it.k==='m')return[CATS[it.x.cat]||'',(it.x.count||1)>1?`تكرّر ${D.n(it.x.count,'marra')}`:''].filter(Boolean).join(' · ');
  const s=it.x.src;if(!s||!s.h)return'';const t=(store.get('dt_srctexts_v1',{})[s.h]||{}).title;return t?'من: '+t:''}
const gram=()=>D.gle&&D.gle.due?D.gle.due():[];
const gwrong=()=>D.genusWrong?D.genusWrong():[];
/* the one number for «أراجع»: its head, the tab, the badge of the bottom bar and the tile of «اليوم» */
D.reviewTotal=()=>D.memDue().length+gwrong().length+gram().length;
/* «كلماتي» and «أخطائي» are inside the centre, not tabs beside it (UX roadmap 1.2, Ammar 2026-12-25) */
function books(){
  const open=D.openMistakes?D.openMistakes().length:0;
  const row=(ic,t,sub,go)=>h('button',{type:'button',class:'rs',onclick:go},h('span',{class:'rs-ic','aria-hidden':'true',text:ic}),
    h('span',{class:'rs-tx'},h('small',{text:'دفتري'}),h('b',{text:t}),sub?h('span',{text:sub}):null),h('em',{text:'افتحي'}));
  return h('div',{class:'t-cont rv-books'},
    row('📒','كلماتي',S.words.size?D.n(S.words.size,'kalima'):'لا كلمات بعد',()=>D.show('book','words')),
    row('✎','أخطائي',open?`${D.n(open,'khata')} قيد التدريب`:'لا أخطاء قيد التدريب',()=>D.show('book','mistakes')));
}
function overview(){
  const all=items();box.replaceChildren();if(D.counts)D.counts();
  const due=D.memDue(),weak=D.memWeak(),g=gwrong(),r=gram();
  const dueK=k=>due.filter(it=>kindOf(it)===k);
  const n={all:due.length+g.length+r.length,w:dueK('w').length,p:dueK('p').length,m:dueK('m').length,g:g.length,r:r.length};
  if(!all.length&&!g.length&&!r.length){box.append(D.emptyBox('لا شيء للمراجعة بعد. كل خطأ وكل كلمة جديدة من الدروس والمحادثات والتمارين تدخل ذاكرتكِ الذكية تلقائياً.','ابدئي درس اليوم',()=>D.goNextLesson(),'review'),books());return}
  if(!KINDS.some(([k])=>k===kind))kind='all';
  /* the one main action: everything due in the memory (words, expressions, mistakes), the weakest first */
  const head=h('div',{class:'card rv-head'},
    h('p',{class:'rv-n'},h('b',{text:String(n.all)}),h('span',{text:n.all?' للمراجعة الآن':' لا شيء مستحق الآن'})),
    h('p',{class:'why',style:'margin:0 0 8px',text:'يحسب التطبيق لكل مادة احتمال أن تتذكّريها، ويطلب مراجعتها قبل أن ينخفض تحت 90%.'}),
    h('div',{class:'acts'},due.length?h('button',{class:'btn',type:'button',text:(g.length||r.length?'ابدئي بالكلمات والأخطاء':'ابدئي المراجعة')+` (${Math.min(15,due.length)})`,onclick:()=>start(due)})
      :weak.length?h('button',{class:'btn ghost',type:'button',text:`تدرّبي على الضعيفة (${weak.length})`,onclick:()=>start(weak)}):null));
  const chips=h('div',{class:'filters rv-kinds',role:'group','aria-label':'نوع المراجعة'},KINDS.map(([k,t])=>h('button',{class:'mini',type:'button','aria-pressed':String(kind===k),
    onclick:()=>{kind=k;overview()}},h('span',{text:t}),n[k]?h('span',{class:'badge',text:String(n[k])}):null)));
  box.append(head,books(),chips,panel(kind,{due,weak,g,r,n}),mastered(all),details(all,due,weak));
}
function rowOf(it){return h('div',{class:'rv-row'},h('div',{class:'rv-main'},de('b',label(it)),h('span',{class:'rv-ar',text:it.k==='m'?it.x.explain||'':it.x.ar||''})),
  h('p',{class:'rv-why',text:whyOf(it)}),srcOf(it)?h('p',{class:'rv-src',text:srcOf(it)}):null)}
function listPanel(list,empty,startT){
  if(!list.length)return h('p',{class:'why rv-empty',text:empty});
  return h('div',{class:'rv-list'},h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:`${startT} (${Math.min(15,list.length)})`,onclick:()=>start(list)})),
    ...list.slice(0,20).map(rowOf),list.length>20?h('p',{class:'hint',text:`و${list.length-20} غيرها.`}):null)}
function genderPanel(g){
  if(!g.length)return h('p',{class:'why rv-empty',text:'لا كلمات أخطأتِ في جنسها الآن.'});
  return h('div',{class:'rv-list'},h('p',{class:'why',style:'margin:0 0 6px',text:'كلمات أخطأتِ في جنسها. تخرج الكلمة من القائمة بعد إجابتين صحيحتين متتاليتين.'}),
    h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:`تدرّبي على جنسها (${Math.min(12,g.length)})`,onclick:()=>D.genusWrongGo()})),
    h('div',{class:'rv-gn'},g.slice(0,12).map(([w,gg,m])=>h('span',{class:'rv-g gn-'+gg},de('b',w),h('small',{text:m})))));
}
function panel(k,{due,weak,g,r,n}){
  const dueK=kk=>due.filter(it=>kindOf(it)===kk);
  if(k==='w')return listPanel(dueK('w'),'لا كلمات مستحقة الآن.','راجعي الكلمات');
  if(k==='p')return listPanel(dueK('p'),'لا تعابير مستحقة الآن. التعابير التي تحفظينها من صفحة «تعابير» والدروس تظهر هنا.','راجعي التعابير');
  if(k==='m')return listPanel(dueK('m'),'لا أخطاء مستحقة الآن.','راجعي الأخطاء');
  if(k==='g')return genderPanel(g);
  if(k==='r'){const c=D.gle&&D.gle.reviewCard(box,overview);return c||h('p',{class:'why rv-empty',text:'لا قواعد مستحقة الآن. القواعد التي تتعلّمينها في الدروس تعود هنا في وقتها.'})}
  /* all: the most urgent memory items with why and where from, then the gender of nouns and grammar, which have their own exercise */
  const go=(kk,t)=>h('button',{class:'rv-line',type:'button',onclick:()=>{kind=kk;overview()}},h('b',{text:t}),h('span',{class:'badge',text:String(n[kk])}),h('span',{class:'rv-go','aria-hidden':'true',text:'←'}));
  const parts=[...due.slice(0,6).map(rowOf),due.length>6?h('p',{class:'hint',text:`و${due.length-6} غيرها في الكلمات والتعابير والأخطاء.`}):null,
    g.length?go('g','جنس الكلمة: كلمات أخطأتِ في جنسها'):null,r.length?go('r','قواعد حان وقت مراجعتها'):null].filter(Boolean);
  return parts.length?h('div',{class:'rv-list'},parts):h('p',{class:'why rv-empty',text:weak.length?'لا شيء مستحق الآن، لكن بعض المواد ضعيفة ويمكنكِ التدرّب عليها.':'لا شيء مستحق الآن. أحسنتِ!'});
}
function mastered(all){
  const ws=all.filter(it=>it.k==='w'&&M(it.x).s>=21),ms=[...S.mistakes.values()].filter(x=>x.mastered);
  if(!ws.length&&!ms.length)return null;
  return h('details',{class:'rv-more'},h('summary',{},h('b',{text:'ما أتقنتِه'}),h('span',{class:'badge',text:String(ws.length+ms.length)})),
    h('p',{class:'why',text:'كلمة تُعدّ متقنة حين يبتعد موعد مراجعتها ثلاثة أسابيع أو أكثر، وخطأ حين صحّحتِه مرات متباعدة. لا يُعدّ فتح الدرس إتقاناً.'}),
    ws.length?h('p',{},h('b',{text:'كلمات وتعابير: '}),...ws.slice(0,30).flatMap((it,i)=>[i?h('span',{text:' · '}):null,de('span',it.x.de)]).filter(Boolean)):null,
    ms.length?h('p',{},h('b',{text:'أخطاء صحّحتِها: '}),h('span',{text:String(ms.length)}),' ',h('button',{class:'linkbtn',type:'button',text:'أخطائي ←',onclick:()=>D.show('book','mistakes')})):null);
}
function details(all,due,weak){
  const strength=Math.round(all.reduce((a,it)=>a+(M(it.x).reps?R(M(it.x)):0),0)/Math.max(1,all.filter(it=>M(it.x).reps).length)*100);
  const fc=[...Array(7)].map((_,i)=>{const start=new Date();start.setHours(0,0,0,0);const a=start.getTime()+i*DAY,b=a+DAY;return all.filter(it=>{const t=dueAt(M(it.x));return i===0?t<b:t>=a&&t<b}).length});
  const mx=Math.max(1,...fc);const DN=['اليوم','غداً'];
  const risky=all.filter(it=>M(it.x).reps).sort((a,b)=>risk(a)-risk(b)).slice(0,6);
  return h('details',{class:'rv-more'},h('summary',{},h('b',{text:'تفاصيل ذاكرتي'})),
    h('div',{class:'stats'},h('div',{class:'stat hot'},h('b',{text:due.length}),h('span',{text:'للمراجعة الآن'})),h('div',{class:'stat'},h('b',{text:weak.length}),h('span',{text:'ضعيفة'})),h('div',{class:'stat'},h('b',{text:isNaN(strength)?'—':strength+'%'}),h('span',{text:'قوة الذاكرة الآن'}))),
    h('h3',{text:'توقّع المراجعات (7 أيام)',style:'margin:12px 0 6px'}),
    h('div',{class:'week',style:'height:110px'},fc.map((v,i)=>{const dt=new Date(Date.now()+i*DAY);return h('div',{class:'day'},h('small',{text:v||''}),h('i',{class:i===0&&v?'on':'',style:`height:${Math.max(3,v/mx*100)}%`}),h('span',{text:DN[i]||dt.toLocaleDateString(D.locale?D.locale():'ar',{weekday:'short'})}))})),
    risky.length?h('div',{},h('h3',{text:'قد تنسينها قريباً',style:'margin:14px 0 6px'}),h('div',{class:'crit'},risky.map(it=>{const m=M(it.x),r=Math.round(R(m)*100);return h('div',{class:'crow'},de('b',label(it)),h('div',{class:'bar'},h('i',{style:`width:${r}%;background:${r<80?'var(--red)':r<90?'#e0a800':'var(--ok)'}`})),h('span',{text:r+'%'}))}))):null,
    h('div',{class:'acts'},
      weak.length?h('button',{class:'btn ghost',type:'button',text:`تدرّبي على الضعيفة (${weak.length})`,onclick:()=>start(weak)}):null,
      h('button',{class:'btn ghost',type:'button',text:'استخدميها في محادثة',onclick:()=>{const t=[...weak,...due].filter(it=>it.k==='w').slice(0,4).map(it=>it.x.de);if(!t.length){toast('لا كلمات تحتاج تدريباً الآن');return}D.memSetTargets(t);D.show('chat');toast('المدرّب سيطرح أسئلة تحتاجين فيها: '+t.join('، '));D.startChat&&D.startChat()}})),
    h('p',{class:'hint',text:'تتدرّج الأسئلة مع قوة الذاكرة: تعرّف ← تذكّر ← إكمال جملة ← استخدام الكلمة في جملة من تأليفكِ. واستخدامكِ الصحيح للكلمة في المحادثة أو الكتابة يُحسب مراجعة ناجحة.'}));
}

/* ---------------- review session ---------------- */
let sess=null;
const modeOf=it=>{const m=M(it.x);if(it.k==='m')return m.s<5?'fix':'use';if(D.dictCards&&D.dictCards.isDict(it.x)&&(!m.reps||m.s<1.5))return'flash';if(!m.reps||m.s<1.5)return'mc';if(m.s<4)return'recall';if(m.s<12||it.x.kind==='p')return'cloze';return'use'};
/* a dictionary example in which the word stands as one token (inflected forms too): that token becomes the gap */
async function dictCloze(w){
  if(!D.dictLookup||!w||!w.de)return null;const base=String(w.de).replace(LANG.re.articleReflI,'').trim();if(!base||/\s/.test(base))return null;
  const L=D.TL;
  for(const e of await D.dictLookup(base)||[]){if(String(e.word||'').toLowerCase()!==base.toLowerCase())continue;
    const forms=new Set([e.word,...(e.forms||[])].map(f=>String(f).toLowerCase()));
    for(const p of e.parts||[])for(const sn of(p.senses||[]).slice(0,3)){const ex=String(sn.ex||'');if(!ex||ex.length>140||sn.label)continue;
      const m=[...ex.matchAll(new RegExp(`[${L}]+`,'g'))].find(t=>forms.has(t[0].toLowerCase()));
      if(!m)continue;const rest=(ex.slice(0,m.index)+' '+ex.slice(m.index+m[0].length)).toLowerCase();
      if(rest.includes(base.toLowerCase().slice(0,Math.min(5,base.length))))continue; /* another form of the word would give it away */
      return{sentence_de:ex.slice(0,m.index)+'___'+ex.slice(m.index+m[0].length),answer:m[0],ar:''}}}
  return null;
}
async function start(list,o={}){
  const q=list.slice(0,15).map(it=>({...it,mode:modeOf(it)}));
  /* a word saved with something that is no meaning is asked with the right one; nothing is saved here. When only Gemini
     could tell the right one, the card shows the word with her sentence and offers «صحّحي المعنى». */
  sess={q,i:0,ok:0,log:[],onEnd:o.onEnd};box.replaceChildren(h('div',{class:'typing',text:'أجهّز المراجعة…'}));
  /* gap sentences from the example sentences of the local dictionary first; Gemini writes only those it lacks */
  await D.glossReady();
  for(const y of q.filter(y=>y.k==='w'&&D.glossBad(y.x))){const r=await D.glossRight(y.x).catch(()=>null);y.x={...y.x,ar:r?r.ar:'',def:y.x.def||r&&r.def||''};if(!r)y.mode='flash'}
  for(const x of q.filter(x=>x.mode==='cloze'))x.cloze=await dictCloze(x.x).catch(()=>null)||undefined;
  /* then gap sentences someone already has (this device, then the shared library); Gemini writes only the rest, once for everyone */
  if(D.fixed)for(const x of q)if(x.mode==='cloze'&&!x.cloze&&x.k==='w')x.cloze=D.shippedCloze(x.x.de)||undefined;
  if(!D.fixed)await sharedCloze(q.filter(x=>x.mode==='cloze'&&!x.cloze));
  if(!S.key)for(const x of q)if(x.mode==='cloze'&&!x.cloze||x.mode==='use')x.mode=x.k==='m'?'fix':'recall';
  for(const x of q)if(x.mode==='cloze'&&!x.cloze)x.mode='recall';
  if(sess&&sess.q===q)renderQ();
}
/* gap sentences per word + meaning + level: kept on the device and in the shared library (kind «cloze»), so a word
   gets its sentence written once for everyone. The prompt is neutral (no name or goals) because the result is shared. */
const CZ='dt_cloze_v1';
const czKey=x=>norm(label(x))+'|'+norm(x.x.ar||'');
async function sharedCloze(need){
  if(!need.length)return;
  const lv=D.P().level||'A2',loc=store.get(CZ,{}),fresh={};
  for(const x of need){const c=loc[lv+'|'+czKey(x)];if(c)x.cloze=c}
  let rest=need.filter(x=>!x.cloze);
  const sh=D.shared&&D.shared.enabled();
  if(rest.length&&sh)await Promise.all(rest.map(async x=>{try{const d=await Promise.race([D.shared.get('cloze',czKey(x),lv),new Promise(r=>setTimeout(()=>r(null),4000))]);
    if(d&&d.data&&d.data.sentence_de&&d.data.answer){x.cloze=d.data;fresh[lv+'|'+czKey(x)]=d.data}}catch{}}));
  rest=rest.filter(x=>!x.cloze);
  if(rest.length&&S.key){try{const r=await D.ask(LANG.P.cloze({lv,D,rest,label}),{temp:.5,deep:true});
    for(const it of r.items||[]){const x=rest[+it.i];if(!x||!it.sentence_de||!it.answer||!/_{2,}/.test(it.sentence_de))continue;
      const c={sentence_de:String(it.sentence_de),answer:String(it.answer),ar:String(it.ar||'')};x.cloze=c;fresh[lv+'|'+czKey(x)]=c;
      if(sh)D.shared.put('cloze',czKey(x),lv,c,{title:label(x)}).catch(e=>console.warn('shared cloze',e))}}catch{}}
  if(Object.keys(fresh).length){const all={...loc,...fresh},ks=Object.keys(all);for(const k of ks.slice(0,Math.max(0,ks.length-600)))delete all[k];store.set(CZ,all)}
}
/* her own sentence with the word: used, in the right meaning, grammar (Gemini, as writing correction) */
async function checkUse(target,txt){
  const r=await D.ask(LANG.P.checkUse({D,target,txt}),{temp:.2});
  const ok=!!(r.used&&r.meaning_ok);const g=!ok?1:(r.grammar_ok&&r.natural)?3:2;
  const{card:fc,cs}=D.fixCard({corrections:r.corrections,better:r.better,praise_ar:''},{pron:true});for(const c of cs)D.addMistake(c);
  if(ok&&D.memUsage)D.memUsage(txt,cs); // a wrong meaning is no successful use
  return{ok,g,extra:h('div',{},h('p',{style:'margin:0 0 6px',text:r.feedback_ar||''}),r.corrected&&norm(r.corrected)!==norm(txt)?de('div',r.corrected,'gap'):null,cs.length||(r.better||[]).length?fc:null)};
}
/* the second miss of a word's meaning in a row: show the meaning and have her use the word in her own sentence,
   checked like her writing; without a key (or when Gemini fails) only whether the word is in it can be checked */
function useAfterMiss(x,next){
  const ta=h('textarea',{class:'de',dir:'ltr',lang:'de',rows:'2',spellcheck:'false',autocomplete:'off','aria-label':'جملتكِ'});
  const res=h('div'),acts=h('div',{class:'acts'});
  const finish=()=>{const w=S.words.get(x.id);if(w&&w.mem)D.updateWord({...w,mem:{...w.mem,miss:0}});next()};
  const go=h('button',{class:'btn',type:'button',text:'تحقّقي من جملتي',onclick:async()=>{const txt=ta.value.trim();
    if(txt.split(/\s+/).length<3){toast('اكتبي جملة كاملة');return}
    if(!stemRe(x.de).test(txt)){res.replaceChildren(h('div',{class:'verdict no'},h('p',{style:'margin:0',text:`لم أجد «${x.de.replace(LANG.re.articleReflI,'')}» في جملتكِ. استخدميها ثم حاولي مرة أخرى.`})));return}
    go.disabled=true;go.textContent='…';ta.disabled=true;
    let r=null,why='';
    if(S.key){try{r=await checkUse(x.de,txt)}catch(e){why=D.failMsg(e)}}else why='أضيفي مفتاح Gemini في الإعدادات ليتحقّق المدرّب من القواعد والمعنى أيضاً.';
    if(!r){res.replaceChildren(h('div',{class:'verdict ok'},h('h4',{text:'استخدمتِ الكلمة ✓'}),h('p',{class:'why',style:'margin:0',text:'لم أتحقّق من القواعد والمعنى هذه المرة. '+why})));go.remove();acts.replaceChildren();D.autoNext(res,finish,{delay:2500});return}
    res.replaceChildren(h('div',{class:'verdict '+(r.ok?'ok':'no')},h('h4',{text:r.ok?'أحسنتِ! استخدمتِها بشكل صحيح':'ليس بعد'}),r.extra));
    if(r.ok){go.remove();acts.replaceChildren();D.autoNext(res,finish,{delay:2500})}
    else{ta.disabled=false;go.disabled=false;go.textContent='حاولي مرة أخرى'}}});
  acts.append(go,h('button',{class:'btn ghost',type:'button',text:'تخطّي',onclick:()=>next()}));
  const gc=D.gcls?D.gcls(x.de).trim():'';
  box.replaceChildren(h('div',{class:'fc'},h('div',{class:'kind',text:'أخطأتِ في معناها مرتين: لنثبّتها بجملة'}),
    de('div',x.de,'front'+(gc?' '+gc:'')),h('div',{class:'acts',style:'justify-content:center;margin:0'},D.sayBtn(x.de)),
    h('div',{class:'far',style:'text-align:center;font-size:20px;font-weight:700;margin:6px 0',text:x.ar||''}),x.def?de('div',x.def,'why'):null,
    h('p',{class:'why',text:'اكتبي جملة من حياتكِ تستخدمين فيها هذه الكلمة بهذا المعنى.'}),ta,res,acts));
  setTimeout(()=>ta.focus(),50);
}
/* the saved meaning is none and the dictionary lacks the word: one request to Gemini, only when she asks for it */
const NO_AR='المعنى المحفوظ لهذه الكلمة غير سليم.';
function fixRow(x){
  const box=h('div',{class:'acts',style:'justify-content:center'}),b=h('button',{class:'mini',type:'button',text:'صحّحي المعنى',onclick:async()=>{
    if(!S.key){box.append(D.keyCard());b.disabled=true;return}
    b.disabled=true;b.textContent='…';try{await D.repairTranslations([x.id])}catch(e){console.warn('meaning',e)}
    const w=S.words.get(x.id);if(w&&!D.glossBad(w)){x.ar=w.ar;box.replaceChildren(h('div',{class:'far',text:w.ar}))}else{b.disabled=false;b.textContent='حاولي مرة أخرى'}}});
  box.append(h('p',{class:'why',style:'margin:0',text:NO_AR}),b);return box}
function renderQ(){
  const s=sess;if(!s)return overview();
  if(s.i>=s.q.length){const n=s.q.length;box.replaceChildren(h('div',{class:'quiz'},h('div',{class:'score de',text:`${s.ok}/${n}`}),
    h('p',{class:'task',text:s.ok===n?'ذاكرة قوية! 🧠':'أحسنتِ. ما أخطأتِ فيه سيعود قريباً، وما أتقنتِه ابتعد موعده.'}),
    h('div',{class:'crit'},s.log.map(l=>h('div',{class:'crow'},de('b',l.w),h('span',{text:l.ok?'✓':'✗'}),h('span',{class:'why',style:'margin:0',text:fmtIn(l.next-Date.now())})))),
    h('button',{class:'btn',type:'button',text:'رجوع',onclick:()=>{sess=null;overview()}})));D.act('cards',n);D.gainXP(s.ok,'cards');sess=null;if(s.onEnd)setTimeout(()=>s.onEnd(s),300);return}
  const it=s.q[s.i],x=it.x,t0=Date.now();let decided=null,adj=0;
  const steps=h('div',{class:'steps'},s.q.map((_,j)=>h('i',{class:j<s.i?'ok':j===s.i?'cur':''})));
  const kind={flash:'بطاقة',mc:'تعرّف',recall:'تذكّر',cloze:'أكملي الجملة',fix:'صحّحي الخطأ',use:'استخدميها في جملة'}[it.mode];
  const brk=D.rest.row({word:'البطاقة',n:s.i+1,of:s.q.length,where:{k:'cards',kind:'cards',once:true,title:'مراجعة البطاقات',d:{}},save:()=>({ids:s.q.slice(decided?s.i+1:s.i).map(y=>y.k+':'+y.x.id)})});
  const card=h('div',{class:'fc'},h('div',{class:'kind',text:kind+' · '+(M(x).reps?'احتمال التذكّر الآن '+Math.round(R(M(x))*100)+'%':'جديدة')}));
  const fb=h('div');
  const done=(ok,g,extra,opt={})=>{
    if(decided)return;decided={ok,g};let fire=null;
    /* «كانت سهلة / صعبة» is the last word on this card: it goes on at once */
    const adjRow=h('div',{class:'acts',style:'justify-content:center'},ok&&!opt.noAdj?h('button',{class:'mini',type:'button',text:'كانت سهلة',onclick:e=>{adj=1;mark(e)}}):null,ok&&!opt.noAdj?h('button',{class:'mini',type:'button',text:'كانت صعبة',onclick:e=>{adj=-1;mark(e)}}):null);
    function mark(e){for(const b of adjRow.children)b.setAttribute('aria-pressed',String(b===e.currentTarget));if(fire&&D.autoOn())setTimeout(fire,250)}
    fb.replaceChildren(h('div',{class:'verdict '+(ok?'ok':'no')},h('h4',{text:ok?'صحيح!':'ليس بعد'}),extra||null,de('div',label(it),'back'),h('div',{class:'acts',style:'justify-content:center'},D.sayBtn(label(it)),it.k==='w'&&D.graphOpen?h('button',{class:'mini',type:'button',text:'خريطة',onclick:()=>D.graphOpen(x.de)}):null,it.k==='w'&&D.wordHasSource&&D.wordHasSource(x)?h('button',{class:'mini',type:'button',text:'النص الأصلي',onclick:()=>D.openSource(x)}):null,
        /* delete the word and go on without grading it */
        it.k==='w'&&D.deleteWord?h('button',{class:'mini del',type:'button',text:'حذف من كلماتي',onclick:()=>D.deleteWord(x.id,()=>{if(sess===s&&!S.words.has(x.id)){s.q.splice(s.i,1);renderQ()}})}):null)),adjRow,
      adjRow);
    let went=false;
    const advance=()=>{if(went||sess!==s)return;went=true;const gg=Math.max(1,Math.min(4,g+(ok?adj:0)));const n=grade(M(x),gg);
        if(it.k==='w')n.miss=ok?0:(M(x).miss||0)+1;
        save(it,n);s.log.push({w:label(it),ok,next:dueAt(n)});if(ok)s.ok++;s.i++;
        if(it.k==='w'&&n.miss>=2)useAfterMiss(x,renderQ);else renderQ()};
    /* right: on by itself; wrong: she gives the right answer first (opt.fix), then on; a self-rated miss just goes on */
    const on=d=>{fire=D.autoNext(fb,advance,{delay:d})};
    if(ok)on(opt.long?2600:opt.noAdj?1000:1800);else if(opt.fix)opt.fix(()=>on(800));
    else if(opt.long)fb.append(h('button',{class:'btn autonext',type:'button',text:'متابعة',onclick:advance}));else on(1800);
  };
  const timedGrade=()=>{const sec=(Date.now()-t0)/1000;return sec<8?3:sec<20?2:2};
  if(it.mode==='mc'){
    card.append(de('div',x.de,'front'),h('p',{class:'why',text:'ما معناها؟'}));
    const opts=D.glossOptions(x);const ob=h('div',{class:'opts2'},opts.map(o=>h('button',{type:'button',class:'opt',text:o.t,onclick:e=>{const rb=ob.children[opts.findIndex(y=>y.ok)];for(const b of ob.children)b.disabled=true;rb.classList.add('right');const ok=o.ok;if(!ok)e.currentTarget.classList.add('wrong');done(ok,ok?timedGrade():1,null,{fix:then=>D.fixChoice(ob,rb,then)})}})));
    card.append(h('div',{class:'q',style:'border:0;padding:0;text-align:start'},ob));
  }
  if(it.mode==='flash'){
    /* dictionary word: self-rating, hint ladder (her sentence → German meaning → Arabic), then confirmation */
    const word=x.de.replace(LANG.re.articleI,''),sent=(x.src&&x.src.ctx)||x.ex||'';
    const hints=[sent?{t:sent,s:1}:null,x.def?{t:x.def}:null,{t:x.nat||x.ar||NO_AR,ar:1}].filter(v=>v&&v.t);
    const re=new RegExp('('+word.slice(0,Math.max(4,word.length-2)).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\p{L}*)','iu');
    const hintEl=v=>v.ar?h('div',{class:'fhint ar',text:v.t}):v.s?h('div',{class:'de fhint',lang:'de',dir:'ltr'},...String(v.t).split(re).map((p,i)=>i%2?h('mark',{class:'fmark',text:p}):p)):de('div',v.t,'fhint');
    const hb=h('div',{class:'fhints'}),acts=h('div',{class:'acts fbtns'});let used=0;
    const btn=(t,f,cls='btn ghost')=>h('button',{class:cls,type:'button',text:t,onclick:f});
    const gc=D.gcls?D.gcls(x.de).trim():'';
    const answer=()=>h('div',{class:'fans'},de('div',x.de+(x.pl?' · Pl. '+x.pl:''),'back'+(gc?' '+gc:'')),x.def?de('div',x.def,'why'):null,x.ar?h('div',{class:'far',text:x.ar}):fixRow(x),x.nat&&x.nat!==x.ar?h('div',{class:'far',text:x.nat}):null);
    const finish=(ok,g)=>{acts.replaceChildren();skipB.remove();done(ok,g,null,{noAdj:true})};
    const reveal=()=>{const g=used?2:4;hb.after(answer());acts.replaceChildren(btn('نعم، هذا ما قصدته',()=>finish(true,g),'btn'),btn('لا، أخطأت',()=>finish(false,1)))};
    const hint=()=>{const v=hints[used++];if(gc)front.classList.add(gc);hb.append(hintEl(v)); /* the gender colour is the first, gentlest hint */if(used>=hints.length){hb.after(answer());finish(false,1);return}acts.replaceChildren(btn('عرفتها',reveal,'btn'),btn('تلميح آخر',hint))};
    const skipB=h('button',{class:'mini',type:'button',text:'لا أريد تعلّمها',onclick:()=>{D.deleteWord(x.id,()=>{if(sess!==s)return;const at=s.q.indexOf(it);if(!S.words.has(x.id)&&at>=0){s.q.splice(at,1);renderQ()}})}});
    acts.append(btn('أعرفها تماماً',reveal,'btn'),btn('أعرفها لكن لستُ متأكدة',hint),btn('لا أعرف',hint));
    const front=de('div',word,'front');
    card.append(front,h('div',{class:'acts',style:'justify-content:center;margin:0'},D.sayBtn(word)),hb,acts,skipB);
  }
  if(it.mode==='recall'||it.mode==='fix'){
    if(it.mode==='recall')card.append(h('div',{class:'front',text:x.ar}),h('p',{class:'why',text:'اكتبيها بالألمانية (مع der/die/das للأسماء)، أو قوليها.'}));
    else card.append(h('div',{class:'kind',text:CATS[x.cat]||''}),de('div',x.wrong,'front'),h('p',{class:'why',text:'كيف تصبح صحيحة؟'}));
    const inp=h('input',{class:'de',dir:'ltr',lang:'de',type:'text',autocomplete:'off',autocorrect:'off',spellcheck:'false','aria-label':'الإجابة'});
    const check=()=>{const a=norm(inp.value),t=norm(label(it)),t2=t.replace(LANG.re.articleSp,'');const ok=a===t||(it.k==='w'&&a===t2&&!LANG.re.articleSp.test(t))||(it.k==='w'&&a.replace(LANG.re.articleSp,'')===t2&&a!==t2);inp.disabled=true;
      const art=it.k==='w'&&a.replace(LANG.re.articleSp,'')===t2&&a!==t&&LANG.re.articleSp.test(t);
      done(ok,ok?timedGrade():(art?2:1),art&&!ok?h('p',{class:'why',text:'الكلمة صحيحة لكن الأداة (der/die/das) خاطئة.'}):null,{fix:then=>D.fixTyped(fb.lastElementChild,v=>norm(v)===norm(label(it)),then)})};
    const form=h('form',{class:'answer',onsubmit:e=>{e.preventDefault();if(inp.value.trim())check()}},inp,h('button',{class:'btn',type:'submit',text:'تحقّقي'}));
    card.append(form);setTimeout(()=>inp.focus(),50);
  }
  if(it.mode==='cloze'){
    const full=String(it.cloze.sentence_de).replace(/_{2,}/,it.cloze.answer);const czAr=h('p',{class:'why',text:D.trFix?D.trFix(full,it.cloze.ar||''):(it.cloze.ar||'')});
    card.append(de('div',it.cloze.sentence_de,'gap'),czAr,it.cloze.ar&&D.transBtn?D.transBtn(()=>({de:full,ar:czAr.textContent}),nu=>{czAr.textContent=nu}):null,h('p',{class:'why',text:'الكلمة المطلوبة: '+(x.ar||'')}));
    const inp=h('input',{class:'de',dir:'ltr',lang:'de',type:'text',autocomplete:'off',autocorrect:'off',spellcheck:'false','aria-label':'الكلمة الناقصة'});
    card.append(h('form',{class:'answer',onsubmit:e=>{e.preventDefault();const a=norm(inp.value);if(!a)return;inp.disabled=true;const ok=a===norm(it.cloze.answer)||a===norm(String(it.cloze.answer).replace(LANG.re.articleSpI,''));const near=!ok&&stemRe(x.de).test(inp.value);done(ok,ok?timedGrade():near?2:1,h('p',{class:'why',text:'الجملة كاملة: '+it.cloze.sentence_de.replace('___',it.cloze.answer)}),{fix:then=>D.fixTyped(fb.lastElementChild,v=>norm(v)===norm(it.cloze.answer)||norm(v)===norm(String(it.cloze.answer).replace(LANG.re.articleSpI,'')),then)})}},inp,h('button',{class:'btn',type:'submit',text:'تحقّقي'})));
    setTimeout(()=>inp.focus(),50);
  }
  if(it.mode==='use'){
    const target=label(it);
    card.append(de('div',target,'front'),h('p',{class:'why',text:it.k==='m'?'اكتبي جملة جديدة من تأليفكِ تستخدمين فيها هذه الصيغة الصحيحة.':`اكتبي جملة جديدة من حياتكِ تستخدمين فيها هذه الكلمة (${x.ar||''}).`}));
    const ta=h('textarea',{class:'de',dir:'ltr',lang:'de',rows:'2',spellcheck:'false',autocomplete:'off','aria-label':'جملتكِ'});
    const btn=h('button',{class:'btn',type:'button',text:'قيّمي جملتي',onclick:async()=>{const txt=ta.value.trim();if(txt.split(/\s+/).length<3){toast('اكتبي جملة كاملة');return}btn.disabled=true;btn.textContent='…';
      try{const{ok,g,extra}=await checkUse(target,txt);
        ta.disabled=true;btn.remove();done(ok,g,extra,{long:true});
      }catch(e){btn.disabled=false;btn.textContent='قيّمي جملتي';toast(D.failMsg(e))}}});
    card.append(ta,btn);
  }
  box.replaceChildren(steps,brk,card,fb);
}
/* every card already answered has its new date; the rest of the round comes back */
D.rest.kind('cards',d=>{D.show('review','cards');box=box||$('#r-cards');const l=items().filter(it=>d.ids.includes(it.k+':'+it.x.id));if(l.length)start(l.sort((a,b)=>d.ids.indexOf(a.k+':'+a.x.id)-d.ids.indexOf(b.k+':'+b.x.id)))});
D.memSharedCloze=sharedCloze;D.memGrade=grade;D.memR=R;D.memDueAt=dueAt;D.memM=M;
D.memStart=(list,o)=>{box=box||$('#r-cards');return start(list,o)};
/* a session with the dictionary words only: due ones, else weak ones */
D.memDictList=()=>{
  if(!D.dictCards)return[];const all=items().filter(it=>it.k==='w'&&D.dictCards.isDict(it.x));
  const due=all.filter(it=>dueAt(M(it.x))<=Date.now()+2*3600e3).sort((a,b)=>risk(a)-risk(b));return due.length?due:all.filter(weakOf)};
D.memStartDict=()=>{
  if(!D.dictCards)return false;D.dictCards.promote();const list=D.memDictList();
  if(!list.length)return false;box=box||$('#r-cards');start(list);return true};
})();
