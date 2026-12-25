/* The logic of the Grammar Learning Engine (js/gle-*.js) with the pilot lesson (pack/grammar-*.js), without a browser.
   node --test tests/grammar-engine.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadGrammar,check,norm} from '../tools/check-grammar.mjs';
const G=loadGrammar(),{GLE,pack}=G,DAY=864e5,T0=new Date(2027,0,4,10).getTime();
const env={norm,detect:pack.detect,lang:'ar'},E=GLE.engine(pack,env),L='passiv-praesens-1',plain=x=>JSON.parse(JSON.stringify(x));
const solution=a=>a.activity_type==='free_production'?a.model:a.options?a.correct_answer:a.correct_answer;
const wrong=a=>a.options?(a.correct_answer+1)%a.options.length:a.activity_type==='free_production'?'Die Fahrräder wird repariert.':'xx';
/* plays a run to its end. knows(activity) → right or wrong; returns what was shown */
function play(state,run,knows,{now=T0,offer='review'}={}){
  const seen=[];let n=0;
  for(let x=E.step(run);x;x=E.step(run)){if(++n>120)throw Error('the run does not end');seen.push(x);
    if(x.t==='offer'){E.decide(run,state,offer,now);continue}
    if(x.t==='act'){const r=E.answer(run,state,knows(x.activity)?solution(x.activity):wrong(x.activity),{},now);x.out=r;if(r.incomplete)E.answer(run,state,'',{},now)}
    E.go(run,state,now)}
  return seen;
}
const PRE=E.graph.needs('passiv-praesens').map(x=>x.skill);
const solid=(now=T0-DAY)=>{const s=GLE.fresh();for(const d of[3,2,1])for(const id of PRE)for(const dim of E.graph.skill(id).dims)for(const c of['a','b'])GLE.record(s,{skills:[id],dim,ok:true,ctx:c},now-d*DAY);return s};
const gaps=(ids,now=T0-DAY)=>{const s=solid(now);for(const id of ids){delete s.skills[id];for(let i=0;i<3;i++)GLE.record(s,{skills:[id],dim:'con',ok:false,ctx:'a'},now)}return s};

/* ---------- graph ---------- */
test('the grammar map and the pilot lesson have no errors',()=>assert.deepEqual(plain(check(G)),[]));
test('every order of a lesson has a place for all its parts',()=>{for(const l of pack.lessons)assert.ok(plain(GLE.TEMPLATES[l.focus]).includes('build'),l.lesson_id);
  const l=pack.lessons.find(x=>x.bridge);assert.match(GLE.engine({...pack,lessons:[{...l,components:['build','reflection']}]},env).validate().join('\n'),/has no place for arabic_bridge/)});
test('missing relations, unknown skills and circles are found',()=>{
  const c=(id,x={})=>({grammar_id:id,name:{de:id},level:'A1',units:[],...x}),bad=(concepts,relations,skills=[])=>GLE.graph({concepts,relations,skills}).validate().join('\n');
  assert.match(bad([c('a')],[{from:'a',to:'b',type:'hard_prerequisite'}]),/unknown concept b/);
  assert.match(bad([c('a'),c('b')],[{from:'a',to:'b',type:'needs'}]),/unknown type/);
  assert.match(bad([c('a'),c('b'),c('d')],[{from:'a',to:'b',type:'hard_prerequisite'},{from:'b',to:'d',type:'hard_prerequisite'},{from:'d',to:'a',type:'hard_prerequisite'}]),/circle of hard prerequisites: a → b → d → a/);
  assert.equal(bad([c('a'),c('b')],[{from:'a',to:'b',type:'related_concept'},{from:'b',to:'a',type:'related_concept'}]),'','related rules may point at each other');
  assert.match(bad([c('a',{skills:['s']})],[]),/unknown skill s/);
  assert.match(bad([c('a'),c('b',{level:'B1'})],[{from:'a',to:'b',type:'hard_prerequisite'}]),/taught after/);
  assert.match(bad([],[],[{skill_id:'x',name:{de:'x'},dims:['con'],needs:['y']},{skill_id:'y',name:{de:'y'},dims:['con'],needs:['x']}]),/circle/)});
