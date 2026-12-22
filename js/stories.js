/* stories.js — Interactive stories: the learner is the protagonist, characters speak German,
   decisions need understanding (one option in each choice reveals a misunderstanding), some decisions are
   free speech/writing that characters react to, and the story's language level adapts as the story goes on. */
(()=>{
'use strict';
const D=window.DT,{$,h,de,store,toast,LV,S,shuffle}=D;
const KEY='dt_stories_v1';
const all=()=>store.get(KEY,[]);
const upd=s=>{s.upd=Date.now();const a=all().filter(x=>x.id!==s.id);a.unshift(s);store.set(KEY,a.slice(0,8))};
const del=id=>store.set(KEY,all().filter(x=>x.id!==id));

const WORLDS=LANG.WORLDS;
const STYLE=LANG.STYLE;
const lvOf=th=>{const i=Math.max(0,Math.min(5,Math.floor(th)));const f=Math.max(0,Math.min(.999,th-i));return{i,lv:LV[i],sub:f<1/3?1:f<2/3?2:3}};
const fmt=th=>{const x=lvOf(th);return`${x.lv}.${x.sub}`};
const lvText=th=>{const x=lvOf(th);return`${x.lv} (${[LANG.P.third1,LANG.P.third2,LANG.P.third3][x.sub-1]} Drittel)`};
function startTheta(){if(D.compSummary){const c=D.compSummary();const r=c.find(x=>x.id==='read'),l=c.find(x=>x.id==='listen');if(r&&l)return Math.max(0,(r.theta+l.theta)/2-.15)}return Math.max(0,LV.indexOf(D.P().level||'A2'))+.3}

/* ---------- voices ---------- */
let cast=D.voiceCast();let playing=false;
async function playScene(sc,th,btn){
  if(playing){playing=false;D.stopSpeak();btn&&(btn.textContent='استمعي للمشهد');return}
  const here=D.stillHere();playing=true;btn&&(btn.textContent='إيقاف');const rate=D.speakRate();
  if(sc.narration_de&&playing)await D.speak(sc.narration_de,{rate});
  if(here())await D.playDialogue(sc.dialogue,{rate,cast,gap:0,stop:()=>!playing});
  playing=false;btn&&(btn.textContent='استمعي للمشهد');
}

/* =================== home =================== */
let area=null;
let curStory=null;
D.inner.stories=()=>area&&area.firstChild&&!area.querySelector('.worlds')?{fn:()=>{waiting=null;home()}}:null;
let waiting=null; // the story whose next scene is being written; she may go back meanwhile
D.storiesShow=()=>{area=$('#st-area');home()};
D.srcRef&&(D.srcRef.stories=()=>{const s=curStory&&all().find(x=>x.id===curStory);return s?{title:'قصة: '+(s.title_de||s.worldDe),ref:{t:'story',id:s.id}}:null});
D.storyOpen=id=>{D.show('stories');openStory(id)};
function home(){
  curStory=null;D.activityDone&&D.activityDone('stories');playing=false;D.stopSpeak&&D.stopSpeak();
  const mine=all();
  area.replaceChildren(
    h('div',{class:'task-card'},h('h3',{text:'قصص تفاعلية'}),h('p',{style:'margin:0',text:'أنتِ بطلة القصة. الشخصيات تتكلّم الألمانية، وقراراتكِ تغيّر الأحداث. لكي تختاري جيداً يجب أن تفهمي الحوار، ولغة القصة ترتقي معكِ كلما تقدّمتِ.'})),
    mine.length?h('div',{},h('h3',{text:'قصصي',style:'margin:14px 0 6px'}),h('div',{class:'weak'},mine.map(s=>h('div',{class:'wk'},h('div',{class:'acts',style:'margin:0;justify-content:space-between;align-items:baseline'},de('b',s.title_de||s.worldDe),h('span',{class:'badge de',text:fmt(s.th)})),
      h('p',{class:'why',style:'margin:4px 0'},`${s.worldT} · ${s.done?'انتهت':`المشهد ${s.scenes.length} من ${s.total}`}`),h('div',{class:'bar'},h('i',{style:`width:${Math.min(100,s.scenes.length/s.total*100)}%`})),
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:s.done?'النهاية والنتائج':'تابعي',onclick:()=>openStory(s.id)}),h('button',{class:'mini',type:'button',text:'حذف',onclick:()=>{if(confirm('حذف هذه القصة؟')){del(s.id);home()}}})))))):null,
    h('h3',{text:'اختاري عالماً',style:'margin:16px 0 6px'}),
    h('div',{class:'worlds'},WORLDS.map(w=>h('button',{type:'button',class:'world',style:`--w1:${w.c[0]};--w2:${w.c[1]}`,onclick:()=>setup(w)},h('span',{class:'cover de',text:w.de}),h('b',{text:w.t}),h('span',{class:'why',style:'margin:0',text:w.d}))),
      h('button',{type:'button',class:'world',style:'--w1:#e6e1d6;--w2:#151515',onclick:()=>setup(null)},h('span',{class:'cover',text:'✎'}),h('b',{text:'عالم من خيالكِ'}),h('span',{class:'why',style:'margin:0',text:'اكتبي فكرة القصة بالعربية أو الألمانية.'}))));
}
function setup(w){
  const th0=startTheta();
  const lvSel=h('select',{'aria-label':'مستوى البداية'},h('option',{value:'auto',text:`تلقائي حسب كفاءتكِ (${fmt(th0)})`}),...LV.map(l=>h('option',{value:l,text:l})));
  const len=h('select',{'aria-label':'طول القصة'},[[6,'قصيرة (6 مشاهد)'],[10,'متوسطة (10 مشاهد)'],[15,'طويلة (15 مشهداً)']].map(([v,t])=>h('option',{value:v,text:t})));len.value='10';
  const mode=h('div',{class:'goals'},[['read','قراءة واستماع','النص ظاهر، ويمكنكِ الاستماع.'],['listen','استماع فقط','النص مخفي: افهمي من السمع (أصعب).']].map(([v,t,d],k)=>h('button',{type:'button',class:'gopt','aria-pressed':String(k===0),'data-m':v,onclick:ev=>{[...mode.children].forEach(c=>c.setAttribute('aria-pressed',String(c===ev.currentTarget)))}},h('b',{text:t}),h('span',{text:d}))));
  const prem=w?null:h('textarea',{rows:'3',dir:'auto','aria-label':'فكرة القصة',placeholder:'مثلاً: أنا طبيبة في مستشفى صغير في القرية، وحدث شيء غريب في ليلة عاصفة…'});
  const go=h('button',{class:'btn',type:'button',text:'ابدئي القصة',onclick:async()=>{
    if(!S.key){D.needKey();return}
    if(prem&&prem.value.trim().length<10){toast('اكتبي فكرة القصة');prem.focus();return}
    const p=D.P();const premise=w?(w.id==='goal'?LANG.P.storyFromLife({D}):w.p):prem.value.trim();
    const th=lvSel.value==='auto'?th0:LV.indexOf(lvSel.value)+.3;
    const s={id:'s'+Date.now().toString(36),world:w?w.id:'custom',worldT:w?w.t:'عالم من خيالي',worldDe:w?w.de:LANG.P.myWorld,premise,created:Date.now(),th0:th,th,total:+len.value,mode:mode.querySelector('[aria-pressed=true]').dataset.m,scenes:[],summary:'',facts:[],stats:{choices:0,traps:0,help:0,free:0,freeOK:0},done:false,name:D.nameLat()||p.name||''};
    upd(s);cast=D.voiceCast();await nextScene(s);
  }});
  area.replaceChildren(w?h('div',{class:'world big',style:`--w1:${w.c[0]};--w2:${w.c[1]}`},h('span',{class:'cover de',text:w.de}),h('b',{text:w.t}),h('span',{class:'why',style:'margin:0',text:w.d})):h('h3',{text:'عالم من خيالكِ'}),
    prem,h('label',{class:'fld'},h('span',{text:'طول القصة'}),len),h('label',{class:'fld'},h('span',{text:'مستوى اللغة في البداية'}),lvSel),h('p',{class:'why',text:'طريقة القصة'}),mode,h('div',{class:'acts'},go));
}

