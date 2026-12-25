/* skillmap.js — «مهارات» as a drive through a town instead of menus (Ammar, 2026-12-24). Every shipped listening, reading, writing and
   dictation of a level is a stop; the texts of related topics make a stage (LANG.MAP in pack/map.js). A stop done with 60% lights its
   building and the bus drives on. Without LANG.MAP or with exercises still written by Gemini, js/skills.js keeps its menus.
     dt_map_v1   {bank id: best result, 0 = done without a result; 'star-<level>-<stage>': 1 = end of a stage seen}. Synced.
     D.mapOn()               is there a map
     D.mapShow({kind})       draws it in #s-map, at the next stop, or the next one of that kind
     D.mapDone(id, score)    called by js/skills.js whenever a bank text is finished, wherever she did it
     D.mapHead(id, level)    the header over an open exercise of the map */
(()=>{
'use strict';
const D=window.DT,{$,h,store,toast,S}=D,KEY='dt_map_v1',PASS=60,LVS=Object.keys(D.LEVELS);
const M=()=>LANG.MAP;
D.mapOn=()=>!!(D.fixed&&M()&&D.BANK);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const NAME={listen:'استماع',read:'قراءة',write:'كتابة',diktat:'إملاء',star:'ختام المرحلة'};
const LOOK={listen:['#1f8fff','#0f62b8','<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.500" y="13" width="5" height="8" rx="2.200" fill="currentColor"/><rect x="16.500" y="13" width="5" height="8" rx="2.200" fill="currentColor"/>'],
  read:['#e8562a','#a93a16','<path d="M11 6.200C8.700 4.500 5.700 4.400 2.800 5v13.500c3-.6 6-.4 8.200 1.200zM13 6.200c2.300-1.700 5.300-1.800 8.200-1.200v13.500c-3-.6-6-.4-8.200 1.200z" fill="currentColor" stroke="none"/>'],
  write:['#0f9a68','#0a6646','<path d="M4 20l1.200-5L16 4.200a1.900 1.900 0 0 1 2.700 0l1.100 1.100a1.900 1.900 0 0 1 0 2.700L9 18.800z" fill="currentColor" stroke="none"/>'],
  diktat:['#7d5bd6','#5639a3','<path d="M4 10v4M8 6.500v11M12 9.500v5M15 19.500h6M16.500 15l4-6"/>'],
  star:['#ffcc00','#c79a00','<path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.300 6.100 20.500l1.200-6.500L2.500 9.400l6.600-.9z" fill="currentColor" stroke="none"/>']};

/* ---------- the stops of a level: always the same order. In a stage listening and reading take turns and no topic follows itself ---------- */
const made={},where=new Map();
function stages(lv){
  if(made[lv])return made[lv];
  const B=(D.BANK||{})[lv]||{},of=(k,t)=>(B[k]||[]).filter(x=>(x.topic||'frei')===t).map(x=>({id:x.id,k,x,topic:t}));
  const out=M().stages.map(s=>{
    const by=(k,turn)=>{const q=s.topics.map((_,i)=>of(k,s.topics[(i+turn)%s.topics.length])),r=[];while(q.some(a=>a.length))for(const a of q)if(a.length)r.push(a.shift());return r};
    const L=by('listen',0),R=by('read',1),W=by('write',2),T=by('diktat',0),a=[];
    while(L.length||R.length||W.length||T.length){if(L.length)a.push(L.shift());if(R.length)a.push(R.shift());if(a.length%4===2||!(L.length||R.length)){const w=W.shift()||T.shift();if(w)a.push(w)}}
    const n={};for(const p of a){const H=(M().houses||{})[p.topic]||[];p.house=H.length?H[(n[p.topic]=(n[p.topic]??-1)+1)%H.length]:['timber','','#7a4a2c']}
    if(a.length)a.push({id:`star-${lv}-${s.id}`,k:'star'});
    return{...s,stops:a}}).filter(s=>s.stops.length);
  let i=0;out.forEach((s,si)=>s.stops.forEach(p=>{p.i=i++;p.s=si}));
  return made[lv]=out}
const all=lv=>stages(lv).flatMap(s=>s.stops),real=lv=>all(lv).filter(p=>p.k!=='star');
const find=id=>{if(!where.size)for(const l of LVS)for(const p of all(l))where.set(p.id,{lv:l,p});return where.get(id)};

/* ---------- progress ---------- */
/* before the map there was only a list of the texts she was shown: as many of the last ones as she passed count as done */
function load(){
  let m=store.get(KEY,null);if(m)return m;
  m={};const seen=store.get('dt_bank_seen_v1',[]),n={};
  for(const s of S.scores)if(s.score>=PASS&&!s.ai&&!s.pron&&!s.course)n[s.skill+s.lvl]=(n[s.skill+s.lvl]||0)+1;
  for(const id of[...seen].reverse()){const f=find(id);if(!f)continue;const k=(f.p.k==='diktat'?'listen':f.p.k)+f.lv;if(n[k]>0){n[k]--;m[id]=0}}
  store.set(KEY,m);return m}
let moved=null; // the stop she has just done: the bus starts from there
D.mapDone=(id,score)=>{
  if(!D.mapOn())return;const f=find(id);if(!f)return;
  D.trk('map_stop',{level:f.lv,kind:f.p.k,score:Math.round(score||0)});
  if(f.p.k!=='write'&&f.p.k!=='star'&&score<PASS)return;
  const m=load(),first=m[id]==null,cur=next(f.lv,m);
  m[id]=Math.max(m[id]||0,Math.round(score||0));store.set(KEY,m);
  if(first&&cur&&cur.id===id)moved=id;lvl=f.lv};
const next=(lv,m,k)=>all(lv).find(p=>m[p.id]==null&&(!k||p.k===k));
const opened=(p,lv,m)=>m[p.id]!=null||p===next(lv,m)||(p.k!=='star'&&p===next(lv,m,p.k)); // of each kind the next one is open: one hard text never blocks the others

/* ---------- drawing ---------- */
const XS=[262,138,112,150,250,284],STEP=150,TOP=230;
const win=(x,y,w,t,on)=>`<rect class="sm-win" x="${x}" y="${y}" width="${w}" height="${t}" rx="3" fill="${on?'#ffd45e':'var(--m-dim)'}"/>`;
const sign=(x,y,w,t,bg,fg='#fff')=>t?`<rect x="${x}" y="${y}" width="${w}" height="22" rx="4" fill="${bg}"/><text class="sm-de" x="${x+w/2}" y="${y+16.500}" text-anchor="middle" font-size="16" fill="${fg}">${esc(t)}</text>`:'';
const wd=t=>Math.max(48,t.length*8.200+14),mid=(y,t,bg,fg)=>sign(62-wd(t)/2,y,wd(t),t,bg,fg);
const wall=(y,rx=4)=>`<rect y="${y}" width="124" height="${118-y}" rx="${rx}" fill="var(--m-wall)"/>`,door=(x,y,c,w=26)=>`<rect x="${x}" y="${y}" width="${w}" height="${118-y}" rx="3" fill="${c}"/>`;
const gable=c=>`<path d="M-7 46L62 4l69 42z" fill="${c}"/>`;
const HOUSE={
  gable:(o,t,c)=>gable('#d9553f')+wall(44,0)+win(12,76,24,22,o)+win(88,76,24,22,o)+door(48,78,c,28)+mid(49,t,c),
  block:(o,t,c)=>wall(14)+`<rect x="-4" y="8" width="132" height="12" rx="4" fill="${c}"/>`+[10,39,68,97].map(x=>win(x,54,17,17,o)+win(x,82,17,17,o)).join('')+mid(26,t,c),
  shop:(o,t,c)=>wall(20)+`<rect x="-4" y="12" width="132" height="12" rx="4" fill="${c}"/>`+win(10,68,42,34,o)+win(92,68,22,34,o)+door(59,66,c)+mid(36,t,c),
  awning:(o,t,c)=>wall(32)+[0,1,2,3,4,5].map(i=>`<path d="M${i*21-1} 32h21v15a10.500 10.500 0 0 1-21 0z" fill="${i%2?'#fff':c}"/>`).join('')+win(10,80,38,26,o)+win(92,80,22,26,o)+door(57,78,c)+mid(5,t,c),
  hall:(o,t,c)=>`<path d="M-4 118V54a66 48 0 0 1 132 0v64z" fill="var(--m-wall)"/><path class="sm-win" d="M10 74a52 34 0 0 1 104 0z" fill="${o?'#ffd45e':'var(--m-dim)'}"/><circle cx="62" cy="24" r="12" fill="#fff" stroke="#151515" stroke-width="3"/><path d="M62 17v7l5 3" stroke="#151515" stroke-width="2.500" fill="none"/>`+door(47,102,'#5b6472',30)+mid(77,t,c),
  post:(o,t,c)=>`<rect y="26" width="124" height="92" rx="4" fill="${c}"/><path d="M-6 26h136l-10-18H4z" fill="#e0a800"/>`+win(12,72,28,26,o)+win(84,72,28,26,o)+door(49,70,'#151515')+mid(38,t,'#151515',c),
  timber:(o,t,c)=>gable('#b5523b')+wall(44,0)+[14,50,86].map(x=>win(x,56,22,20,o)).join('')+win(14,88,22,20,o)+win(86,88,22,20,o)+door(50,84,c,24)+`<path d="M0 44v74M124 44v74M0 82h124M42 44v74M80 44v74" stroke="${c}" stroke-width="4" opacity=".75"/>`,
  tower:(o,t,c)=>`<path d="M44 34L62-6l18 40z" fill="${c}"/><rect x="46" y="32" width="32" height="40" fill="var(--m-wall)"/><circle cx="62" cy="42" r="8" fill="#fff" stroke="#151515" stroke-width="2.500"/><path d="M62 37v5l3 2" stroke="#151515" stroke-width="2" fill="none"/>`+wall(56)+`<rect x="-4" y="52" width="48" height="8" rx="3" fill="${c}"/><rect x="80" y="52" width="48" height="8" rx="3" fill="${c}"/>`+win(10,88,18,20,o)+win(96,88,18,20,o)+door(48,86,c,28)+mid(62,t,c),
  columns:(o,t,c)=>`<path d="M-6 42L62 6l68 36z" fill="var(--m-wall)"/><circle cx="62" cy="28" r="6" fill="${c}"/><rect x="2" y="64" width="120" height="48" class="sm-win" fill="${o?'#ffd45e':'var(--m-dim)'}"/>`+[4,30,82,108].map(x=>`<rect x="${x}" y="64" width="12" height="48" fill="var(--m-wall)"/>`).join('')+door(49,72,c)+`<rect x="-6" y="110" width="136" height="9" rx="2" fill="var(--m-wall)"/><rect x="-6" y="40" width="136" height="26" fill="var(--m-wall)"/>`+mid(42,t,c),
  office:(o,t,c)=>`<rect x="14" y="-8" width="96" height="126" rx="5" fill="var(--m-wall)"/>`+[0,1,2].map(r=>[24,46,68,90].map(x=>win(x-2,(r<1?2:16+r*24),14,16,o)).join('')).join('')+door(49,94,c)+mid(22,t,c),
  factory:(o,t,c)=>`<rect x="96" y="-4" width="16" height="50" fill="${c}"/><path d="M0 48L31 26v22L62 26v22L93 26v22h31v70H0z" fill="var(--m-wall)"/>`+win(10,82,30,22,o)+win(48,82,24,22,o)+door(84,80,c,30)+mid(52,t,c)};
const tree=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="3" rx="20" ry="6" fill="#0b1a33" opacity=".16"/><rect x="-4" y="-18" width="8" height="21" rx="3" fill="var(--m-trunk)"/><circle cy="-34" r="22" fill="var(--m-leaf)"/><circle cx="-6" cy="-40" r="12" fill="var(--m-leaf2)"/></g>`;
const BUS=`<g class="sm-bus"><g class="sm-flip"><ellipse cy="19" rx="34" ry="7" fill="#0b1a33" opacity=".25"/><rect x="-34" y="-22" width="68" height="38" rx="9" fill="#ffcc00"/><rect x="-34" y="4" width="68" height="6" fill="#151515"/><rect x="-28" y="-15" width="15" height="14" rx="3" fill="#cdeeff"/><rect x="-9" y="-15" width="15" height="14" rx="3" fill="#cdeeff"/><rect x="11" y="-15" width="19" height="16" rx="3" fill="#cdeeff"/><circle cx="-18" cy="16" r="8" fill="#151515"/><circle cx="18" cy="16" r="8" fill="#151515"/><circle cx="-18" cy="16" r="3" fill="#cfd6e0"/><circle cx="18" cy="16" r="3" fill="#cfd6e0"/><circle cx="32" cy="9" r="3" fill="#fff3b0"/></g></g>`;
const pos=(p,j)=>[p.k==='star'?180:XS[j%XS.length],TOP+j*STEP];
function stopSvg(p,x,y,state,target){ // state: done, open, off
  const[c,cd,ic]=LOOK[p.k],on=state!=='off',R=target?45:39,bx=Math.min(Math.max(x,96),294);
  return`<g class="sm-stop" tabindex="0" role="button" data-id="${esc(p.id)}" aria-label="${NAME[p.k]}، ${state==='done'?'مكتمل':on?'مفتوح':'مغلق'}">
  ${target?`<circle class="sm-halo" cx="${x}" cy="${y+4}" r="${R+13}" fill="${c}" opacity=".3"/>`:''}<ellipse cx="${x}" cy="${y+9}" rx="${R}" ry="${R-3}" fill="${on?cd:'var(--m-offb)'}"/><g class="sm-face"><ellipse cx="${x}" cy="${y}" rx="${R}" ry="${R-3}" fill="${on?c:'var(--m-off)'}"/><path d="M${x-R+9} ${y-7}a${R-9} ${R-12} 0 0 1 ${R-9} ${-(R-16)}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="${on?.45:.12}"/><svg x="${x-21}" y="${y-21}" width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" style="color:${on?p.k==='star'?'#151515':'#fff':'var(--m-offi)'}">${ic}</svg></g>
  ${state==='done'?`<circle cx="${x+30}" cy="${y+25}" r="14" fill="#fff"/><path d="M${x+23} ${y+25}l5 6 9-11" fill="none" stroke="#0f9a68" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`:''}
  ${target?`<g class="sm-bub"><path d="M${x-12} ${y+68}h24l-12-15z" fill="#fff"/><rect x="${bx-54}" y="${y+66}" width="108" height="46" rx="16" fill="#fff"/><text x="${bx}" y="${y+97}" text-anchor="middle" font-size="21" font-weight="700" fill="#151515">ابدئي</text></g>`:''}</g>`}
const plate=s=>`<g transform="translate(16 72)"><path d="M22 50v40M130 50v40" stroke="#8b95a3" stroke-width="6"/><rect width="152" height="60" rx="9" fill="#ffcc00"/><rect x="4" y="4" width="144" height="52" rx="7" fill="none" stroke="#151515" stroke-width="3"/><text class="sm-de" x="76" y="29" text-anchor="middle" font-size="23" fill="#151515">${esc(s.de)}</text><text x="76" y="47" text-anchor="middle" font-weight="600" font-size="12.500" fill="#151515">${esc(s.ar)}</text></g>`;
const GLOW='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="sm-lg"><stop stop-color="#ffd45e" stop-opacity=".5"/><stop offset="1" stop-color="#ffd45e" stop-opacity="0"/></radialGradient></defs></svg>';
/* what lies between two stages (a river, every second time a railway), and the sky over the first one */
function scene(si){
  const sky=si===0,cut=sky?'':si%2?`<path d="M-5 6q100-26 200 0t200 0v52q-100 26-200 0t-200 0z" fill="var(--m-water)"/><path d="M30 28q18-9 36 0M300 38q18-9 36 0M262 16q14-7 28 0M80 48q14-7 28 0" stroke="var(--m-wave)" stroke-width="4" fill="none" stroke-linecap="round"/>`
    :`<path d="M0 22h390M0 42h390" stroke="#8b95a3" stroke-width="4"/><path d="M6 16v32${Array.from({length:19},(_,i)=>`M${26+i*20} 16v32`).join('')}" stroke="var(--m-trunk)" stroke-width="6"/>`;
  const rails=si&&si%2===0;
  const back=sky?`<rect width="390" height="110" fill="var(--m-sky)"/><g class="sm-night">${[[40,24],[90,50],[150,18],[262,30],[214,46],[352,72]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`).join('')}</g><circle cx="318" cy="36" r="18" fill="var(--m-sun)"/><path d="M0 74q90-44 190-16t200-18v90H0z" fill="var(--m-gr2)"/>`:'';
  return{sky,rails,cut,back}}
function stageSvg(s,si,last,lv,m,aim){
  const n=s.stops.length,H=TOP+(n-1)*STEP+130,pts=[[195,-10],...s.stops.map((p,j)=>pos(p,j)),[195,H+10]];
  const road=pts.slice(1).reduce((d,p,i)=>{const a=pts[i],k=(p[1]-a[1])/2;return d+`C${a[0]} ${a[1]+k} ${p[0]} ${p[1]-k} ${p[0]} ${p[1]}`},`M${pts[0]}`);
  const{sky,rails,cut,back}=scene(si);
  return`<svg class="sm-stage" data-s="${si}" viewBox="0 0 390 ${H}" role="group" aria-label="${esc(s.ar)}"><rect y="${sky?96:0}" width="390" height="${H}" fill="var(--m-gr)"/>${back}
  ${s.stops.map((p,j)=>`<ellipse cx="${j%2?60:335}" cy="${TOP+j*STEP+60}" rx="95" ry="44" fill="var(--m-gr2)"/>`).join('')}${rails?'':cut}
  <path d="${road}" fill="none" stroke="var(--m-edge)" stroke-width="62"/><path class="sm-road" d="${road}" fill="none" stroke="var(--m-road)" stroke-width="50"/><path d="${road}" fill="none" stroke="#fff" stroke-width="3.500" stroke-dasharray="14 16" opacity=".75"/>${rails?cut:''}
  ${s.stops.map((p,j)=>{const[x,y]=pos(p,j);if(!p.house)return tree(40,y+20)+tree(80,y+44,.7)+tree(346,y+10,.9);
    const left=x>195,bx=left?24:240,by=y-40,o=m[p.id]!=null,[shape,t,c]=p.house;
    return(o?`<ellipse class="sm-night" cx="${bx+62}" cy="${by+84}" rx="112" ry="76" fill="url(#sm-lg)"/>`:'')+tree(left?372:14,y-52,.8)+`<g transform="translate(${bx} ${by})"><ellipse cx="62" cy="118" rx="72" ry="9" fill="#0b1a33" opacity=".15"/>${(HOUSE[shape]||HOUSE.timber)(o,t,c)}</g>`}).join('')}
  ${plate(s)}
  <g class="sm-busat"></g>${s.stops.map((p,j)=>stopSvg(p,...pos(p,j),m[p.id]!=null?'done':opened(p,lv,m)?'open':'off',p===aim)).join('')}</svg>`}

/* ---------- the bus ---------- */
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
let run=0;
function bus(p){const root=$('#s-map'),svg=root&&root.querySelector(`.sm-stage[data-s="${p.s}"]`);if(!svg)return null;
  let g=root.querySelector('.sm-bus');const at=svg.querySelector('.sm-busat');if(!g||g.ownerSVGElement!==svg){if(g)g.remove();at.innerHTML=BUS;g=at.firstChild}
  const road=svg.querySelector('.sm-road'),len=road.getTotalLength();
  /* the place on the road at the height y */
  const by=y=>{let a=0,b=len;for(let k=0;k<20;k++){const q=(a+b)/2;road.getPointAtLength(q).y<y?a=q:b=q}return a};
  return{by,put:l=>{l=Math.max(14,l);const a=road.getPointAtLength(l),b=road.getPointAtLength(l+4);g.setAttribute('transform',`translate(${a.x} ${a.y-8})`);g.firstChild.setAttribute('transform',b.x<a.x?'scale(-1 1)':'')}}}
const yOf=p=>TOP+stages(lvl)[p.s].stops.indexOf(p)*STEP;
function drive(from,to){
  const b=bus(to);if(!b)return;const end=b.by(yOf(to))-92;if(!from||still()){b.put(end);return}
  const start=from.s===to.s?b.by(yOf(from))-92:14,my=++run,t0=performance.now(),T=1500;b.put(start);
  const f=t=>{if(my!==run)return;const u=Math.min(1,Math.max(0,(t-t0-350)/T)),e=u<.5?2*u*u:1-(-2*u+2)**2/2;b.put(start+(end-start)*e);if(u<1)requestAnimationFrame(f)};requestAnimationFrame(f)}

/* ---------- the screen ---------- */
let lvl='',aimK='';
const pathLv=()=>LVS.includes(D.P().level)?D.P().level:'A2';
const count=(lv,m)=>{const r=real(lv);return[r.filter(p=>m[p.id]!=null).length,r.length]};
const stopEl=id=>[...document.querySelectorAll('#s-map .sm-stop')].find(e=>e.dataset.id===id);
const see=(id,smooth)=>{const g=stopEl(id);if(!g)return;const r=g.querySelector('.sm-face').getBoundingClientRect();window.scrollTo({top:window.scrollY+r.top+r.height/2-innerHeight*.5,behavior:smooth&&!still()?'smooth':'auto'})};
let aim=null;
D.mapShow=({kind='',reset=false}={})=>{
  const root=$('#s-map');if(!root)return;
  if(reset||!lvl){lvl=pathLv();aimK=kind}else if(kind)aimK=kind;
  const m=load(),L=stages(lvl),nx=next(lvl,m),[n,of]=count(lvl,m),from=moved&&(find(moved)||{}).p;moved=null;
  aim=(aimK&&!from&&next(lvl,m,aimK))||nx||null;if(from)aimK='';
  root.innerHTML=`${GLOW}<div class="sm-town">${L.map((s,i)=>stageSvg(s,i,i===L.length-1,lvl,m,aim)).join('')}</div>`;
  const bar=h('i');bar.style.width=(of?n/of*100:0)+'%';
  root.prepend(h('div',{class:'sm-head'},h('button',{class:'sm-lv',type:'button','aria-label':'غيّري المستوى',onclick:levels},h('span',{class:'sm-de',dir:'ltr',text:lvl}),h('span',{'aria-hidden':'true',text:'▾'})),
    h('div',{},h('p',{},h('b',{text:'خريطة المهارات'}),h('small',{text:`${n} من ${of}`})),h('div',{class:'sm-bar'},bar))));
  root.append(h('button',{class:'sm-jump',type:'button','aria-label':'إلى محطتي',hidden:true,onclick:()=>aim&&see(aim.id,true)}));
  root.lastChild.innerHTML='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v15M5 12l7 7 7-7"/></svg>';
  D.applyGender&&D.applyGender();
  const seq=D.viewSeq,go=aim||all(lvl).slice(-1)[0];
  drive(from,go);requestAnimationFrame(()=>requestAnimationFrame(()=>{if(D.viewSeq===seq&&document.body.dataset.view==='skills'&&!$('#s-area').firstChild)see(go.id)}))};
$('#s-map').addEventListener('click',e=>{const g=e.target.closest('.sm-stop');if(g)tap(g)});
$('#s-map').addEventListener('keydown',e=>{const g=e.target.closest('.sm-stop');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();tap(g)}});
window.addEventListener('scroll',()=>{const b=document.querySelector('#s-map .sm-jump');if(!b||!aim||$('#v-skills').hidden)return;const g=stopEl(aim.id);if(!g)return;const r=g.getBoundingClientRect(),up=r.bottom<110,dn=r.top>innerHeight-90;b.hidden=!(up||dn);b.classList.toggle('up',up)},{passive:true});

function sheet(label,...kids){
  const close=()=>{el.remove();if(back&&back.isConnected)back.focus({preventScroll:true})},back=document.activeElement;
  const el=h('div',{class:'sheet mapsheet',role:'dialog','aria-modal':'true','aria-label':label,onclick:e=>{if(e.target===el)close()}},h('div',{class:'sheet-in'},h('div',{class:'sheet-top'},h('span',{class:'sm-k',text:label}),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:close})),...kids.flat()));
  document.body.append(el);D.applyGender&&D.applyGender();const b=el.querySelector('.sm-go');if(b)b.focus({preventScroll:true});return{el,close}}