test('the map answers the four questions',()=>{
  const g=E.graph;
  assert.deepEqual(plain(PRE.slice(0,3)),['werden.present.forms','partizip2.formation','kasus.akkusativ.object']);
  assert.ok(g.prerequisites('passiv-perfekt-modal').some(x=>x.concept==='werden-praesens'),'also what a prerequisite needs');
  assert.ok(g.dependents('werden.present.forms').includes('futur')&&g.dependents('werden.present.forms').includes('passiv-praesens'),'one skill, several rules');
  assert.deepEqual(plain(g.roots('passiv.werden.conjugation')),['werden.present.forms','satz.subject','praesens.endings']);
  assert.ok(g.shared('passiv-praesens','futur').includes('werden.present.forms'));
  assert.equal(g.forUnit('B1',3).grammar_id,'passiv-praesens')});

/* ---------- learner ---------- */
const sk='passiv.werden.conjugation',def=E.graph.skill(sk);
test('no data is «unknown», not «weak»',()=>{const s=E.status(GLE.fresh(),sk,T0);assert.equal(s.status,'unknown');assert.equal(s.est,null)});
test('an answer changes the skill and keeps the history',()=>{const s=GLE.fresh();GLE.record(s,{id:'x',skills:[sk],dim:'con',ok:true,ctx:'post'},T0);GLE.record(s,{id:'y',skills:[sk],dim:'con',ok:false,err:'wuerde'},T0+1);
  const k=s.skills[sk];assert.deepEqual([k.n,k.ok,k.bad,k.last,k.lastOk],[2,1,1,T0+1,T0]);assert.equal(k.log.length,2);assert.deepEqual(plain(k.errs),{wuerde:1});assert.deepEqual(plain(Object.keys(s.seen)),['x','y'])});
test('one right answer proves nothing yet, and one wrong answer neither',()=>{for(const ok of[true,false]){const s=GLE.fresh();GLE.record(s,{skills:[sk],dim:'con',ok},T0);assert.equal(E.status(s,sk,T0).status,'uncertain')}});
test('chosen answers alone never give mastery, and one day is not enough',()=>{
  const s=GLE.fresh();for(let d=0;d<9;d++)for(const c of['a','b','c'])GLE.record(s,{skills:[sk],dim:'rec',ok:true,ctx:c},T0+d*DAY);
  assert.equal(E.status(s,sk,T0+9*DAY).status,'recognised');
  const o=GLE.fresh();for(let i=0;i<12;i++)GLE.record(o,{skills:[sk],dim:'con',ok:true,ctx:'c'+i%3},T0+i);
  const st=E.status(o,sk,T0+20);assert.equal(st.status,'usable');assert.deepEqual(plain(st.missing),['days']);
  GLE.record(o,{skills:[sk],dim:'con',ok:true,ctx:'d'},T0+3*DAY);assert.equal(E.status(o,sk,T0+3*DAY).status,'mastered')});
test('help makes a right answer worth less',()=>{const a=GLE.fresh(),b=GLE.fresh();for(let i=0;i<2;i++){GLE.record(a,{skills:[sk],dim:'con',ok:true},T0+i);GLE.record(b,{skills:[sk],dim:'con',ok:true,help:'rule'},T0+i)}
  assert.equal(E.status(a,sk,T0+9).status,'usable');assert.equal(E.status(b,sk,T0+9).status,'uncertain');assert.equal(b.skills[sk].helped,2)});
test('the four kinds of knowledge are kept apart',()=>{const s=GLE.fresh(),f='passiv.present.formation';for(let i=0;i<4;i++)GLE.record(s,{skills:[f],dim:'rec',ok:true},T0+i);for(let i=0;i<3;i++)GLE.record(s,{skills:[f],dim:'con',ok:false},T0+9+i);
  const d=E.status(s,f,T0+20);assert.equal(d.dims.rec.known,true);assert.equal(d.dims.con.known,false);assert.equal(d.dims.spo,undefined);assert.equal(d.status,'weak')});
test('a mastered skill turns weak after repeated errors',()=>{const s=solid(),id='werden.present.forms';assert.equal(E.status(s,id,T0).status,'mastered');GLE.record(s,{skills:[id],dim:'con',ok:false},T0);assert.equal(E.status(s,id,T0).status!=='weak',true);GLE.record(s,{skills:[id],dim:'con',ok:false},T0+1);assert.equal(E.status(s,id,T0+1).status,'weak')});
test('a renamed skill keeps its history; a newer state is not touched',()=>{const s=GLE.fresh();GLE.record(s,{skills:['old'],dim:'con',ok:true},T0);assert.equal(GLE.migrate(plain(s),{old:'new'}).skills.new.n,1);
  const f=GLE.migrate({v:9,skills:{a:{z:1}},what:2});assert.equal(f.readOnly,true);assert.equal(f.what,2);assert.deepEqual(plain(GLE.migrate(null)),plain(GLE.fresh()))});