/* =================== engine =================== */
function arc(n,t){if(n===1)return LANG.P.arcIntro;if(n===t)return LANG.P.arcEnd;if(n===t-1)return LANG.P.arcClimax;if(n<=Math.ceil(t*.45))return LANG.P.arcDevelop;return LANG.P.arcRise}
const typeOf=(n,t)=>n===t?'end':n%3===0?'free':'choice';
async function nextScene(s,opt={}){
  const redo=opt.redo;
  if(redo&&s.scenes[s.scenes.length-1]===redo){s.scenes.pop();if(redo.before){s.summary=redo.before.summary;s.facts=redo.before.facts}} // rewrite the current scene
  const n=s.scenes.length+1;const type=typeOf(n,s.total);const last=s.scenes[s.scenes.length-1];const L=lvOf(s.th);
  showLoading(s,n);waiting=s.id;
  let dec='';
  if(last&&last.type==='choice'&&last.picked!=null){const c=last.decision.choices[last.picked];dec=c.understood!==false?LANG.P.storyDecision({c}):LANG.P.storyDecisionTrap({c})}
  const freeEval=last&&last.type==='free'&&last.free&&!last.eval; // already graded (scene rewritten): never grade twice
  if(last&&last.type==='free'&&last.free&&last.eval){const ok=last.eval.understandable!==false&&last.eval.fits_situation!==false;
    dec=LANG.P.storyFree({last,ok})}
  if(freeEval)dec=LANG.P.storyFreeRate({last,D});
  const lastText=last?LANG.P.storyLast({last}):'';
  const decSchema=type==='choice'?LANG.P.storyChoiceSchema:type==='free'?'{"type":"free","prompt_de":"","goal_ar":"","example_de":""}':'null';
  const rule=type==='choice'?LANG.P.storyChoiceRule({L})
    :type==='free'?LANG.P.storyFreeRule({L})
    :LANG.P.storyEndRule;
  try{
    const r=await D.ask(LANG.P.story({D,sex:D.learnerGender(),s,lvText,L,n,arc,lastText,dec,redo,rule,freeEval,decSchema}),{temp:.6,deep:true});
    if(!r.narration_de&&!(r.dialogue||[]).length)throw new Error('empty');
    if(freeEval&&r.eval){const ev=r.eval;last.eval=ev;const cs=(ev.corrections||[]).filter(c=>c&&c.wrong&&c.right);cs.forEach(c=>D.addMistake(c));const sc=Math.max(0,Math.min(100,+ev.score||0));
      const good=ev.understandable!==false&&ev.fits_situation!==false;s.stats.freeOK+=good?1:0;
      s.th=clampTh(s,s.th+(good&&cs.length===0?.1:good&&cs.length<=2?.04:-.06));
      D.addScore&&D.addScore(last.usedMic?'speak':'write',sc,{lvl:L.lv,story:true});D.memUsage&&D.memUsage(last.free,cs);D.thinkLog&&D.thinkLog(good,last.help,'story')}
    const dc=r.decision&&type!=='end'?r.decision:null;
    if(dc&&dc.type==='choice'){dc.choices=shuffle((dc.choices||[]).filter(c=>c&&c.de)).slice(0,3)}
    const sc={before:{summary:s.summary||'',facts:s.facts||[]},n,type:dc?dc.type:'end',title_de:r.title_de||'',narration_de:r.narration_de||'',dialogue:(r.dialogue||[]).filter(l=>l&&l.de).slice(0,6),decision:dc,new_words:(r.new_words||[]).slice(0,4),translation_ar:r.translation_ar||'',epilogue_ar:r.epilogue_ar||'',picked:null,free:null,help:false,lvl:fmt(s.th)};
    s.summary=r.summary_de||s.summary;s.facts=(r.facts||s.facts).slice(0,8);if(n===1)s.title_de=r.story_title_de||r.title_de||s.worldDe;
    s.scenes.push(sc);if(sc.type==='end')s.done=true;upd(s);if(waiting===s.id)render(s,true);
  }catch(e){if(waiting===s.id)showError(s,e,()=>nextScene(s,opt))}
}
const clampTh=(s,t)=>Math.max(Math.max(0,s.th0-.7),Math.min(6,Math.min(s.th0+2,t)));
function showLoading(s,n){area.replaceChildren(storyHead(s),h('div',{class:'typing',text:n===1?'أكتب بداية قصتكِ…':'تتابع القصة…'}))}
function showError(s,e,retry){area.replaceChildren(storyHead(s),h('div',{class:'empty',text:D.failMsg(e)}),h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'حاولي مرة أخرى',onclick:retry||(()=>nextScene(s))})))}
function openStory(id){waiting=null;const s=all().find(x=>x.id===id);if(!s)return home();cast=D.voiceCast();if(!s.scenes.length)return nextScene(s);render(s,false)}

