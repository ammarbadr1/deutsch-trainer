/* competency.js — Real competency measurement on the CEFR scale (A1–C2).
   Five competencies: fluent speaking, understanding native speech, writing, reading, novel situations.
   Each has a continuous ability θ (0–6: 0=start A1 … 5=start C2, 6=top C2) that moves ONLY with evidence
   of performance: practice results (small Elo-style updates weighted by the level of the task) and
   dedicated performance checks (strong updates). App usage, days, clicks and XP never change it. */
(()=>{
'use strict';
const D=window.DT,{$,h,de,store,norm,toast,LEVELS,LV,S,today}=D;
const DIMS=[
  {id:'speak',t:'التحدّث بطلاقة',d:'أن تتكلّمي بعفوية ووضوح ودقّة دون توقّف طويل'},
  {id:'listen',t:'فهم المتحدّثين الأصليين',d:'أن تفهمي الكلام الطبيعي بسرعته الحقيقية'},
  {id:'write',t:'الكتابة',d:'أن تكتبي رسائل ونصوصاً مفهومة ومنظّمة وصحيحة'},
  {id:'read',t:'القراءة',d:'أن تفهمي النصوص الحقيقية بسرعة مناسبة'},
  {id:'adapt',t:'التعامل مع مواقف جديدة',d:'أن تتصرّفي في موقف لم تتدرّبي عليه وتجدي الكلمات'}
];
const CANDO={
 speak:['تقدّمين نفسكِ وتجيبين بجمل بسيطة جداً عن أمور مألوفة','تتحدّثين عن يومكِ وعائلتكِ وعملكِ بجمل بسيطة مترابطة','تحكين تجربة وتعبّرين عن رأيكِ وتبرّرينه في مواضيع يومية','تتحدّثين بطلاقة نسبية ومباشرة عن مواضيع متنوعة وتناقشين المزايا والعيوب','تعبّرين بطلاقة وعفوية عن أفكار معقّدة دون بحث واضح عن الكلمات','تعبّرين بدقّة ورشاقة عن أدقّ الفروق في المعنى'],
 listen:['تفهمين كلمات وعبارات مألوفة جداً إذا قيلت ببطء ووضوح','تفهمين إعلانات ورسائل قصيرة وواضحة عن أمور يومية','تفهمين النقاط الأساسية في كلام واضح عن موضوعات مألوفة','تفهمين معظم الأخبار والبرامج والمحادثات بالسرعة الطبيعية','تفهمين كلاماً طويلاً غير منظّم بوضوح، مع تعابير عامية','تفهمين أي كلام، حتى السريع وباللهجات، دون صعوبة'],
 write:['تكتبين بطاقة قصيرة وتملئين استمارة ببياناتكِ','تكتبين رسالة قصيرة بسيطة عن حاجات يومية','تكتبين نصاً مترابطاً ورسالة شخصية أو نصف رسمية تصفين فيها تجربة','تكتبين نصاً واضحاً مفصّلاً تعرضين فيه حججاً مع وضدّ','تكتبين نصوصاً منظّمة عن مواضيع معقّدة بأسلوب مناسب للقارئ','تكتبين نصوصاً معقّدة بأسلوب سلس ودقيق'],
 read:['تفهمين أسماء وكلمات وجملاً بسيطة جداً في لافتات وإعلانات','تفهمين نصوصاً قصيرة بسيطة: إعلانات، قوائم، رسائل شخصية','تفهمين نصوصاً يومية ورسائل تصف أحداثاً ومشاعر','تفهمين مقالات وتقارير عن قضايا معاصرة','تفهمين نصوصاً طويلة ومعقّدة ونصوصاً متخصّصة','تفهمين بسهولة كل أنواع النصوص المكتوبة تقريباً'],
 adapt:['تتعاملين مع موقف بسيط إذا ساعدكِ الطرف الآخر وتحدّث ببطء','تتدبّرين مواقف يومية متوقّعة (شراء، موعد) بعبارات محفوظة','تتعاملين مع معظم المواقف غير المتوقّعة في الحياة اليومية وتطلبين التوضيح','تتصرّفين بثقة في مواقف غير مألوفة وتعيدين صياغة ما لا تعرفينه','تتعاملين بمرونة مع مواقف معقّدة ورسمية وتستخدمين استراتيجيات ذكية','تتعاملين مع أي موقف ببراعة كما يفعل المتحدّث الأصلي']
};
const KEY='dt_comp_v1';
const load=()=>{const c=store.get(KEY,null);if(c&&c.dims)return c;const p=D.P();const base=Math.max(0,LV.indexOf(p.level||'A2'))+0.4;const dims={};for(const x of DIMS)dims[x.id]={theta:base,n:0,checks:[],hist:[[today(),+base.toFixed(2)]],seed:true};return{dims}};
const save=c=>{store.set(KEY,c);D.emit()};
const lvlOf=th=>{const i=Math.max(0,Math.min(5,Math.floor(th)));const f=Math.max(0,Math.min(.999,th-i));return{lv:LV[i],i,sub:f<1/3?1:f<2/3?2:3,f}};
const fmt=th=>{const x=lvlOf(th);return`${x.lv}.${x.sub}`};
const SUB_AR=['','بداية','منتصف','نهاية'];
function confidence(d){const lastCheck=d.checks.length?d.checks[d.checks.length-1].t:0;const age=(Date.now()-lastCheck)/864e5;const c=(d.checks.length?Math.min(.75,.45+.15*d.checks.length)*(age<21?1:age<60?.8:.6):0)+Math.min(.25,d.n*.02);return Math.min(1,c)}
const CONF_AR=c=>c>=.7?'موثوق':c>=.4?'متوسط':'مبدئي';
function push(c,dim,th){const d=c.dims[dim];d.theta=Math.max(0,Math.min(6,th));const t=today();const last=d.hist[d.hist.length-1];if(last&&last[0]===t)last[1]=+d.theta.toFixed(2);else d.hist.push([t,+d.theta.toFixed(2)]);if(d.hist.length>120)d.hist=d.hist.slice(-120)}

/* evidence from practice: Elo-style, weighted by task level */
function practice(dim,score,lvl,w=1){
  const c=load();const d=c.dims[dim];if(!d)return;const b=Math.max(0,LV.indexOf(lvl||D.P().level||'A2'))+0.5;
  const E=1/(1+Math.exp(-((d.theta-b)*2.5+1.1)));const p=score/100;const K=0.32/Math.sqrt(1+d.n/6)*w*(d.checks.length?.6:1);
  push(c,dim,d.theta+K*(p-E));d.n++;d.seed=false;save(c);
}
D.onScore((skill,score,extra)=>{
  if(extra&&(extra.comp||extra.revised))return; // already handled by a competency check / a revised score is not a new observation
  const lvl=extra&&extra.lvl;
  if(skill==='listen')practice('listen',score,lvl);
  else if(skill==='read')practice('read',score,lvl,extra.lesson?.5:1);
  else if(skill==='write')practice('write',score,lvl,extra&&extra.story?.6:1);
  if(extra&&extra.story&&(skill==='write'||skill==='speak'))practice('adapt',score,lvl,.6);
  if(skill==='speak'&&!(extra&&extra.pron)){practice('speak',score,lvl,extra&&extra.live?1.3:1);if(extra&&(extra.live||extra.exam==='dtz3'))practice('adapt',score,lvl,.7)}
});
function check(dim,theta,details){D.activityDone&&D.activityDone('progress');const c=load();const d=c.dims[dim];const prior=d.checks.length||!d.seed?d.theta:theta;push(c,dim,d.checks.length?0.3*prior+0.7*theta:0.15*prior+0.85*theta);d.checks.push({t:Date.now(),theta:+theta.toFixed(2),details});d.seed=false;if(d.checks.length>30)d.checks=d.checks.slice(-30);save(c);D.addScore(dim==='adapt'?'speak':dim,Math.round(Math.min(100,theta/6*100)),{comp:true,dim});D.gainXP(25)}
const thetaFrom=(level,sub)=>{const i=Math.max(0,LV.indexOf(String(level).slice(0,2)));const s=Math.max(1,Math.min(3,+sub||+(String(level).split('.')[1])||2));return i+(s-.5)/3};

/* =================== views =================== */
let box=null;
D.compShow=el=>{box=el||box;if(box)overview()};
function overview(){
  const c=load();box.replaceChildren();
  const overall=(()=>{const ts=DIMS.map(x=>c.dims[x.id].theta).sort((a,b)=>a-b);return ts[Math.floor(ts.length/2)]})();
  const known=d=>!d.seed||d.checks.length>0,any=DIMS.some(x=>known(c.dims[x.id]));
  box.append(any?h('div',{class:'lvlhero'},h('div',{class:'lv de',text:fmt(overall)}),h('div',{style:'flex:1;min-width:200px'},h('p',{style:'font-weight:700;font-size:18px',text:'كفاءتكِ الحقيقية'}),
    h('p',{style:'opacity:.85',text:'تقيس قدرتكِ الفعلية على استخدام اللغة، لا عدد الأيام أو النقاط. تتغيّر فقط عندما تؤدّين مهمة لغوية: تمرين أو اختبار كفاءة.'})))
   :h('div',{class:'lvlhero'},h('div',{class:'lv de',text:'?'}),h('div',{style:'flex:1;min-width:200px'},h('p',{style:'font-weight:700;font-size:18px',text:'لم نقِس كفاءتكِ بعد'}),
    h('p',{style:'opacity:.85',text:'المستوى الذي اخترتِه في البداية نقطة انطلاق فقط. ستظهر كفاءتكِ هنا بعد أول تمرين أو اختبار قصير.'}),
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'ابدئي باختبار القراءة (3 دقائق)',onclick:()=>RUN.read()})))),
    any?grid(c):null,
    h('h3',{text:'اختبارات الكفاءة',style:'margin:16px 0 6px'}),
    h('p',{class:'why',text:'مهام قصيرة (3–6 دقائق) تقيس الأداء الحقيقي. يُنصح بإعادتها كل أسبوعين تقريباً لتبقى الخريطة دقيقة.'}),
    h('div',{class:'weak'},DIMS.map(x=>{const d=c.dims[x.id];const last=d.checks[d.checks.length-1];const days=last?Math.round((Date.now()-last.t)/864e5):null;
      return h('div',{class:'wk'},h('div',{class:'acts',style:'margin:0;justify-content:space-between;align-items:baseline'},h('b',{text:x.t}),h('span',{class:'de badge',text:known(d)?fmt(d.theta):'—'})),
        h('p',{class:'why',style:'margin:4px 0',text:x.d}),
        h('p',{class:'hint',style:'margin:0',text:last?`آخر اختبار: ${days?'قبل '+D.n(days,'yawm'):'اليوم'} · الثقة في التقدير: ${CONF_AR(confidence(d))}`:d.seed?'لم تُختبَر بعد':'لم تُختبَر بعد · التقدير من التمارين فقط'}),
        h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:last&&days<14?'أعيدي الاختبار':'اختبري الآن',onclick:()=>RUN[x.id]()})))})),
    any?history(c):null);
}
function grid(c){
  const g=h('div',{class:'cgrid'},h('div',{class:'cgh'}),...LV.map(l=>h('div',{class:'cgh de',text:l})));
  for(const x of DIMS){const d=c.dims[x.id];const L=lvlOf(d.theta);const conf=confidence(d);
    g.append(h('div',{class:'cl',text:x.t}));
    for(let i=0;i<6;i++){const fill=Math.max(0,Math.min(1,d.theta-i));g.append(h('div',{class:'cc'+(i===L.i?' cur':''),title:CANDO[x.id][i]},h('i',{style:`width:${fill*100}%;opacity:${.45+.55*conf}`}),i===L.i?h('b',{class:'de',text:'●'}):null))}
  }
  const next=DIMS.map(x=>{const L=lvlOf(load().dims[x.id].theta);const ni=Math.min(5,L.i+(L.sub===3?1:0));return h('div',{class:'exm'},h('div',{},h('b',{text:x.t+' — '}),h('span',{class:'de',text:`${L.lv} (${SUB_AR[L.sub]})`}),h('div',{class:'why',style:'margin:0',text:'تستطيعين الآن: '+CANDO[x.id][L.i]}),L.i<5?h('div',{style:'margin:2px 0 0;font-size:14px',text:'هدفكِ التالي ('+LV[L.i+1]+'): '+CANDO[x.id][L.i+1]}):null))});
  return h('div',{},h('h3',{text:'خريطة CEFR',style:'margin:14px 0 6px'}),g,h('p',{class:'hint',text:'الشريط يمتلئ داخل كل مستوى حسب موقعكِ فيه (بداية، منتصف، نهاية). الشفافية تعني ثقة أقل في التقدير.'}),h('div',{class:'examples'},next));
}
function history(c){
  const W=340,H=150;const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('class','chist');svg.setAttribute('role','img');svg.setAttribute('aria-label','تطوّر الكفاءة');
  const all=DIMS.flatMap(x=>c.dims[x.id].hist.map(p=>p[0]));const days=[...new Set(all)].sort();if(days.length<2)return h('p',{class:'hint',text:'سيظهر منحنى التطوّر بعد أكثر من يوم من التمارين والاختبارات.'});
  const t0=new Date(days[0]).getTime(),t1=new Date(days[days.length-1]).getTime()||t0+1;const X=d=>20+(new Date(d).getTime()-t0)/(t1-t0||1)*(W-30),Y=th=>H-14-th/6*(H-24);
  for(let i=0;i<=6;i++){const l=document.createElementNS(svg.namespaceURI,'line');l.setAttribute('x1',20);l.setAttribute('x2',W-10);l.setAttribute('y1',Y(i));l.setAttribute('y2',Y(i));l.setAttribute('class','gl');svg.append(l);if(i<6){const t=document.createElementNS(svg.namespaceURI,'text');t.setAttribute('x',2);t.setAttribute('y',Y(i+.5)+4);t.textContent=LV[i];svg.append(t)}}
  const COL=['#151515','#e0a800','#1f7a4d','#c8102e','#5b6bd6'];
  DIMS.forEach((x,k)=>{const pts=c.dims[x.id].hist.map(p=>`${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');const pl=document.createElementNS(svg.namespaceURI,'polyline');pl.setAttribute('points',pts);pl.setAttribute('fill','none');pl.setAttribute('stroke',COL[k]);pl.setAttribute('stroke-width','2.5');svg.append(pl)});
  return h('div',{},h('h3',{text:'تطوّر الكفاءة',style:'margin:16px 0 6px'}),h('div',{class:'plotwrap'},svg,h('div',{class:'legend'},DIMS.map((x,k)=>h('span',{class:'lg',style:`--c:${COL[k]}`,text:x.t})))));
}

/* =================== performance checks =================== */
const area=()=>box;
const head=(t,d)=>h('div',{class:'task-card'},h('h3',{text:t}),h('p',{style:'margin:0',text:d}));
const back=()=>h('button',{class:'mini',type:'button',text:'← خريطة الكفاءة',onclick:overview});
const curTheta=dim=>load().dims[dim].theta;
const curLv=dim=>LV[Math.max(0,Math.min(5,Math.floor(curTheta(dim))))];
function resultView(dim,theta,lines){
  const x=DIMS.find(d=>d.id===dim);const L=lvlOf(theta);
  area().append(h('div',{class:'lvlhero',style:'margin-top:12px'},h('div',{class:'lv de',text:fmt(theta)}),h('div',{style:'flex:1;min-width:200px'},h('p',{style:'font-weight:700;font-size:18px',text:`${x.t}: ${L.lv} (${SUB_AR[L.sub]})`}),h('p',{style:'opacity:.85',text:'تستطيعين: '+CANDO[dim][L.i]}))),
    lines||null,h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'خريطة الكفاءة',onclick:overview})));
  area().lastChild.scrollIntoView({block:'center'});
}
const need=()=>{if(!S.key){toast(D.failMsg({code:'no_key'}));return false}return true};

/* 1) speaking: 60–90 s spontaneous monologue, local fluency metrics + Gemini rubric */
async function speakCheck(){
  if(!need())return;D.activityStart&&D.activityStart('progress','اختبار التحدّث');if(!D.rec){toast('افتحي تبويب النطق مرة واحدة أولاً');return}
  const lv=curLv('speak');const a=area();a.replaceChildren(back(),h('div',{class:'typing',text:'أجهّز موضوعاً…'}));
  let task;try{task=await D.ask(`${D.persona()} Erstelle eine Sprechaufgabe für einen freien Monolog (60–90 Sekunden), die Niveau ${lv} und eine Stufe darüber sichtbar macht. Thema aus ihrem Alltag oder ihren Zielen, aber nicht auswendig lernbar. Gib NUR JSON: {"task_ar":"","task_de":"","points_de":["3 Leitpunkte"]}`,{temp:.9})}catch(e){a.replaceChildren(back(),h('div',{class:'empty',text:D.failMsg(e)}));return}
  const time=h('span',{class:'calltime de',text:'0 s'}),status=h('p',{class:'callstate',text:'خذي 20 ثانية للتفكير، ثم اضغطي وتكلّمي دون توقّف طويل'});
  const rec=h('button',{class:'callbtn rec',type:'button','aria-label':'ابدئي التسجيل'},h('span',{class:'dot'}));
  a.replaceChildren(back(),head('اختبار التحدّث بطلاقة','تتكلّمين 60–90 ثانية بشكل عفوي. لا قراءة ولا كتابة مسبقة: نقيس الطلاقة والدقّة والمدى اللغوي والترابط.'),
    h('div',{class:'task-card'},h('p',{style:'font-weight:700',text:task.task_ar}),de('p',task.task_de,'why'),h('ul',{},(task.points_de||[]).map(p=>de('li',p)))),
    h('div',{class:'call'},rec,h('div',{style:'flex:1'},status,time)));
  let timer;
  rec.addEventListener('click',async()=>{
    if(D.rec.state.on){clearInterval(timer);rec.classList.remove('on');const{data,rate}=D.rec.stop();const sec=data.length/rate;if(sec<25){status.textContent='التسجيل قصير جداً (أقل من 25 ثانية). حاولي مرة أخرى.';return}
      status.textContent='أحلّل كلامكِ…';const x16=D.rec.resample(data,rate,16000);const an=D.rec.analyze(x16);
      try{const r=await D.ask(`Du bist zertifizierte Prüferin für mündliche Prüfungen nach GER (Goethe/telc). ${D.persona()} Aufgabe: ${task.task_de}. Bewerte die Aufnahme (freier Monolog) streng nach den GER-Kriterien Spektrum, Korrektheit, Flüssigkeit, Kohärenz. Akustische Messwerte: Sprechzeit ${an?an.speech.toFixed(1):'?'} s von ${sec.toFixed(1)} s, Pausen über 0,25 s: ${an?an.pauses:'?'}. Wenn die Aufnahme leer/unverständlich ist: "audio_ok": false.
Gib NUR JSON: {"audio_ok":true,"transcript":"","level":"A1|A2|B1|B2|C1|C2","sub":1,"criteria":{"range":0,"accuracy":0,"fluency":0,"coherence":0},"wpm":0,"evidence_ar":["2–3 konkrete Beobachtungen auf Arabisch"],"next_ar":"was sie für die nächste Stufe braucht"} — sub: 1=unteres, 2=mittleres, 3=oberes Drittel der Stufe; criteria je 0–5.`,{parts:[{inlineData:{mimeType:'audio/wav',data:D.rec.b64(D.rec.wav16(x16,16000))}}],temp:.1});
        if(r.audio_ok===false){status.textContent='لم يكن التسجيل واضحاً. حاولي في مكان هادئ.';return}
        const th=thetaFrom(r.level,r.sub);const words=(r.transcript||'').split(/\s+/).filter(Boolean).length;let wpm=an&&an.speech>5?Math.round(words/(an.speech/60)):r.wpm;if(!(wpm>=30&&wpm<=260))wpm=r.wpm>=30&&r.wpm<=260?r.wpm:null;const ppm=an?Math.round(an.pauses/(sec/60)):null;
        check('speak',th,{wpm,ppm,criteria:r.criteria});status.textContent='النتيجة جاهزة';
        resultView('speak',th,h('div',{},h('div',{class:'kpis pl-kpis'},h('div',{class:'kpi'},h('b',{class:'de',text:wpm||'—'}),h('span',{text:'كلمة في الدقيقة'})),h('div',{class:'kpi'},h('b',{text:ppm!=null&&ppm<=60?ppm:'—'}),h('span',{text:'وقفة في الدقيقة'}))),
          h('div',{class:'crit'},Object.entries({range:'المدى اللغوي',accuracy:'الدقّة',fluency:'الطلاقة',coherence:'الترابط'}).map(([k,t])=>h('div',{class:'crow'},h('b',{text:t}),h('div',{class:'bar'},h('i',{style:`width:${((r.criteria||{})[k]||0)/5*100}%`})),h('span',{text:((r.criteria||{})[k]??'—')+'/5'})))),
          h('ul',{},(r.evidence_ar||[]).map(t=>h('li',{text:t}))),r.next_ar?h('p',{class:'tip',text:'للمستوى التالي: '+r.next_ar}):null,
          r.transcript?h('details',{},h('summary',{text:'ما قلتِه'}),de('div',r.transcript,'text')):null));
      }catch(e){status.textContent=D.failMsg(e)}
      return}
    try{await D.rec.start()}catch{status.textContent='الميكروفون غير مسموح.';return}
    rec.classList.add('on');status.textContent='أسجّل… تكلّمي، ثم اضغطي للإنهاء (حتى 90 ثانية)';const t0=Date.now();timer=setInterval(()=>{const s=Math.round((Date.now()-t0)/1000);time.textContent=s+' s';if(s>=90)rec.click()},500);
  });
}

/* adaptive staged check (listening & reading) */
async function staged(dim){
  const st={L:curLv(dim),res:{},n:0,ok:0,tot:0,words:0,secs:0};
  /* listening clips and reading texts come from the reviewed bank (js/bank-*.js; clips with recorded audio when it exists); Gemini only writes a level the bank has no unseen item for */
  const cat=dim==='listen'?'comp':'compRead';
  const bank=L=>D.bankPick?D.bankPick(cat,L,'',''):null;
  if(!(D.BANK&&LV.every(l=>D.BANK[l]&&(D.BANK[l][cat]||[]).length))&&!need())return;
  D.activityStart&&D.activityStart('progress','اختبار الكفاءة');const a=area();
  a.replaceChildren(back(),dim==='listen'?head('اختبار فهم المتحدّثين الأصليين','مقاطع بسرعة الكلام الطبيعية، مع لغة عامية وتردّد كما في الحياة. لا إبطاء، ويُسمح بالاستماع مرتين فقط. تصبح المقاطع أصعب أو أسهل حسب إجاباتكِ.'):head('اختبار القراءة','نصوص حقيقية الطابع تزداد صعوبة. نقيس الفهم وسرعة القراءة معاً.'));
  const box2=h('div',{class:'s-area'});a.append(box2);
  async function stage(){
    st.n++;box2.replaceChildren(h('div',{class:'typing',text:`المرحلة ${st.n}…`}));let r;
    try{r=bank(st.L)||await D.ask(dim==='listen'?`Erstelle einen authentischen Hörtext auf GER-Niveau ${st.L}: ein natürliches Alltagsgespräch oder eine Durchsage/Mailbox-Nachricht, wie Muttersprachler wirklich sprechen (Füllwörter wie "also", "naja", Verkürzungen wie "hab", "'n", "gibt's", Selbstkorrekturen), ${['A1','A2'].includes(st.L)?'60–90':'110–160'} Wörter. Dann 3 Fragen auf Arabisch (Multiple Choice, 3 Optionen) zu Details und Absicht, passend zu ${st.L}.${D.textRules(st.L,{plan:false})}
Gib NUR JSON: {"lines":[{"speaker":"A|B|-","de":""}],"questions":[{"type":"mc","q_ar":"","options_ar":["","",""],"answer":0,"explain_ar":""}]}`:`Erstelle einen authentisch wirkenden Lesetext auf GER-Niveau ${st.L} (z. B. Artikel, Brief, Anzeige, Forumsbeitrag; ${['A1','A2'].includes(st.L)?'80–120':'180–260'} Wörter). Dann 3 Fragen auf Arabisch (Multiple Choice, 3 Optionen) zu Details, Hauptaussage und Absicht, passend zu ${st.L}.${D.textRules(st.L,{plan:false})}
Gib NUR JSON: {"title_de":"","text_de":"","questions":[{"type":"mc","q_ar":"","options_ar":["","",""],"answer":0,"explain_ar":""}]}`,{temp:.7})}catch(e){box2.replaceChildren(h('div',{class:'empty',text:D.failMsg(e)}));return}
    box2.replaceChildren(h('p',{class:'why',text:`المرحلة ${st.n}`}));
    let t0=Date.now();
    if(dim==='listen'){
      const txt=(r.lines||[]).map(l=>l.de).join(' ');let plays=0;
      const clip=r._id&&D.courseAudio?await D.courseAudio(r._id,r.lines).catch(()=>null):null;
      const ref=!clip&&D.nativeRef?await D.nativeRef(txt).catch(()=>null):null;
      const pb=h('button',{class:'btn',type:'button',text:'▶ استمعي (مرتان كحدّ أقصى)',onclick:async()=>{if(plays>=2)return;plays++;pb.disabled=true;
        if(clip&&await D.playClip(clip,{rate:1})){}else if(ref&&D.rec)D.rec.play(ref.data,ref.rate);else{const vs=(speechSynthesis.getVoices()||[]).filter(v=>/^de/i.test(v.lang));const spk={};let k=0;for(const l of r.lines||[]){const s=l.speaker||'-';if(!(s in spk))spk[s]=vs.length?vs[(k++)%vs.length].name:'';await D.speak(l.de,{rate:1.05,voice:spk[s]})}}
        pb.disabled=plays>=2;pb.textContent=plays>=2?'انتهت مرات الاستماع':'▶ استمعي مرة أخيرة'}});
      box2.append(h('div',{class:'player'},pb));
    }else{box2.append(de('h3',r.title_de||''),h('div',{class:'text de'},r.text_de||''));st.words+=(r.text_de||'').split(/\s+/).length}
    let cur=null;
    box2.append(D.questionsBlock(r.questions||[],(sc,ok,{n,prev}={})=>{
      if(prev&&cur){st.ok+=ok-cur.ok;st.tot+=n-cur.n;cur={ok,n};return}
      cur={ok,n};st.secs+=(Date.now()-t0)/1000;st.ok+=ok;st.tot+=n;const i=LV.indexOf(st.L);
      if(dim==='listen')box2.append(h('details',{},h('summary',{text:'النص المسموع'}),h('div',{class:'text de'},(r.lines||[]).map(l=>h('span',{class:'line'},l.speaker&&l.speaker!=='-'?l.speaker+': ':'',l.de)))));
      const next=h('button',{class:'btn',type:'button',text:'متابعة'});box2.append(next);
      next.addEventListener('click',()=>{const {ok,n}=cur;
        if(n>=2&&ok===n){st.res[st.L]='pass';if(i<5&&st.res[LV[i+1]]!=='fail'&&st.n<4){st.L=LV[i+1];return stage()}return done()}
        if(ok>=Math.ceil(n/2)&&ok>0){st.res[st.L]='part';return done()}
        st.res[st.L]='fail';if(i>0&&!LV.slice(0,i).some(l=>st.res[l])&&st.n<4){st.L=LV[i-1];return stage()}return done()});
    },{text:dim==='listen'?(r.lines||[]).map(l=>(l.speaker&&l.speaker!=='-'?l.speaker+': ':'')+l.de).join('\n'):r.text_de,level:st.L}));
  }
  function done(){
    const passed=LV.filter(l=>st.res[l]==='pass'),part=LV.filter(l=>st.res[l]==='part');
    let th;if(part.length){th=LV.indexOf(part[part.length-1])+.5}else if(passed.length){const top=LV.indexOf(passed[passed.length-1]);th=top+(st.res[LV[top+1]]==='fail'?.85:.7)}else{const low=LV.find(l=>st.res[l]==='fail');th=Math.max(0,LV.indexOf(low)-.4)}
    let extra=null;
    if(dim==='read'&&st.secs>0){const wpm=Math.round(st.words/(st.secs/60));extra=h('div',{class:'kpis pl-kpis'},h('div',{class:'kpi'},h('b',{class:'de',text:wpm>=20&&wpm<=600?wpm:'—'}),h('span',{text:'كلمة في الدقيقة (مع الإجابة)'})),h('div',{class:'kpi'},h('b',{text:`${st.ok}/${st.tot}`}),h('span',{text:'إجابات صحيحة'})))}
    else extra=h('div',{class:'kpis pl-kpis'},h('div',{class:'kpi'},h('b',{text:`${st.ok}/${st.tot}`}),h('span',{text:'إجابات صحيحة'})),h('div',{class:'kpi'},h('b',{text:st.n}),h('span',{text:'مقاطع'})));
    check(dim,Math.min(6,th),{ok:st.ok,tot:st.tot,stages:st.res});box2.replaceChildren();resultView(dim,th,extra);
  }
  stage();
}

/* writing: level-targeted task, CEFR rubric */
async function writeCheck(){
  if(!need())return;D.activityStart&&D.activityStart('progress','اختبار الكتابة');const lv=curLv('write');const nx=LV[Math.min(5,LV.indexOf(lv)+1)];const a=area();a.replaceChildren(back(),h('div',{class:'typing',text:'أجهّز المهمة…'}));
  let t;try{t=await D.ask(`${D.persona()} Erstelle eine Schreibaufgabe, die zwischen ${lv} und ${nx} trennt (realistische Kommunikationssituation, 3–4 Leitpunkte, darunter einer, der eine Begründung oder Meinung verlangt). Gib NUR JSON: {"situation_ar":"","situation_de":"","points_de":[""],"words":"z. B. 80–120"}`,{temp:.8})}catch(e){a.replaceChildren(back(),h('div',{class:'empty',text:D.failMsg(e)}));return}
  const ta=h('textarea',{class:'de',dir:'ltr',lang:'de',spellcheck:'false',autocomplete:'off',autocorrect:'off',rows:'9','aria-label':'نصّكِ'});const wc=h('div',{class:'wc'});ta.addEventListener('input',()=>wc.textContent=(ta.value.trim()?ta.value.trim().split(/\s+/).length:0)+' كلمة');
  const btn=h('button',{class:'btn',type:'button',text:'قيّمي مستواي',onclick:async()=>{const txt=ta.value.trim();if(txt.split(/\s+/).length<25){toast('اكتبي 25 كلمة على الأقل');return}btn.disabled=true;btn.textContent='…';
    try{const r=await D.ask(`Du bist zertifizierte Prüferin für Schreiben nach GER. Aufgabe: ${t.situation_de} Leitpunkte: ${(t.points_de||[]).join('; ')}. Text:\n"""${txt}"""\nBewerte, welches GER-Niveau dieser Text zeigt (nicht welches Niveau die Aufgabe hatte), nach Erfüllung, Kohärenz, Spektrum, Korrektheit.
Gib NUR JSON: {"level":"A1|A2|B1|B2|C1|C2","sub":1,"criteria":{"task":0,"coherence":0,"range":0,"accuracy":0},"evidence_ar":["2–3 konkrete Beobachtungen"],"next_ar":""} — criteria 0–5, sub 1–3.`,{temp:.1});
      const th=thetaFrom(r.level,r.sub);check('write',th,{criteria:r.criteria});btn.remove();ta.disabled=true;
      resultView('write',th,h('div',{},h('div',{class:'crit'},Object.entries({task:'تنفيذ المهمة',coherence:'الترابط',range:'المدى اللغوي',accuracy:'الدقّة'}).map(([k,n])=>h('div',{class:'crow'},h('b',{text:n}),h('div',{class:'bar'},h('i',{style:`width:${((r.criteria||{})[k]||0)/5*100}%`})),h('span',{text:((r.criteria||{})[k]??'—')+'/5'})))),h('ul',{},(r.evidence_ar||[]).map(x=>h('li',{text:x}))),r.next_ar?h('p',{class:'tip',text:'للمستوى التالي: '+r.next_ar}):null));
    }catch(e){btn.disabled=false;btn.textContent='قيّمي مستواي';toast(D.failMsg(e))}}});
  a.replaceChildren(back(),head('اختبار الكتابة','مهمة واقعية بين مستواكِ والمستوى الذي يليه. التقييم يحدّد المستوى الذي يظهر في نصّكِ.'),h('div',{class:'task-card'},h('p',{style:'font-weight:700',text:t.situation_ar}),de('p',t.situation_de,'why'),h('ul',{},(t.points_de||[]).map(p=>de('li',p))),t.words?h('p',{class:'hint',text:'الطول التقريبي: '+t.words+' كلمة'}):null),h('div',{class:'writer'},ta,wc),btn);
}

/* novel situations: unexpected role-play with a complication */
async function adaptCheck(){
  if(!need())return;D.activityStart&&D.activityStart('progress','اختبار المواقف الجديدة');const lv=curLv('adapt');const a=area();a.replaceChildren(back(),h('div',{class:'typing',text:'أجهّز موقفاً جديداً…'}));
  const practiced=[...new Set(S.scores.map(s=>s.topic).filter(Boolean))].join(', ');
  let sc;try{sc=await D.ask(`${D.persona()} Erfinde eine realistische Alltagssituation in Deutschland, die sie wahrscheinlich NOCH NIE geübt hat (nicht: ${practiced||'—'}), mit einer unerwarteten Komplikation, die sie lösen muss (z. B. Missverständnis, Problem, Planänderung). Niveau ${lv}. Du spielst die andere Person.
Gib NUR JSON: {"situation_ar":"Situation und ihr Ziel auf Arabisch","role_de":"wer du bist","goal_de":"ihr Ziel","complication_de":"die Komplikation, die du im 2. oder 3. Beitrag einbringst","opening_de":"dein erster Satz"}`,{temp:1})}catch(e){a.replaceChildren(back(),h('div',{class:'empty',text:D.failMsg(e)}));return}
  const turns=[{r:'o',t:sc.opening_de}];const log=h('div',{class:'log'});const inp=h('textarea',{class:'de',dir:'ltr',lang:'de',rows:'2',spellcheck:'false','aria-label':'ردّكِ'});
  const send=h('button',{class:'btn',type:'button',text:'أرسلي'});
  const say=(r,t)=>{log.append(h('div',{class:'msg '+(r==='o'?'coach':'me')},de('div',t)));if(r==='o')D.speak(t,{rate:1})};
  a.replaceChildren(back(),head('اختبار المواقف الجديدة','موقف لم تتدرّبي عليه، وفيه مشكلة غير متوقّعة. لا مساعدة ولا ترجمة: نقيس قدرتكِ على التصرّف وإيجاد الكلمات وإعادة الصياغة وطلب التوضيح.'),h('div',{class:'task-card'},h('p',{style:'font-weight:700',text:sc.situation_ar})),log,h('div',{class:'composer',style:'position:static'},inp,send));
  say('o',sc.opening_de);let n=0;
  send.addEventListener('click',async()=>{const t=inp.value.trim();if(!t)return;inp.value='';say('m',t);turns.push({r:'m',t});n++;send.disabled=true;
    try{
      if(n<5){const r=await D.ask(`Rollenspiel. Du bist: ${sc.role_de}. Ihr Ziel: ${sc.goal_de}. Bringe spätestens jetzt diese Komplikation ein, falls noch nicht geschehen: ${sc.complication_de}. Sprich natürlich auf Niveau ${lv}, 1–2 Sätze, hilf ihr NICHT mit Wörtern, korrigiere nicht.\nVerlauf:\n${turns.map(x=>(x.r==='o'?'Du: ':'Sie: ')+x.t).join('\n')}\nGib NUR JSON: {"reply_de":""}`,{temp:.7});turns.push({r:'o',t:r.reply_de});say('o',r.reply_de);send.disabled=false;inp.focus();return}
      const r=await D.ask(`Bewerte nach GER, wie gut die Lernerin diese unbekannte Situation mit Komplikation bewältigt hat: Aufgabenerfüllung (Ziel erreicht?), Strategien (umschreiben, nachfragen, Lösungen vorschlagen), Angemessenheit (Höflichkeit/Register), sprachliche Mittel. Situation: ${sc.goal_de}; Komplikation: ${sc.complication_de}.\nVerlauf:\n${turns.map(x=>(x.r==='o'?'Gegenüber: ':'Lernerin: ')+x.t).join('\n')}
Gib NUR JSON: {"level":"A1|A2|B1|B2|C1|C2","sub":1,"goal_reached":true,"criteria":{"task":0,"strategies":0,"appropriateness":0,"language":0},"evidence_ar":["2–3 Beobachtungen"],"next_ar":""} — criteria 0–5.`,{temp:.1});
      const th=thetaFrom(r.level,r.sub);check('adapt',th,{criteria:r.criteria,goal:r.goal_reached});inp.disabled=true;send.remove();
      resultView('adapt',th,h('div',{},h('p',{text:r.goal_reached?'✓ حقّقتِ هدفكِ في الموقف':'✗ لم يتحقّق الهدف بالكامل'}),h('div',{class:'crit'},Object.entries({task:'إنجاز المهمة',strategies:'الاستراتيجيات',appropriateness:'الملاءمة',language:'الوسائل اللغوية'}).map(([k,t])=>h('div',{class:'crow'},h('b',{text:t}),h('div',{class:'bar'},h('i',{style:`width:${((r.criteria||{})[k]||0)/5*100}%`})),h('span',{text:((r.criteria||{})[k]??'—')+'/5'})))),h('ul',{},(r.evidence_ar||[]).map(x=>h('li',{text:x}))),r.next_ar?h('p',{class:'tip',text:'للمستوى التالي: '+r.next_ar}):null));
    }catch(e){send.disabled=false;toast(D.failMsg(e))}});
  inp.focus();
}
const RUN={speak:speakCheck,listen:()=>staged('listen'),read:()=>staged('read'),write:writeCheck,adapt:adaptCheck};
D.compRun=id=>RUN[id]&&RUN[id]();
D.compSummary=()=>{const c=load();return DIMS.map(x=>({id:x.id,t:x.t,theta:c.dims[x.id].theta,fmt:fmt(c.dims[x.id].theta),conf:confidence(c.dims[x.id])}))};
D.compSeedFromPlacement=lv=>{const c=load();for(const x of DIMS){const d=c.dims[x.id];if(d.seed||!d.checks.length){d.theta=LV.indexOf(lv)+.4;d.hist=[[today(),+d.theta.toFixed(2)]]}}save(c)};
})();