/* ---------- diagnosis ---------- */
test('unknown prerequisites lead to questions, not to a review',()=>{const s=GLE.fresh(),r=E.start(s,{lesson:L},T0);
  assert.ok(E.diagnose(s,'passiv-praesens',T0).every(x=>x.verdict==='unknown'));assert.equal(E.step(r).comp,'prerequisite_recall');assert.equal(r.q.length,5);
  const seen=play(s,r,()=>true);assert.ok(!seen.some(x=>x.t==='offer'));assert.equal(seen.filter(x=>x.check).length,5)});
test('two wrong answers find a weak prerequisite, and the review is about that one',()=>{const s=GLE.fresh(),r=E.start(s,{lesson:L},T0),id='werden.present.forms';
  const seen=play(s,r,a=>!(a.target_skills[0]===id)),offer=seen.find(x=>x.t==='offer');assert.deepEqual(plain(offer.skills),[id]);assert.deepEqual(plain(offer.weak),[id]);
  const i=seen.indexOf(offer);assert.equal(seen[i+1].id,'c-werden');assert.equal(seen[i+2].activity.target_skills[0],id)});
test('one slip in the check is «uncertain», not «weak»',()=>{const s=GLE.fresh(),r=E.start(s,{lesson:L},T0);const seen=play(s,r,a=>a.activity_id!=='dg-werden-1');const o=seen.find(x=>x.t==='offer');assert.deepEqual(plain(o.weak),[]);assert.deepEqual(plain(o.skills),['werden.present.forms'])});
test('the review can be skipped; the skip is written down and its effect is seen later',()=>{const s=gaps(['partizip2.formation']),r=E.start(s,{lesson:L},T0);assert.equal(E.step(r).t,'offer');E.decide(r,s,'skip',T0);
  assert.notEqual(E.step(r).comp,'prerequisite_recall');assert.equal(s.skips[0].c,'passiv-praesens');assert.deepEqual(plain(E.report(s,L,T0).skip.trouble),[]);
  GLE.record(s,{skills:['partizip2.formation'],dim:'con',ok:false},T0+9);const rep=E.report(s,L,T0+10);assert.equal(rep.skip.trouble[0].skill,'partizip2.formation');assert.equal(rep.next.do,'prerequisite');
  assert.ok(E.events(r).some(e=>e.name==='prerequisite_skipped'))});
test('the questions about prerequisites can be skipped too',()=>{const s=GLE.fresh(),r=E.start(s,{lesson:L},T0);E.skipCheck(r,s,T0);assert.equal(E.step(r).comp,'learning_need');assert.equal(s.skips[0].k.length,5);assert.equal(E.status(s,'werden.present.forms',T0).status,'unknown')});
test('nothing ever stops a learner: always wrong still reaches the end',()=>{const s=GLE.fresh(),r=E.start(s,{lesson:L},T0),seen=play(s,r,()=>false,{offer:'skip'});assert.equal(seen.at(-1).t,'report');assert.ok(s.lessons[L].done);assert.ok(seen.length<70)});

/* ---------- lesson ---------- */
test('meaning first: need, situation and noticing come before the first rule',()=>{const s=solid(),seen=play(s,E.start(s,{lesson:L},T0),()=>true).map(x=>x.comp);
  assert.equal(seen[0],'warm_up','something due from before');assert.deepEqual(plain(seen.slice(1,6)),['learning_need','context_introduction','noticing','guided_discovery','explicit_explanation'])});
test('the comparison with Arabic is only for Arabic',()=>{const s=solid(),de=GLE.engine(pack,{...env,lang:'de'}),r=de.start(s,{lesson:L},T0);assert.ok(E.start(solid(),{lesson:L},T0).q.some(x=>x.id==='c-bridge'));assert.ok(!r.q.some(x=>x.id==='c-bridge'));
  assert.equal(de.text(pack.cards['c-need'].title),'Wozu brauchst du das?');assert.equal(GLE.text({de:'x'},'ar'),'x')});