/* the same town for js/talkmap.js */
D.mapArt={HOUSE,tree,scene,plate,GLOW,LOOK,esc,sheet,still};
const kindAr=p=>((D.skillKinds()[p.k]||[]).find(k=>k[0]===p.x.kind)||[])[1]||'';
/* titles and situations of the bank are Arabic or in the language learned: with another interface the topic names the stop */
const arUi=()=>!D.lang||D.lang()==='ar';
const nameOf=p=>(p.k!=='write'&&((arUi()&&p.x.title_ar)||p.x.title_de))||(D.TOPICS[p.topic]||[''])[0]||NAME[p.k];
function tap(g){
  const f=find(g.dataset.id);if(!f)return;const{p,lv}=f,m=load();
  if(!opened(p,lv,m)){g.classList.remove('sm-shake');void g.getBoundingClientRect();g.classList.add('sm-shake');toast('تُفتح بعد المحطات التي قبلها');return}
  if(p.k==='star')return finale(p,lv,m);
  const o=p.k!=='diktat'&&D.pathOpenFor&&D.pathOpenFor(p.k),best=m[p.id];
  const what=p.k==='write'?(arUi()&&p.x.situation_ar)||p.x.situation_de:p.k==='diktat'?`${(p.x.sentences||[]).length} جمل تسمعينها وتكتبينها.`:`${(p.x.questions||[]).length} أسئلة. تحتاجين ${PASS}% لتنتقل الحافلة.`;
  const s=sheet(NAME[p.k],h('h3',{class:'sm-t',dir:'auto',text:nameOf(p)}),kindAr(p)?h('p',{class:'why',text:kindAr(p)}):null,h('p',{text:what}),best?h('p',{class:'why',text:`أفضل نتيجة: ${best}%`}):null,
    o&&o.level===lv&&best==null?h('p',{class:'sm-credit',text:`يُحسب لمساركِ: ${o.label}.`}):null,
    h('button',{class:'btn sm-go',type:'button',text:best==null?'ابدئي':'أعيدي التمرين',onclick:()=>{s.close();start(p,lv)}}));
  s.el.style.setProperty('--k',LOOK[p.k][0])}
