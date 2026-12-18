/* ytbook.js — «كتاب يوتيوب»: a YouTube video with its German transcript underneath, sentence by sentence.
   The sentence being spoken is highlighted (and, roughly, the word). Two modes: «تشغيل» (tap a sentence → the video
   jumps there) and «ترجمة» (tap a word → the dictionary). The transcript comes from Gemini in 5-minute parts (the
   video clipped to the part), fetched while she watches; every part is kept on the device and in «مكتبة المجتمع»,
   so the same video never costs a request twice. */
(()=>{
'use strict';
const D=window.DT,{h,store,toast}=D;
const CH=300; // seconds per part
let apiP=null;
const loadAPI=()=>apiP||(apiP=new Promise(res=>{
  if(window.YT&&window.YT.Player)return res(window.YT);
  const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{try{prev&&prev()}catch{}res(window.YT)};
  const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>res(null);document.head.append(s);
  setTimeout(()=>res(window.YT&&window.YT.Player?window.YT:null),15000);
}));
const mmss=t=>{t=Math.max(0,Math.round(t));return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};

async function part(vid,k){
  const a=k*CH,b=a+CH,url='https://www.youtube.com/watch?v='+vid;
  const prompt=`Transkribiere den gesprochenen Text dieses YouTube-Videos wörtlich, NUR den Abschnitt von ${mmss(a)} bis ${mmss(b)}. Teile ihn in vollständige Sätze (ein Satz pro Eintrag; ein Satz, der über ${mmss(b)} hinausgeht, wird zu Ende geschrieben, ein Satz, der vor ${mmss(a)} begonnen hat, wird weggelassen). "t" ist die Startzeit des Satzes in Sekunden ab dem BEGINN DES GANZEN VIDEOS. Nichts zusammenfassen, nichts weglassen, keine Geräusche wie [Musik]. "end": true, wenn das Video in diesem Abschnitt endet. Gib NUR JSON: {"title":"Titel des Videos","sentences":[{"t":0,"de":""}],"end":false}`;
  const gen=async()=>{
    let r;const vp={fileData:{fileUri:url,mimeType:'video/*'}};
    try{r=await D.ask(prompt,{parts:[{...vp,videoMetadata:{startOffset:a+'s',endOffset:b+'s'}}],temp:.1,neutral:true})}
    catch(e){if(e&&e.code==='bad_key'&&!/api key/i.test(e.message||''))r=await D.ask(prompt,{parts:[vp],temp:.1,neutral:true});else throw e} // no clipping on this model: whole video, the prompt names the part
    let ss=(r&&Array.isArray(r.sentences)?r.sentences:[]).filter(x=>x&&x.de&&isFinite(+x.t)).map(x=>({t:+x.t,de:String(x.de).trim()}));
    if(a>0&&ss.length&&Math.max(...ss.map(x=>x.t))<=CH+30&&ss[0].t<a-30)ss=ss.map(x=>({...x,t:x.t+a})); // times given from the part's start
    ss.sort((x,y)=>x.t-y.t);
    return{title:String(r&&r.title||''),sentences:ss,end:!!(r&&r.end)};
  };
  return D.shared?D.shared.cached('video',`${vid}|${k}`,'-',gen,{title:''}):gen();
}

/* area: where to render; meta: {id,title,url,yt}; back(): leave; setTitle(t); toLesson(text) */
D.ytBook=(area,meta,{back,setTitle,toLesson}={})=>{
  const vid=meta.yt,url='https://www.youtube.com/watch?v='+vid;
  let mode=store.get('dt_ytmode','play'),player=null,dur=0,S=[],k=0,done=false,loading=false,curI=-1;
  const pid='ytp-'+meta.id+'-'+Date.now().toString(36);
  const title=h('h3',{class:'de',lang:'de',dir:'auto',style:'margin:10px 0 2px',text:meta.title||'YouTube'});
  const holder=h('div',{class:'ytb-player'},h('div',{id:pid}));
  const txt=h('div',{class:'ytb-text text',lang:'de',dir:'ltr'});
  const status=h('div',{class:'why ytb-st'});
  const hint=h('p',{class:'hint'});
  const modeBar=h('div',{class:'speed ytb-mode',role:'group','aria-label':'وضع الضغط على النص'});
  const more=h('button',{class:'btn ghost',type:'button',text:'الجزء التالي',hidden:true,onclick:()=>next()});
  const drawMode=()=>{modeBar.replaceChildren(...[['play','تشغيل'],['tr','ترجمة']].map(([m,t])=>h('button',{class:'mini',type:'button','aria-pressed':String(mode===m),text:t,onclick:()=>{mode=m;store.set('dt_ytmode',m);drawMode()}})));
    txt.classList.toggle('de',mode==='tr');txt.classList.toggle('ytb-play',mode==='play');
    hint.textContent=mode==='play'?'اضغطي على أي جملة ليعود الفيديو إليها.':'اضغطي على أي كلمة لترين معناها، وتُحفظ جملتها لبطاقاتكِ.'};
  area.replaceChildren(back?h('button',{class:'mini',type:'button',text:'← من محتواك',onclick:back}):null,
    h('div',{class:'reader ytbook'},title,
      h('div',{class:'acts'},h('a',{class:'btn ghost',href:url,target:'_blank',rel:'noopener',text:'افتحي في YouTube'}),
        toLesson?h('button',{class:'btn ghost',type:'button',text:'حوّليه إلى درس',onclick:()=>{if(!S.length){toast('انتظري حتى يظهر النص');return}toLesson(S.map(x=>x.de).join(' '))}}):null),
      holder,modeBar,hint,txt,status,h('div',{class:'acts'},more)));
  drawMode();

  const row=(x,i)=>h('div',{class:'yts','data-i':String(i),text:x.de});
  async function next(){
    if(loading||done)return;loading=true;more.hidden=true;status.replaceChildren(h('div',{class:'typing','data-expect':'45',text:k?'أستخرج الجزء التالي…':'أستخرج النص من الفيديو…'}));
    try{const r=await part(vid,k);
      if(r.title&&(!meta.title||meta.title==='YouTube')){meta.title=r.title;title.textContent=r.title;setTitle&&setTitle(r.title)}
      const last=S.length?S[S.length-1]:null;
      const add=r.sentences.filter(x=>!last||x.t>last.t+.3||x.de!==last.de&&x.t>=last.t);
      const at=S.length;S.push(...add);txt.append(...add.map((x,j)=>row(x,at+j)));
      k++;done=r.end||(dur&&k*CH>=dur)||!r.sentences.length;status.textContent='';more.hidden=done;
    }catch(e){status.textContent=D.failMsg(e);more.hidden=false}
    loading=false;
  }
  txt.addEventListener('click',e=>{
    if(mode!=='play')return;const el=e.target.closest('.yts');if(!el)return;
    const x=S[+el.dataset.i];if(!x)return;
    if(player&&player.seekTo){player.seekTo(x.t,true);player.playVideo&&player.playVideo()}else window.open(url+'&t='+Math.floor(x.t)+'s','_blank','noopener');
  });
  /* follow the video: current sentence, rough word, next part ahead of time */
  const paint=i=>{if(i===curI)return;const o=txt.children[curI];if(o)o.classList.remove('cur');curI=i;const el=txt.children[i];if(!el)return;el.classList.add('cur');
    const r=el.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight-90)el.scrollIntoView({block:'center',behavior:'smooth'})};
  const word=(i,t)=>{try{if(!window.Highlight||!CSS.highlights)return;const el=txt.children[i],x=S[i];if(!el||!x){CSS.highlights.delete('dt-word');return}
    const end=(S[i+1]&&S[i+1].t)||x.t+Math.max(2,x.de.length/14);const f=Math.min(.999,Math.max(0,(t-x.t)/Math.max(.5,end-x.t)));
    const s=el.firstChild&&el.firstChild.nodeValue||'';let c=Math.floor(f*s.length);while(c>0&&/\S/.test(s[c-1]))c--;const m=s.slice(c).match(/^\S+/);if(!m)return;
    const r=document.createRange();r.setStart(el.firstChild,c);r.setEnd(el.firstChild,c+m[0].length);CSS.highlights.set('dt-word',new Highlight(r))}catch{}};
  const timer=setInterval(()=>{
    if(!txt.isConnected){clearInterval(timer);try{CSS.highlights&&CSS.highlights.delete('dt-word')}catch{}return}
    if(!player||!player.getCurrentTime||!S.length)return;
    const t=+player.getCurrentTime()||0;let i=-1;for(let j=0;j<S.length;j++){if(S[j].t<=t+.2)i=j;else break}
    if(i>=0){paint(i);if(player.getPlayerState&&player.getPlayerState()===1)word(i,t)}
    if(!done&&!loading&&S.length&&t>S[S.length-1].t-60)next();
  },300);

  next();
  loadAPI().then(YT=>{
    if(!txt.isConnected)return;
    if(!YT){holder.replaceChildren(h('p',{class:'why',text:'تعذّر تحميل مشغّل YouTube. يمكنكِ فتح الفيديو في YouTube والقراءة هنا.'}));return}
    player=new YT.Player(pid,{videoId:vid,playerVars:{playsinline:1,rel:0,modestbranding:1},
      events:{onReady:()=>{try{dur=player.getDuration()||0}catch{}},
        onError:()=>{holder.replaceChildren(h('p',{class:'why',text:'صاحب الفيديو لا يسمح بعرضه خارج YouTube. افتحيه في YouTube وتابعي النص هنا.'}));player=null}}});
  });
};
})();