test('other kinds of rules get another order',()=>{assert.notDeepEqual(plain(GLE.TEMPLATES.form),plain(GLE.TEMPLATES.function));
  const p={...pack,lessons:[{...pack.lessons[0],focus:'form',need:null,contrast:null,production:[]}]},f=GLE.engine(p,env),q=f.start(solid(),{lesson:L},T0).q.map(x=>x.comp);assert.ok(!q.includes('learning_need')&&!q.includes('grammar_contrast'));assert.ok(q.indexOf('explicit_explanation')<q.indexOf('noticing'))});
test('SUCCESS CRITERION: a solid and a shaky learner get different lessons and are measured separately',()=>{
  const a=solid(),b=gaps(['werden.present.forms','partizip2.formation']);const ra=play(a,E.start(a,{lesson:L},T0),()=>true),rb=play(b,E.start(b,{lesson:L},T0),x=>!x.target_skills.some(s=>/werden|partizip/.test(s))||x.activity_id.startsWith('br-'));
  assert.ok(!ra.some(x=>x.comp==='prerequisite_recall'));assert.ok(rb.filter(x=>x.comp==='prerequisite_recall').length>=5);assert.ok(rb.length>ra.length+5,`${ra.length} and ${rb.length} steps`);
  assert.equal(E.status(a,'passiv.werden.conjugation',T0).status,'usable');assert.equal(E.status(b,'passiv.werden.conjugation',T0).status,'weak');
  assert.ok(a.lessons[L].done&&b.lessons[L].done,'both finished it: finishing is not knowing');
  assert.equal(E.report(a,L,T0).next.do,'assess');assert.equal(E.report(b,L,T0).next.do,'review')});
test('somebody who knows a skill gets less of it',()=>{const s=solid();for(let d=9;d>0;d-=3)for(const c of['a','b'])for(const dim of['rec','con'])GLE.record(s,{skills:[sk],dim,ok:true,ctx:c},T0-d*DAY);
  const q=E.start(s,{lesson:L},T0).q;assert.equal(q.filter(x=>x.t==='act'&&x.seg===sk).length,0);assert.equal(q.find(x=>x.id==='c-agree').brief,true)});
test('a lesson can be saved in the middle and continued',()=>{const s=solid(),r=E.start(s,{lesson:L},T0);E.go(r,s,T0);const r2=plain(r),s2=plain(s);assert.deepEqual(plain(E.step(r2)),plain(E.step(r)));assert.equal(E.step(r2).id,'c-need');assert.equal(play(s2,r2,()=>true).at(-1).t,'report')});
test('the same learner in the same state gets the same lesson',()=>assert.deepEqual(plain(E.start(solid(),{lesson:L},T0).q),plain(E.start(solid(),{lesson:L},T0).q)));

/* ---------- feedback ---------- */
const ask=(id,given,state=solid())=>{const r=E.start(state,{part:'review',skills:[]},T0);r.q=[{t:'act',comp:'guided_practice',id}];r.i=0;r.stage='review';r.part='lesson';r.lesson=L;return{state,r,out:E.answer(r,state,given,{},T0)}};
test('«Die Briefe wird verschickt.»: what is seen, what is right, and no verdict about the cause',()=>{
  const{out,r,state}=ask('p-wer-3','Die Briefe wird verschickt'),f=out.feedback;
  assert.equal(f.error,'wird_for_plural');assert.equal(f.state,'observed');assert.match(f.observed.ar,/جمع/);assert.ok(f.right&&f.rule&&f.why&&f.example);assert.equal(f.solution,'Die Briefe werden verschickt.');
  assert.deepEqual(plain(f.parts.map(p=>p.ok)),[true,true,false,true]);assert.equal(f.causes.length,2);
  assert.equal(state.skills['werden.present.forms'].mis.werden_forms_unknown.s,'suspected');assert.deepEqual(plain(r.q.slice(1).map(x=>x.id)),['pb-werden','pb-subject'])});
test('a wrong answer to the extra question confirms the cause; the other question is dropped',()=>{const{r,state}=ask('p-wer-3','Die Briefe wird verschickt');E.go(r,state,T0);const o=E.answer(r,state,'wird',{},T0);
  assert.equal(o.feedback.cause.state,'confirmed');assert.equal(state.skills['werden.present.forms'].mis.werden_forms_unknown.s,'confirmed');const x=E.go(r,state,T0);assert.equal(x.id,'c-werden');assert.equal(E.go(r,state,T0).activity.target_skills[0],'werden.present.forms')});
