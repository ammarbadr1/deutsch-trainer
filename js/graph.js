/* graph.js — Language Knowledge Graph: words connected to meanings, synonyms/antonyms, word families,
   collocations, idioms, grammar points and topics; interactive map, word cards, graph quiz */
(()=>{
'use strict';
const D=window.DT,{$,h,de,store,norm,toast,TOPICS,S}=D;
const KEY='dt_graph_v1';
const G=()=>store.get(KEY,{words:{}});
const saveG=g=>store.set(KEY,g);
const k=w=>norm(String(w||'').replace(/^(der|die|das)\s+/i,'')).replace(/,.*$/,'').trim();
const POS_AR={Nomen:'اسم',Verb:'فعل',Adjektiv:'صفة',Adverb:'ظرف','Präposition':'حرف جر',Konjunktion:'أداة ربط',Pronomen:'ضمير'};

async function enrich(word,force){
  const g=G();const id=k(word);if(!id)return null;if(g.words[id]&&g.words[id].enriched&&!force)return g.words[id];
  const gram=(D.GRAMMAR_ALL||[]).map(x=>x[0]).join(' | ');
  let ground='';try{const es=D.dictLookup?await D.dictLookup(word):[];if(es.length){const lines=[];for(const e of es.slice(0,2))for(const p of e.parts||[])for(const s of(p.senses||[]).slice(0,6))lines.push(`- [${p.pos}${p.genus?', '+p.genus:''}${p.plural?', Pl. '+p.plural:''}] ${s.de||''} = ${s.ar||''}${s.ex?' (Bsp.: '+s.ex+')':''}`);ground=`\nWörterbuchangaben (verlässlich, übernimm Bedeutungen, Artikel und Plural daraus; ergänze nur Fehlendes):\n${lines.join('\n')}`}}catch{}
  const gen=shared=>D.ask(`Erstelle einen Wissensknoten zum deutschen Wort "${word}" für eine arabischsprachige Lernerin (Niveau ${D.P().level||'A2'}). Erfasse ALLE wichtigen Bedeutungen (z. B. "Bank" = Geldinstitut UND Sitzbank), mit Alltagsbeispielen.${ground}
Gib NUR JSON: {"lemma":"Grundform ohne Artikel","article":"der|die|das oder leer","plural":"Pluralform oder leer","pos":"Nomen|Verb|Adjektiv|Adverb|Präposition|Konjunktion|Pronomen","level":"A1|A2|B1|B2|C1|C2","senses":[{"ar":"Bedeutung auf Arabisch","context":"Bereich auf Arabisch, z. B. المال، الحديقة","de_def":"einfache deutsche Definition","example_de":"Alltagsbeispiel","example_ar":""}],"synonyms":["deutsche Wörter"],"antonyms":["deutsche Wörter"],"family":["Wörter derselben Wortfamilie / Komposita"],"collocations":["typische Wortverbindungen"],"idioms":[{"de":"","ar":""}],"grammar":[{"point_de":"","ar":"warum diese Grammatik mit dem Wort zusammenhängt","example_de":""}],"topics":["Themen-IDs"],"tip_ar":"Merkhilfe auf Arabisch"}
Grenzen: senses max 4, synonyms max 4, antonyms max 3, family max 5, collocations max 5, idioms max 2, grammar max 2. Leere Arrays, wenn nichts passt (keine erfundenen Synonyme).
grammar.point_de möglichst exakt aus dieser Liste: ${gram}
topics nur aus: ${Object.keys(TOPICS).join(', ')}`,{temp:.3,neutral:shared});
  const r=D.shared?await D.shared.cached('graph',norm(word),D.P().level||'A2',gen,{title:word}):await gen(false);
  const node={...r,lemma:r.lemma||word,enriched:true,created:(g.words[id]&&g.words[id].created)||Date.now(),updated:Date.now()};
  const g2=G();g2.words[k(node.lemma)]=node;if(k(node.lemma)!==id&&!g2.words[id])g2.words[id]={alias:k(node.lemma)};saveG(g2);D.gainXP(1);D.emit();
  return node;
}
const get=w=>{const g=G();let n=g.words[k(w)];if(n&&n.alias)n=g.words[n.alias];return n||null};
const full=n=>((n.article?n.article+' ':'')+n.lemma);

/* ---------- graph model ---------- */
function neighborhood(focus){
  const g=G();const nodes=new Map(),edges=[];
  const add=(id,label,type,data)=>{if(!nodes.has(id))nodes.set(id,{id,label,type,data});return id};
  const words=Object.values(g.words).filter(w=>w.enriched);
  const linkWord=(n,depth)=>{
    const wid=add('w:'+k(n.lemma),full(n),'word',n);
    for(const s of n.synonyms||[]){const t=add('w:'+k(s),s,get(s)?'word':'ghost');edges.push([wid,t,'syn'])}
    for(const s of n.antonyms||[]){const t=add('w:'+k(s),s,get(s)?'word':'ghost');edges.push([wid,t,'ant'])}
    for(const s of(n.family||[]).slice(0,depth?3:5)){const t=add('w:'+k(s),s,get(s)?'word':'ghost');edges.push([wid,t,'fam'])}
    for(const gr of n.grammar||[]){const t=add('g:'+norm(gr.point_de),gr.point_de,'grammar',gr);edges.push([wid,t,'gram'])}
    for(const tp of n.topics||[])if(TOPICS[tp]){const t=add('t:'+tp,TOPICS[tp][0],'topic',tp);edges.push([wid,t,'topic'])}
    if(!depth)for(const i of n.idioms||[]){const t=add('e:'+norm(i.de),i.de,'expr',i);edges.push([wid,t,'idiom'])}
    return wid;
  };
  if(focus){
    const fid=linkWord(focus,0);nodes.get(fid).focus=true;
    // second ring: other words sharing grammar/topic
    const shared=words.filter(w=>k(w.lemma)!==k(focus.lemma)&&((w.grammar||[]).some(x=>(focus.grammar||[]).some(y=>norm(y.point_de)===norm(x.point_de)))||(w.topics||[]).some(t=>(focus.topics||[]).includes(t))||(focus.synonyms||[]).concat(focus.antonyms||[],focus.family||[]).some(s=>k(s)===k(w.lemma)))).slice(0,6);
    for(const w of shared){const wid=add('w:'+k(w.lemma),full(w),'word',w);for(const gr of w.grammar||[]){const id='g:'+norm(gr.point_de);if(nodes.has(id))edges.push([wid,id,'gram'])}for(const tp of w.topics||[]){const id='t:'+tp;if(nodes.has(id))edges.push([wid,id,'topic'])}for(const s of(w.synonyms||[]).concat(w.antonyms||[],w.family||[])){const id='w:'+k(s);if(nodes.has(id))edges.push([wid,id,'syn'])}}
  }else{
    for(const w of words.slice(-30))linkWord(w,1);
  }
  return{nodes:[...nodes.values()],edges:edges.filter(([a,b])=>a!==b)};
}

/* ---------- force layout + svg ---------- */
const SVGNS='http://www.w3.org/2000/svg';
const sv=(tag,a={})=>{const e=document.createElementNS(SVGNS,tag);for(const[x,y]of Object.entries(a))e.setAttribute(x,y);return e};
function layout(nodes,edges,W,H){
  const idx=new Map(nodes.map((n,i)=>[n.id,i]));
  nodes.forEach(n=>{n.w=Math.min(150,10+n.label.length*7.2)});
  nodes.forEach((n,i)=>{const a=i/nodes.length*Math.PI*2;n.x=n.focus?W/2:W/2+Math.cos(a)*W*.3;n.y=n.focus?H/2:H/2+Math.sin(a)*H*.3;n.vx=0;n.vy=0});
  for(let it=0;it<300;it++){
    const cool=1-it/300;
    for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){const a=nodes[i],b=nodes[j];let dx=a.x-b.x,dy=a.y-b.y;let d2=dx*dx+dy*dy||1;const f=2600/d2;const d=Math.sqrt(d2);dx/=d;dy/=d;a.vx+=dx*f;a.vy+=dy*f;b.vx-=dx*f;b.vy-=dy*f}
    for(const[a0,b0]of edges){const a=nodes[idx.get(a0)],b=nodes[idx.get(b0)];if(!a||!b)continue;const dx=b.x-a.x,dy=b.y-a.y,d=Math.sqrt(dx*dx+dy*dy)||1;const f=(d-95)*.03;a.vx+=dx/d*f;a.vy+=dy/d*f;b.vx-=dx/d*f;b.vy-=dy/d*f}
    for(const n of nodes){n.vx+=(W/2-n.x)*.004;n.vy+=(H/2-n.y)*.004;if(n.focus){n.x=W/2;n.y=H/2;n.vx=n.vy=0;continue}n.x+=Math.max(-12,Math.min(12,n.vx))*cool;n.y+=Math.max(-12,Math.min(12,n.vy))*cool;n.vx*=.5;n.vy*=.5;n.x=Math.max(n.w/2+4,Math.min(W-n.w/2-4,n.x));n.y=Math.max(22,Math.min(H-22,n.y))}
  }
}
const EDGE_STYLE={syn:['var(--ok)',''],ant:['var(--red)','5 4'],fam:['var(--mut)',''],gram:['#1f7a4d','2 3'],topic:['#e0a800','2 3'],idiom:['var(--mut)','1 3']};
function drawMap(box,focus){
  const{nodes,edges}=neighborhood(focus);box.replaceChildren();
  if(!nodes.length){box.append(h('div',{class:'empty',text:'الخريطة فارغة بعد. ابحثي عن كلمة أو اضغطي «اربطي كلماتي».'}));return}
  const W=Math.max(320,box.clientWidth||360),H=Math.min(520,Math.max(320,W*.8));
  layout(nodes,edges,W,H);
  const idx=new Map(nodes.map(n=>[n.id,n]));
  const svg=sv('svg',{viewBox:`0 0 ${W} ${H}`,width:'100%',height:H,role:'img','aria-label':'خريطة الكلمات'});
  for(const[a,b,rel]of edges){const A=idx.get(a),B=idx.get(b);if(!A||!B)continue;const[c,d]=EDGE_STYLE[rel]||['var(--mut)',''];svg.append(sv('line',{x1:A.x,y1:A.y,x2:B.x,y2:B.y,stroke:c,'stroke-width':2,'stroke-dasharray':d,opacity:.75}))}
  for(const n of nodes){
    const gEl=sv('g',{class:'gn '+n.type+(n.focus?' focus':''),tabindex:'0',role:'button','aria-label':n.label});
    const w=Math.min(150,10+n.label.length*7.2),hh=n.focus?34:26;
    gEl.append(sv('rect',{x:n.x-w/2,y:n.y-hh/2,width:w,height:hh,rx:hh/2}));
    const t=sv('text',{x:n.x,y:n.y+5,'text-anchor':'middle',direction:'ltr'});t.textContent=n.label.length>22?n.label.slice(0,21)+'…':n.label;gEl.append(t);
    const go=()=>{if(n.type==='word'||n.type==='ghost')explore(n.type==='word'&&n.data?n.data.lemma:n.label);else if(n.type==='grammar')grammarLesson(n.label);else if(n.type==='topic')topicChat(n.data);else if(n.type==='expr')toast(`${n.data.de} — ${n.data.ar}`)};
    gEl.addEventListener('click',go);gEl.addEventListener('keydown',e=>{if(e.key==='Enter')go()});
    svg.append(gEl);
  }
  box.append(svg,h('div',{class:'legend gl'},h('span',{class:'lg syn',text:'مرادف'}),h('span',{class:'lg ant',text:'ضدّ'}),h('span',{class:'lg fam',text:'عائلة الكلمة'}),h('span',{class:'lg gram',text:'قاعدة'}),h('span',{class:'lg top',text:'موضوع'})));
}
function grammarLesson(point){
  D.show('path');setTimeout(()=>D.lessonView($('#p-area'),{grammar:point,level:D.P().level||'A2',topic:D.topicText(D.goalTopics()[0]||'alltag'),title:'درس من خريطة الكلمات',onDone:()=>{}}),0);
}
function topicChat(tp){D.show('chat');const t=$('#topic');if(t.querySelector(`option[value="${tp}"]`))t.value=tp;D.startChat&&D.startChat()}

/* ---------- word card ---------- */
function card(n){
  const chips=(arr,cls)=>h('div',{class:'words'},arr.map(s=>h('button',{class:'mini de '+(cls||''),type:'button',text:s,onclick:()=>explore(s)})));
  const saved=S.words.has('w'+D.hid(norm(full(n))))||S.words.has('w'+D.hid(norm(n.lemma)));
  const meaning=(n.senses||[]).map(s=>s.ar).join('، ');
  return h('div',{class:'task-card kcard'},
    h('div',{class:'acts',style:'margin:0;align-items:baseline;justify-content:space-between'},h('h3',{class:'de',text:full(n),style:'font-size:26px'}),h('div',{class:'acts',style:'margin:0'},n.level?h('span',{class:'badge',text:n.level}):null,n.pos?h('span',{class:'badge',text:POS_AR[n.pos]||n.pos}):null,D.sayBtn(full(n)))),
    n.plural?h('p',{class:'why de',text:'Plural: '+n.plural}):null,
    h('h4',{text:'المعاني والاستخدامات'}),
    h('div',{class:'examples'},(n.senses||[]).map((s,i)=>h('div',{class:'exm sense'},h('div',{},h('b',{text:`${i+1}. ${s.ar}`}),s.context?h('span',{class:'chip',style:'margin-inline-start:6px',text:s.context}):null,s.de_def?de('div',s.de_def,'why'):null,s.example_de?de('div',s.example_de):null,s.example_ar?h('div',{class:'why',style:'margin:0',text:s.example_ar}):null),s.example_de?D.sayBtn(s.example_de):h('span')))),
    (n.synonyms||[]).length?h('div',{},h('h4',{text:'مرادفات'}),chips(n.synonyms,'syn')):null,
    (n.antonyms||[]).length?h('div',{},h('h4',{text:'أضداد'}),chips(n.antonyms,'ant')):null,
    (n.family||[]).length?h('div',{},h('h4',{text:'عائلة الكلمة'}),chips(n.family)):null,
    (n.collocations||[]).length?h('div',{},h('h4',{text:'تركيبات شائعة'}),h('div',{class:'words'},n.collocations.map(c=>h('span',{class:'chip de',text:c})))):null,
    (n.idioms||[]).length?h('div',{},h('h4',{text:'تعابير'}),h('div',{class:'examples'},n.idioms.map(i=>h('div',{class:'exm'},h('div',{},de('div',i.de),h('div',{class:'why',style:'margin:0',text:i.ar})),D.sayBtn(i.de))))):null,
    (n.grammar||[]).length?h('div',{},h('h4',{text:'مرتبطة بالقواعد'}),h('div',{class:'examples'},n.grammar.map(gr=>h('div',{class:'exm'},h('div',{},de('b',gr.point_de),h('div',{class:'why',style:'margin:0',text:gr.ar}),gr.example_de?de('div',gr.example_de):null),h('button',{class:'mini',type:'button',text:'درس',onclick:()=>grammarLesson(gr.point_de)}))))):null,
    (n.topics||[]).filter(t=>TOPICS[t]).length?h('div',{},h('h4',{text:'السياقات'}),h('div',{class:'words'},n.topics.filter(t=>TOPICS[t]).map(t=>h('button',{class:'mini',type:'button',text:TOPICS[t][0]+' ←  محادثة',onclick:()=>topicChat(t)})))):null,
    n.tip_ar?h('p',{class:'tip',text:'💡 '+n.tip_ar}):null,
    h('div',{class:'acts'},saved?h('span',{class:'badge m',text:'في بطاقاتي'}):h('button',{class:'btn',type:'button',text:'أضيفيها لبطاقاتي',onclick:e=>{D.addWord({de:full(n),ar:meaning});e.currentTarget.disabled=true;e.currentTarget.textContent='أُضيفت ✓'}}),
      h('button',{class:'btn ghost',type:'button',text:'تحديث المعلومات',onclick:()=>explore(n.lemma,true)})));
}

/* ---------- views ---------- */
let focusWord=null;
async function explore(word,force){
  D.show('graph');const box=$('#gr-card');const map=$('#gr-map');
  const n0=get(word);if(n0&&n0.enriched&&!force){focusWord=n0;render();return}
  if(!S.key){toast(D.failMsg({code:'no_key'}));return}
  box.replaceChildren(h('div',{class:'typing',text:`أبني خريطة «${word}»…`}));
  try{focusWord=await enrich(word,force);render()}catch(e){box.replaceChildren(h('div',{class:'empty',text:D.failMsg(e)}))}
  function render(){drawMap(map,focusWord);box.replaceChildren(card(focusWord));stat();map.scrollIntoView({block:'start'})}
}
D.graphOpen=w=>explore(w);
function stat(){const g=G();const ws=Object.values(g.words).filter(w=>w.enriched);const links=ws.reduce((a,w)=>a+(w.synonyms||[]).length+(w.antonyms||[]).length+(w.family||[]).length+(w.grammar||[]).length+(w.topics||[]).length,0);
  const pend=[...S.words.values()].filter(w=>!get(w.de)).length;
  $('#gr-stat').replaceChildren(h('span',{},'كلمات في الخريطة: ',h('b',{text:ws.length})),h('span',{},'روابط: ',h('b',{text:links})),h('span',{},'كلمات من دفتركِ لم تُربط بعد: ',h('b',{text:pend})))}
D.graphShow=()=>{stat();drawMap($('#gr-map'),focusWord);if(!focusWord)$('#gr-card').replaceChildren(h('div',{class:'note'},h('h3',{text:'خريطة المعرفة'}),h('p',{style:'margin:0',text:'كل كلمة هنا ليست معزولة: تظهر معانيها المختلفة، ومرادفاتها وأضدادها، وعائلتها، والتعابير، والقواعد والمواضيع المرتبطة بها. اضغطي على أي عقدة للتنقّل في الشبكة.'})))};
$('#gr-form').addEventListener('submit',e=>{e.preventDefault();const w=$('#gr-in').value.trim();if(w)explore(w)});
$('#gr-all').addEventListener('click',async e=>{
  const btn=e.currentTarget;const pend=[...S.words.values()].filter(w=>w.kind!=='p'&&!get(w.de)).slice(0,8);
  if(!pend.length){toast('كل كلماتكِ مربوطة بالخريطة ✓');return}
  btn.disabled=true;let i=0;
  for(const w of pend){btn.textContent=`أربط ${++i}/${pend.length}…`;try{await enrich(w.de)}catch(err){toast(D.failMsg(err));break}await new Promise(r=>setTimeout(r,1200))}
  btn.disabled=false;btn.textContent='اربطي كلماتي';focusWord=null;D.graphShow();
});
$('#gr-quiz').addEventListener('click',quiz);

/* ---------- graph quiz (local, no API) ---------- */
function quiz(){
  const ws=Object.values(G().words).filter(w=>w.enriched&&(w.senses||[]).length);
  if(ws.length<3){toast('أضيفي 3 كلمات على الأقل إلى الخريطة أولاً');return}
  const allAr=ws.flatMap(w=>(w.senses||[]).map(s=>s.ar)),allDe=ws.map(w=>w.lemma);
  const qs=[];
  for(const w of D.shuffle(ws)){
    const s=D.pick(w.senses);
    if(s.example_de){const others=D.shuffle(allAr.filter(a=>!(w.senses||[]).some(x=>x.ar===a))).slice(0,2);qs.push({q:`ما معنى «${w.lemma}» في هذه الجملة؟`,ctx:s.example_de,opts:D.shuffle([s.ar,...others,...(w.senses.length>1?[D.pick(w.senses.filter(x=>x!==s)).ar]:[])]).slice(0,4),ans:s.ar})}
    if((w.synonyms||[]).length){const syn=D.pick(w.synonyms);qs.push({q:`أيّ كلمة مرادفة لـ «${w.lemma}»؟`,opts:D.shuffle([syn,...D.shuffle(allDe.filter(x=>k(x)!==k(w.lemma)&&!(w.synonyms||[]).includes(x))).slice(0,3)]),ans:syn,de:true})}
    if((w.antonyms||[]).length){const an=D.pick(w.antonyms);qs.push({q:`ما ضدّ «${w.lemma}»؟`,opts:D.shuffle([an,...D.shuffle(allDe.filter(x=>k(x)!==k(w.lemma)&&!(w.antonyms||[]).includes(x))).slice(0,3)]),ans:an,de:true})}
    if((w.collocations||[]).length){const c=D.pick(w.collocations);const re=new RegExp('\\b'+w.lemma.replace(/[.*+?^${}()|[\]\\]/g,'')+'\\w*','i');if(re.test(c))qs.push({q:'أكملي التركيب الشائع:',ctx:c.replace(re,'___'),opts:D.shuffle([w.lemma,...D.shuffle(allDe.filter(x=>k(x)!==k(w.lemma))).slice(0,3)]),ans:w.lemma,de:true})}
    if(qs.length>=12)break;
  }
  const items=D.shuffle(qs).slice(0,8);let i=0,ok=0;const box=$('#gr-card');
  const step=()=>{
    if(i>=items.length){box.replaceChildren(h('div',{class:'quiz'},h('div',{class:'score de',text:`${ok}/${items.length}`}),h('p',{class:'task',text:ok>=7?'شبكتكِ قوية! 🕸️':'راجعي بطاقات الكلمات ثم حاولي مرة أخرى.'}),h('button',{class:'btn',type:'button',text:'اختبار جديد',onclick:quiz})));D.addScore('vocab',Math.round(ok/items.length*100));D.act('cards',items.length);return}
    const q=items[i];const opts=h('div',{class:'opts2'},q.opts.map(o=>h('button',{type:'button',class:'opt'+(q.de?' de':''),text:o,onclick:e=>{const good=o===q.ans;if(good)ok++;for(const b of opts.children){b.disabled=true;if(b.textContent===q.ans)b.classList.add('right')}if(!good)e.currentTarget.classList.add('wrong');setTimeout(()=>{i++;step()},900)}})));
    box.replaceChildren(h('div',{class:'quiz'},h('div',{class:'steps'},items.map((_,j)=>h('i',{class:j<i?'ok':j===i?'cur':''}))),h('p',{class:'task',text:q.q}),q.ctx?de('div',q.ctx,'gap'):null,h('div',{class:'q',style:'border:0;padding:0'},opts)));
  };
  step();box.scrollIntoView({block:'start'});
}
})();