function start(p,lv){
  if(D.CTX){D.CTX.unit=null;D.CTX.step=null;D.CTX.grammar=''}
  D.bankSeen(p.id);lvl=lv;
  if(p.k==='write')D.skillsShow('write',{task:{...p.x,_id:p.id},level:lv});
  else D.skillsOpenShared({kind:p.k,level:lv,key:(p.x.kind||p.k)+'|',data:D.bankPrep(p.x)});
  D.mapHead(p.id)}
D.mapRetry=id=>{const f=find(id);if(f)start(f.p,f.lv)};
D.mapHas=id=>!!find(id);
D.mapHead=id=>{const f=find(id);if(!f||!D.mapOn()||document.body.dataset.view!=='skills')return;const s=stages(f.lv)[f.p.s];
  D.focusOn($('#v-skills'),{kicker:s.ar,title:NAME[f.p.k],keep:true})};
D.mapHeadOff=()=>{const v=$('#v-skills');if(v._focusOff)v._focusOff();for(const e of v.querySelectorAll(':scope > .focus-head'))e.remove()};

/* the end of a stage: the sign every town in the country puts up where it ends, its name crossed out */
function finale(p,lv,m){
  const L=stages(lv),s=L[p.s],nx=L[p.s+1],first=m[p.id]==null,i=LVS.indexOf(lv),up=!nx&&LVS[i+1];
  const done=()=>{x.close();if(first){D.mapDone(p.id,1);D.gainXP&&D.gainXP(20)}if(up)lvl=up;D.mapShow()};
  if(first)D.chime&&D.chime('done');
  const x=sheet('ختام المرحلة',h('div',{class:'sm-end'},h('div',{class:'sm-ort sm-de',dir:'ltr',text:s.de}),h('h3',{class:'sm-t',text:'أنهيتِ هذه المرحلة 🎉'}),h('p',{text:first?'أضأتِ كل بيوت الحي. +20 نقطة':'كل بيوت هذا الحي مضاءة.'})),
    h('button',{class:'btn sm-go',type:'button',text:first?nx?'إلى المرحلة التالية':up?`إلى خريطة ${up}`:'إلى الخريطة':'إلى الخريطة',onclick:first?done:()=>x.close()}))}
/* another level: signs instead of a menu */
function levels(){
  const m=load(),s=sheet('المستوى',h('div',{class:'sm-lvs'},LVS.map(l=>{const[n,of]=count(l,m);return h('button',{type:'button',class:'sm-lvb','aria-pressed':String(l===lvl),onclick:()=>{s.close();lvl=l;moved=null;aimK='';D.mapShow()}},h('span',{class:'sm-de',dir:'ltr',text:l}),h('small',{text:l===pathLv()?'مستوى مساركِ':`${n} من ${of}`}))})),
    /* the level her results fit is only a suggestion: the map always starts at the level of the path */
    ['listen','read','write'].map(k=>[k,D.skillLevel(k)]).filter(([,l])=>l!==pathLv()).map(([k,l])=>h('p',{class:'why',text:`${NAME[k]}: نتائجكِ تناسب ${l}`})))}
})();