test('both extra questions right: a slip, no misconception',()=>{const{r,state}=ask('p-wer-3','Die Briefe wird verschickt');E.go(r,state,T0);E.answer(r,state,'werden',{},T0);E.go(r,state,T0);const o=E.answer(r,state,0,{},T0);
  assert.equal(o.feedback.cause.state,'slip');assert.equal(state.skills['satz.subject'].mis.subject_not_seen.s,'refuted');assert.deepEqual(plain(E.report(state,L,T0).misconceptions),[])});
test('an answer nobody foresaw gets the general explanation, not an invented reason',()=>{const f=ask('p-wer-1','blau').out.feedback;assert.equal(f.state,'unclear');assert.equal(f.causes.length,0);assert.ok(f.explanation);assert.equal(f.observed,undefined)});
test('an explanation that has nothing to do with the question is not used',()=>{const p={...pack,activities:pack.activities.map(a=>a.activity_id==='p-wer-1'?{...a,common_errors:[{answer:'blau',error:'agent_case'}]}:a)},x=GLE.engine(p,env),s=solid(),r=E.start(s,{part:'review',skills:[]},T0);r.q=[{t:'act',id:'p-wer-1'}];r.i=0;assert.equal(x.answer(r,s,'blau',{},T0).feedback.state,'unclear')});
test('wird and würde: named as such',()=>{assert.equal(ask('p-wer-2','würde').out.feedback.error,'wuerde');assert.equal(ask('p-wer-2','wurde').out.feedback.error,'wurde');assert.equal(ask('p-form-3','Die Suppe würde gekocht').out.feedback.error,'wuerde')});
test('Vorgang and Zustand: both directions',()=>{assert.equal(ask('p-zus-1',1).out.feedback.error,'sein_for_werden');assert.equal(ask('p-zus-2',1).out.feedback.error,'werden_for_state')});
test('the next exercise after an error trains the same skill',()=>{const{r}=ask('p-ord-2','Der Kuchen wird gebacken heute'),n=r.q[1];assert.ok(E.activity(n.id).target_skills.includes('passiv.word_order'))});
test('two misses in one skill bring the explanation back',()=>{const{r,state}=ask('p-ord-2','x y');r.q.splice(1,9,{t:'act',comp:'guided_practice',id:'p-ord-1',seg:'passiv.word_order'});E.go(r,state,T0);E.answer(r,state,'x',{},T0);assert.equal(r.q[2].id,'c-order')});

/* ---------- free text ---------- */
const free=t=>pack.detect.passiv(t,E.activity('w-1'));
test('a free text: counts passive sentences, and claims an error only where it is sure',()=>{
  assert.deepEqual(plain(free('Die Fahrräder werden repariert. Danach wird die Rechnung geschrieben!').hits.map(h=>h.ok)),[true,true]);
  assert.equal(free('Die Fahrräder wird repariert.').hits[0].error,'wird_for_plural');assert.equal(free('Den Tisch wird gedeckt.').hits[0].error,'object_kept');
  assert.equal(free('Die Dingsbums wird geputzt.').hits[0].ok,true,'an unknown noun is not judged');
  for(const t of['Das Brot und der Salat werden gebracht.','Suppe, Brot und Salat werden serviert.','Wein wird an die Gäste verkauft.','Die Reifen werden geprüft.'])assert.equal(free(t).hits[0].ok,true,t);
  const no=t=>{const r=free(t);assert.equal(r.hits.length,0,t);return r.notes.length};
  assert.equal(no('Ich werde das Rad reparieren.'),1);assert.equal(no('Das Rad ist repariert.'),1);assert.equal(no('Das Rad würde repariert.'),1);assert.equal(no('Das Rad wurde repariert.'),1);assert.equal(no('Es wird kalt.'),0);
  assert.equal(free('Das Rad muss repariert werden.').hits[0].ok,true);assert.equal(free('Der Tisch wird von zwei Gästen reserviert und die Suppe wird gebracht').hits.length,2)});
test('a text without passive is not an error: she is asked for more',()=>{const s=solid(),r=E.start(s,{part:'review',skills:[]},T0);r.q=[{t:'act',comp:'communicative_production',id:'w-1'}];r.i=0;const o=E.answer(r,s,'Ich mag Fahrräder.',{},T0);assert.equal(o.incomplete,true);assert.equal(s.skills['passiv.present.formation'],undefined);
  const p=E.answer(r,s,'Das Rad wird geputzt. Die Reifen werden geprüft.',{},T0);assert.equal(p.ok,true);assert.ok(s.skills['passiv.present.formation'].dim.spo[0]>0)});