function storyHead(s){
  const d=s.th-s.th0;const trend=Math.abs(d)<.05?'':d>0?' ↑':' ↓';
  return h('div',{class:'sthead'},h('div',{class:'acts',style:'margin:0;justify-content:space-between;align-items:baseline'},de('b',s.title_de||s.worldDe),h('span',{class:'badge',title:'مستوى لغة القصة الآن'},h('span',{text:'مستوى القصة '}),h('span',{class:'de',text:fmt(s.th)+trend}))),
    h('div',{class:'bar',style:'margin-top:6px'},h('i',{style:`width:${Math.min(100,s.scenes.length/s.total*100)}%`})));
}
function render(s,fresh){
  curStory=s.id;playing=false;D.stopSpeak&&D.stopSpeak();
  const sc=s.scenes[s.scenes.length-1];
  if(sc.type==='end')D.activityDone&&D.activityDone('stories');else D.activityStart&&D.activityStart('stories','قصة: '+(s.title_de||s.worldDe),()=>{if(!area.querySelector('.scene'))openStory(s.id)});const prev=s.scenes[s.scenes.length-2];
  const listen=s.mode==='listen';
  const text=h('div',{class:'stext'+(listen&&!sc.revealed?' veil':'')},
    sc.title_de?de('h3',sc.title_de,'sttitle'):null,
    sc.narration_de?de('p',sc.narration_de,'narr'):null,
    h('div',{class:'dlg'},(sc.dialogue||[]).map(l=>h('div',{class:'line '+(l.gender==='m'?'m':'f')},h('span',{class:'who'},h('b',{class:'de',text:l.speaker}),l.role_ar?h('small',{text:' · '+l.role_ar}):null),de('div',l.de,'said')))));
  const playBtn=h('button',{class:'btn ghost spk',type:'button',text:'استمعي للمشهد',onclick:()=>playScene(sc,s.th,playBtn)});
  const tr=h('div');
  const open=sc===s.scenes[s.scenes.length-1]&&((sc.type==='choice'&&sc.picked==null)||(sc.type==='free'&&sc.free==null));
  const redoBtn=open?h('button',{class:'mini',type:'button',text:'النص غير منطقي',title:'اكتب هذا المشهد من جديد بشكل أوضح وأكثر منطقية',onclick:()=>{D.stopSpeak&&D.stopSpeak();nextScene(s,{redo:sc})}}):null;
  const helpBtn=h('button',{class:'mini',type:'button',text:'الترجمة',onclick:()=>{if(!sc.help){sc.help=true;s.stats.help++;upd(s)}tr.replaceChildren(h('div',{class:'bnote',text:sc.translation_ar||'—'}));helpBtn.remove()}});
  const reveal=listen&&!sc.revealed?h('button',{class:'mini',type:'button',text:'أظهري النص',onclick:ev=>{sc.revealed=true;sc.help=true;s.stats.help++;upd(s);text.classList.remove('veil');ev.currentTarget.remove()}}):null;
  const words=(sc.new_words||[]).length?h('div',{class:'chips'},h('span',{class:'why',style:'margin:0',text:'كلمات المشهد:'}),sc.new_words.map(w=>{const saved=S.words.has('w'+D.hid(D.norm(w.de)));return h('button',{class:'chip',type:'button','aria-pressed':String(saved),title:w.ar,onclick:ev=>{if(D.addWord({de:w.de,ar:w.ar})){ev.currentTarget.setAttribute('aria-pressed','true');toast('أُضيفت إلى كلماتي: '+w.de)}}},h('span',{class:'de',text:w.de}),' ',h('small',{text:w.ar}))})):null;
  area.replaceChildren(storyHead(s),
    prev&&prev.eval?evalCard(prev):null,
    h('div',{class:'scene'},text,h('div',{class:'acts'},playBtn,reveal,sc.translation_ar&&!sc.help?helpBtn:null,redoBtn),sc.help&&!listen?h('div',{class:'bnote',text:sc.translation_ar}):null,tr,words),
    decisionArea(s,sc));
  if(fresh&&listen&&!sc.revealed)setTimeout(()=>{if(playBtn.offsetParent)playScene(sc,s.th,playBtn)},300);
  if(fresh)window.scrollTo({top:0});
}
function evalCard(prev){
  const ev=prev.eval;const{card}=D.fixCard(ev,{pron:false});
  return h('details',{class:'evalc',open:''},h('summary',{text:'ردّكِ في المشهد السابق'}),de('p','„'+prev.free+'“','why'),ev.understandable===false?h('p',{class:'ex',text:'لم تفهم الشخصيات ما قصدتِه، لذلك تسأل من جديد.'}):null,card);
}
function decisionArea(s,sc){
  if(sc.type==='end')return endView(s,sc);
  const d=sc.decision;const box=h('div',{class:'decide'});
  if(sc.type==='choice'){
    if(sc.picked!=null)return box;
    const name='ch'+sc.n;
    box.append(de('p',d.prompt_de||LANG.P.whatDo,'qt'),
      h('div',{class:'chlist'},d.choices.map((c,k)=>h('label',{class:'choice'},h('input',{type:'radio',name,value:String(k)}),de('span',c.de)))));
    const ok=h('button',{class:'btn',type:'button',text:'هذا قراري',onclick:()=>{
      const sel=box.querySelector('input:checked');if(!sel){toast('اختاري قراراً');return}
      const k=+sel.value,c=d.choices[k];sc.picked=k;s.stats.choices++;const L=lvOf(s.th);
      const understood=c.understood!==false;
      if(!understood)s.stats.traps++;
      s.th=clampTh(s,s.th+(understood?(sc.help?.02:.08):-.12));
      D.addScore&&D.addScore(s.mode==='listen'?'listen':'read',understood?(sc.help?70:100):30,{lvl:L.lv,story:true});D.thinkLog&&D.thinkLog(understood,sc.help,'story');D.act&&D.act(s.mode==='listen'?'listen':'read');
      upd(s);
      if(understood){nextScene(s);return}
      box.replaceChildren(h('div',{class:'fix'},h('h3',{text:'لحظة… يبدو أن شيئاً فاتكِ'}),h('p',{text:c.miss_ar||'اقرئي الحوار مرة أخرى.'}),h('p',{class:'why',text:'لا بأس: القصة ستتابع، وستلاحظ الشخصيات سوء الفهم.'}),
        h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'تابعي القصة',onclick:()=>nextScene(s)}),sc.translation_ar?h('button',{class:'mini',type:'button',text:'الترجمة',onclick:ev=>ev.currentTarget.replaceWith(h('div',{class:'bnote',text:sc.translation_ar}))}):null)));
    }});
    box.append(h('div',{class:'acts'},ok));
  }else{
    if(sc.free)return box;
    const inp=D.deInput({rows:3,label:'ما تقولينه في القصة'});
    const goal=h('button',{class:'mini',type:'button',text:'ما المطلوب؟',onclick:ev=>{sc.help=true;ev.currentTarget.replaceWith(h('span',{class:'why',style:'margin:0',text:d.goal_ar||''}))}});
    const exB=h('button',{class:'mini',type:'button',text:'مثال',onclick:ev=>{sc.help=true;ev.currentTarget.replaceWith(de('span',d.example_de||'','why'))}});
    const send=h('button',{class:'btn',type:'button',text:'قوليها',onclick:()=>{const t=inp.ta.value.trim();if(t.length<3){toast('اكتبي أو قولي ما تريدين قوله');return}inp.stop&&inp.stop();
      sc.free=t;sc.usedMic=!!inp.usedMic;s.stats.free++;upd(s);D.act&&D.act('write');nextScene(s)}});
    box.append(h('p',{class:'why',style:'margin:0',text:'دوركِ: تكلّمي بنفسكِ'}),de('p',d.prompt_de||LANG.P.whatSay,'qt'),h('div',{class:'acts',style:'margin:0'},goal,exB),inp,h('div',{class:'acts'},send));
  }
  return box;
}
function endView(s,sc){
  const st=s.stats;const und=st.choices?Math.round((st.choices-st.traps)/st.choices*100):null;
  D.gainXP&&!sc.xp&&(D.gainXP(30),sc.xp=true,upd(s));
  return h('div',{class:'decide'},sc.epilogue_ar?h('div',{class:'task-card'},h('h3',{text:'النهاية'}),h('p',{style:'margin:0',text:sc.epilogue_ar})):h('h3',{text:'النهاية'}),
    h('div',{class:'kpis pl-kpis'},
      h('div',{class:'kpi'},h('b',{class:'de',text:`${fmt(s.th0)} → ${fmt(s.th)}`}),h('span',{text:'مستوى لغة القصة'})),
      h('div',{class:'kpi'},h('b',{text:und==null?'—':und+'%'}),h('span',{text:'قرارات بفهم صحيح'})),
      h('div',{class:'kpi'},h('b',{text:st.help}),h('span',{text:'مرات طلب الترجمة'})),
      h('div',{class:'kpi'},h('b',{text:`${st.freeOK}/${st.free}`}),h('span',{text:'ردود فهمتها الشخصيات'}))),
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'جزء جديد من القصة نفسها',onclick:()=>{s.done=false;s.total+=6;upd(s);nextScene(s)}}),h('button',{class:'btn ghost',type:'button',text:'قصة جديدة',onclick:home})));
}
D.storyNew=id=>{D.show('stories');const w=WORLDS.find(x=>x.id===id);if(w)setup(w)};
})();