/* ---------- assessment ---------- */
const testRun=(s,k=()=>true,now=T0)=>play(s,E.start(s,{lesson:L,part:'assess'},now),k,{now});
test('the test has new questions in new situations, for many skills, and one text',()=>{const s=solid(),lesson=play(s,E.start(s,{lesson:L},T0),()=>true).filter(x=>x.t==='act').map(x=>x.activity),acts=testRun(s).filter(x=>x.t==='act').map(x=>x.activity);
  assert.equal(acts.length,8);assert.ok(!acts.some(a=>lesson.some(b=>b.activity_id===a.activity_id||b.context===a.context)));assert.deepEqual(plain(acts.map(a=>a.kind)),['basic','basic','basic','apply','apply','transfer','transfer','production']);assert.ok(new Set(acts.flatMap(a=>a.target_skills)).size>=6)});
test('a second test uses the other questions first',()=>{const s=solid();const a=testRun(s).filter(x=>x.t==='act').map(x=>x.id),b=testRun(s,()=>true,T0+DAY).filter(x=>x.t==='act').map(x=>x.id);assert.ok(b.filter(x=>a.includes(x)).length<=2)});
test('finished, score, mastery and memory are four things',()=>{const s=solid();play(s,E.start(s,{lesson:L},T0),()=>true);let r=E.report(s,L,T0);assert.equal(r.completed,true);assert.equal(r.score,null);assert.equal(r.mastered,0);assert.equal(r.retention,null);
  testRun(s,a=>a.kind!=='transfer');r=E.report(s,L,T0);assert.equal(r.score,75);assert.deepEqual(plain(r.transfer),{ok:0,n:2});assert.equal(r.mastered,0,'a good test on the first day is not mastery');
  const s2=GLE.fresh();testRun(s2);assert.equal(E.report(s2,L,T0).completed,false)});
test('there is no extra help while a test runs',()=>{const s=solid(),n=testRun(s,()=>false).filter(x=>x.t==='act').length;assert.equal(n,8)});

/* ---------- review ---------- */
test('the interval grows with success and shrinks after an error',()=>{const s=GLE.fresh(),days=[];let t=T0;GLE.record(s,{skills:[sk],dim:'con',ok:true},t);for(let i=0;i<5;i++){t=s.skills[sk].rev.due;GLE.record(s,{skills:[sk],dim:'con',ok:true,src:'review'},t);days.push(Math.round((s.skills[sk].rev.due-t)/DAY))}
  assert.deepEqual(days,[3,7,16,35,90]);t+=90*DAY;GLE.record(s,{skills:[sk],dim:'con',ok:false,src:'review'},t);assert.equal(s.skills[sk].rev.due-t,DAY);assert.equal(s.skills[sk].rev.step,3)});
test('ten right answers in one lesson are one success for the calendar',()=>{const s=GLE.fresh();for(let i=0;i<10;i++)GLE.record(s,{skills:[sk],dim:'con',ok:true},T0+i*6e4);assert.equal(s.skills[sk].rev.step,0)});
test('repeated errors come before weak, forgotten and due skills',()=>{const s=GLE.fresh(),ids=['passiv.word_order','passiv.agent.von','werden.present.forms'];
  for(let i=0;i<3;i++){GLE.record(s,{skills:[ids[0]],dim:'con',ok:true},T0-40*DAY+i);GLE.record(s,{skills:[ids[1]],dim:'con',ok:true},T0-1.2*DAY+i)}GLE.record(s,{skills:[ids[2]],dim:'con',ok:false},T0-DAY);GLE.record(s,{skills:[ids[2]],dim:'con',ok:false},T0-DAY+1);
  assert.deepEqual(plain(E.due(s,T0).map(x=>[x.skill,x.why])),[[ids[2],'repeated'],[ids[0],'forgotten'],[ids[1],'due']]);assert.deepEqual(plain(E.due(GLE.fresh(),T0)),[])});
test('a review asks for the due skills and measures what was kept',()=>{const s=solid();play(s,E.start(s,{lesson:L},T0),()=>true);const t=T0+8*DAY,r=E.start(s,{part:'review'},t),seen=play(s,r,()=>true,{now:t});assert.ok(seen.filter(x=>x.t==='act').length>=4);assert.equal(E.report(s,L,t).retention.rate,1);assert.ok(E.events(r).some(e=>e.name==='review_completed'))});
test('events carry no text of the learner',()=>{const s=solid(),r=E.start(s,{lesson:L},T0);play(s,r,()=>false);for(const e of E.events(r))for(const v of Object.values(e))assert.ok(typeof v!=='string'||/^[A-Za-z0-9_.:|#+-]{0,60}$/.test(v),JSON.stringify(e))});

/* ---------- other packs ---------- */
test('the engine works for another language with its own small pack',()=>{const p={concepts:[{grammar_id:'plural',name:{en:'Plural'},level:'A1',skills:['pl.s']}],relations:[],skills:[{skill_id:'pl.s',name:'Plural with -s',dims:['con']}],cards:{},errors:{},lessons:[{lesson_id:'l',grammar_id:'plural',focus:'form',skills:['pl.s'],segments:[{skills:['pl.s']}]}],
  activities:['cat','dog','car'].map(w=>({activity_id:w,activity_type:'fill_blank',target_skills:['pl.s'],dim:'con',difficulty:1,use:['practice'],context:'home',question:'More than one',prompt:`two ___`,correct_answer:w+'s',explanation:'add -s'}))};
  const x=GLE.engine(p,{lang:'en'}),s=GLE.fresh(),r=x.start(s,{lesson:'l'},T0);assert.equal(x.step(r).id,'cat');assert.equal(x.answer(r,s,'cats',{},T0).ok,true);assert.equal(x.report(s,'l',T0).skills[0].status,'uncertain')});
test('a new kind of activity needs no change in the engine',()=>{GLE.activity('dictation',{proves:['con'],check:a=>a.audio?[]:['no audio'],judge:(a,v)=>({ok:v===a.correct_answer,given:v})});const a={activity_id:'q',activity_type:'dictation',target_skills:[sk],dim:'con',difficulty:1,use:['practice'],context:'z',question:'x',correct_answer:'ja',explanation:'x'};
  assert.deepEqual(plain(GLE.checkActivity(a,pack)),['no audio']);const x=GLE.engine({...pack,activities:[a]},env),s=GLE.fresh(),r=x.start(s,{part:'review',skills:[]},T0);r.q=[{t:'act',id:'q'}];r.i=0;assert.equal(x.answer(r,s,'ja',{},T0).ok,true);delete GLE.KINDS.dictation});
test('the short notation works with two languages, borrowed skills and other spellings',()=>{const g={concepts:[{grammar_id:'perfect',name:{ar:'أ',en:'Perfect'},level:'B1',units:[['B1',0]]}],relations:[],skills:[{skill_id:'be.forms',name:{ar:'ب',en:'be'},dims:['con'],rule:{ar:'ج',en:'am, is, are'}}],cards:{},errors:{},lessons:[],activities:[],course:{},detect:{}};
  g.add=x=>{for(const k of['skills','lessons','activities'])g[k].push(...(x[k]||[]));for(const k of['cards','errors','course','detect'])Object.assign(g[k],x[k]||{})};
  GLE.kit(g,{langs:['ar','en'],Q:{g:'أكملي|Complete'},own:'أ|b',cause:n=>({ar:n.ar,en:n.en}),variants:s=>[s,s.replace('have ',"'ve ")]});
  g.unit('B1',0,{focus:'form',about:'أ|about',skills:{n:['اسم|name','c','قاعدة|rule']},lends:{b:'be.forms'},cards:{n:['عنوان|title','نص|text']},errors:{pres:['b','ملاحظة|seen','سبب|why','I am here.','أنا هنا']},q:[['g','b','d',1,'home','I ___ here.','am','','أنا هنا'],['g','n','p',1,'home','I ___ her.','have known','','أعرفها',{bad:{know:'pres'}}]]});
  const[a,b]=g.activities;assert.deepEqual(plain(a.question),{ar:'أكملي',en:'Complete'});assert.deepEqual(plain(a.target_skills),['be.forms']);assert.deepEqual(plain(a.explanation),{ar:'ج',en:'am, is, are'});assert.deepEqual(plain(b.accepted_answers),["'ve known"]);
  assert.deepEqual(plain(g.lessons[0].skills),['perfect.n'],'a borrowed skill is no part of the lesson');assert.equal(g.errors['b1-1:pres'].causes[0].skill,'be.forms')});
