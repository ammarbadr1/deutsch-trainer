/* learn.js — Learn From Anything: turn a YouTube video, article/web page, PDF, e-book (EPUB), podcast/audio
   or any pasted text into a lesson at the learner's level: adapted text, vocabulary, expressions, grammar,
   comprehension questions, exercises, conversation and call about the content, and a writing task. */
(()=>{
'use strict';
const D=window.DT,{$,h,de,store,norm,toast,LEVELS,S}=D;

/* ---------------- storage: lessons in localStorage, big source texts in IndexedDB ---------------- */
const LKEY='dt_lessons_v1';
const lessons=()=>store.get(LKEY,[]);
const saveLessons=a=>{store.set(LKEY,a.slice(-60));D.emit()};
const idb=(()=>{let p;const open=()=>p||(p=new Promise((res,rej)=>{try{const r=indexedDB.open(D.SK('dt'),1);r.onupgradeneeded=()=>r.result.createObjectStore('sources');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}));
  const tx=async(mode,fn)=>{const db=await open();return new Promise((res,rej)=>{const t=db.transaction('sources',mode);const st=t.objectStore('sources');const r=fn(st);t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)})};
  return{put:(k,v)=>tx('readwrite',s=>s.put(v,k)).catch(()=>{}),get:k=>tx('readonly',s=>s.get(k)).catch(()=>null),del:k=>{if(/^read_/.test(k))D.paraTr.drop(k);return tx('readwrite',s=>s.delete(k)).catch(()=>{})}}})();
D.srcDb=idb; // js/paratr.js keeps the translations beside the texts

/* ---------------- lazy libraries ---------------- */
const loadScript=src=>new Promise((res,rej)=>{if(document.querySelector(`script[src="${src}"]`))return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('load '+src));document.head.append(s)});
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',PDFW='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',JSZIP='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';

/* ---------------- Gemini helpers ---------------- */
const YT=/^(https?:\/\/)?(www\.|m\.)?(youtube\.com\/(watch\?v=|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/i;
function ytNorm(u){const m=u.match(YT);return m?'https://www.youtube.com/watch?v='+m[5]:null}
const outText=j=>{if(typeof j.output_text==='string')return j.output_text;if(Array.isArray(j.outputs)){const t=j.outputs.filter(o=>o&&typeof o.text==='string').map(o=>o.text);if(t.length)return t[t.length-1]}
  if(Array.isArray(j.steps)){const ts=[];for(const s of j.steps){if(s.type==='user_input')continue;for(const c of s.content||[])if(typeof c.text==='string')ts.push(c.text)}if(ts.length)return ts.join('')}return''};
async function interact(input,tools){ // newer Interactions API, used as a fallback
  const res=await D.gfetch('interactions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:S.model||'gemini-flash-lite-latest',input,...(tools?{tools}:{})})},{model:S.model||'gemini-flash-lite-latest'});
  const j=await res.json().catch(()=>({}));if(!res.ok)throw{code:res.status===429?'rate_limited':'http',message:j.error&&j.error.message};
  const t=outText(j);if(!t)throw{code:'empty'};return JSON.parse(t.slice(t.search(/[\[{]/),Math.max(t.lastIndexOf('}'),t.lastIndexOf(']'))+1));
}
const EXTRACT=(what,seg)=>LANG.P.extract({what,seg});
/* Gemini sometimes cannot open a page (blocked for bots, paywall, script-only) and answers with a short note
   such as „Es konnte kein Zugriff … erfolgen" instead of the content: that is a failure, not the article */
const FAIL_RE=LANG.FAIL_RE;
const failedExtract=x=>{if(!x||x.ok===false||!x.text)return true;const n=String(x.text).split(/\s+/).length;return n<15||(n<80&&FAIL_RE.test(x.text))};
async function fromYouTube(url,seg){
  const prompt=EXTRACT(LANG.P.extractVideo,seg);
  try{return await D.ask(prompt,{parts:[{fileData:{fileUri:url,mimeType:'video/*'}}],temp:.1})}
  catch(e){if(e&&e.code==='rate_limited')throw e;return interact([{type:'text',text:prompt},{type:'video',uri:url}])}
}
async function fromUrl(url,seg){
  const prompt=EXTRACT(LANG.P.extractUrl({url}),seg);
  try{return await D.ask(prompt,{tools:[{urlContext:{}}],temp:.1})}
  catch(e){if(e&&e.code==='rate_limited')throw e;return interact([{type:'text',text:prompt}],[{type:'url_context'}])}
}
async function upload(file){ // Files API (resumable) for files too large to send inline
  const key=D.keysFor(S.model||'gemini-flash-lite-latest')[0];
  const start=await fetch(D.API.replace('/v1beta/','/upload/v1beta/')+'files?key='+encodeURIComponent(key),{method:'POST',headers:{'X-Goog-Upload-Protocol':'resumable','X-Goog-Upload-Command':'start','X-Goog-Upload-Header-Content-Length':String(file.size),'X-Goog-Upload-Header-Content-Type':file.type||'application/octet-stream','Content-Type':'application/json'},body:JSON.stringify({file:{display_name:file.name}})});
  const url=start.headers.get('x-goog-upload-url');if(!url)throw{code:'http',message:'upload not allowed'};
  const up=await fetch(url,{method:'POST',headers:{'X-Goog-Upload-Offset':'0','X-Goog-Upload-Command':'upload, finalize'},body:file});
  const j=await up.json();if(!j.file||!j.file.uri)throw{code:'http',message:'upload failed'};
  for(let i=0;i<30&&j.file.state==='PROCESSING';i++){await new Promise(r=>setTimeout(r,2000));const g=await fetch(D.API+j.file.name+'?key='+encodeURIComponent(key));Object.assign(j.file,await g.json())}
  D.fileKey.set(j.file.uri,key);return j.file;
}
const b64file=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(f)});
async function fromMediaFile(file,seg,what){
  const mime=file.type||(/\.pdf$/i.test(file.name)?'application/pdf':/\.mp3$/i.test(file.name)?'audio/mp3':'audio/mpeg');
  const prompt=EXTRACT(what,seg);
  if(file.size<14e6)return D.ask(prompt,{parts:[{inlineData:{mimeType:mime,data:await b64file(file)}}],temp:.1});
  const f=await upload(file);return D.ask(prompt,{parts:[{fileData:{fileUri:f.uri,mimeType:f.mimeType||mime}}],temp:.1});
}

/* ---------------- local extraction: PDF, EPUB, text ---------------- */
async function pdfOpen(file){await loadScript(PDFJS);window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFW;return window.pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise}
async function pdfText(doc,from,to){let out='';for(let p=from;p<=to;p++){const pg=await doc.getPage(p);const c=await pg.getTextContent();let line='';for(const it of c.items){line+=it.str+(it.hasEOL?'\n':' ')}out+=line.replace(/[ \t]+/g,' ').replace(/-\n(\p{Ll})/gu,'$1')+'\n\n'}return out.trim()}
async function epubOpen(file){
  await loadScript(JSZIP);const zip=await window.JSZip.loadAsync(file);
  const cont=await zip.file('META-INF/container.xml').async('text');const opfPath=new DOMParser().parseFromString(cont,'application/xml').querySelector('rootfile').getAttribute('full-path');
  const base=opfPath.includes('/')?opfPath.slice(0,opfPath.lastIndexOf('/')+1):'';
  const opf=new DOMParser().parseFromString(await zip.file(opfPath).async('text'),'application/xml');
  const title=(opf.querySelector('metadata title, title')||{}).textContent||file.name;
  const man={};for(const it of opf.querySelectorAll('manifest item'))man[it.getAttribute('id')]=it.getAttribute('href');
  const chapters=[];
  for(const ref of opf.querySelectorAll('spine itemref')){const href=man[ref.getAttribute('idref')];if(!href)continue;const f=zip.file(decodeURIComponent(base+href));if(!f)continue;
    const doc=new DOMParser().parseFromString(await f.async('text'),'text/html');const text=(doc.body?doc.body.innerText||doc.body.textContent:'').replace(/\n{3,}/g,'\n\n').trim();
    if(text.split(/\s+/).length<40)continue;const hd=doc.querySelector('h1,h2,h3,title');chapters.push({title:(hd&&hd.textContent.trim())||(LANG.P.chapter+' '+(chapters.length+1)),text})}
  return{title,chapters};
}
function chunk(text,words=1100){const paras=text.split(/\n\s*\n/);const parts=[];let cur=[];let n=0;for(const p of paras){const w=p.split(/\s+/).length;if(n+w>words&&cur.length){parts.push(cur.join('\n\n'));cur=[];n=0}cur.push(p);n+=w}if(cur.length)parts.push(cur.join('\n\n'));
  return parts.flatMap(p=>{const ws=p.split(/\s+/);if(ws.length<=words*1.6)return[p];const out=[];for(let i=0;i<ws.length;i+=words)out.push(ws.slice(i,i+words).join(' '));return out})}

/* ---------------- lesson generation ---------------- */
/* lessons from her own content start at the level of her path (Ammar, 2026-12-24); she can choose another */
const lvFor=()=>D.P().level||'A2';
async function makeLesson(src,shared=false){
  const lvl=lvFor(src.type);const gram=(D.GRAMMAR_ALL||[]).filter(g=>D.GRAMMAR_ALL.indexOf(g)<D.GRAMMAR_ALL.length).map(g=>g[0]).slice(0,48).join(' | ');
  const r=await D.ask(LANG.P.contentLesson({D,shared,lvl,src,gram}),{temp:.4,neutral:shared,deep:true});
  r.questions=(await D.checkQuestions(r.adapted_text_de,r.questions,{level:lvl,neutral:shared})).questions;
  if(shared&&Array.isArray(r.exercises)&&D.checkExercises)try{r.exercises=(await D.checkExercises(r.exercises,{level:lvl,neutral:true})).items.map(D.exClean)}catch(e){console.warn(e)}
  return r;
}

/* ---------------- UI ---------------- */
const TYPE_AR={youtube:'فيديو YouTube',web:'مقالة / موقع',pdf:'كتاب PDF',epub:'كتاب إلكتروني',audio:'بودكاست / صوت',text:'نص'};
let view='home',cur=null,curRead=null,curText='';
D.learnShow=()=>{view==='yt'?ytHome():view==='song'?songHome():view==='lesson'&&cur?renderLesson(cur):view==='reader'&&curRead?renderReader(curRead,curText):home()};
D.srcRef&&(D.srcRef.learn=()=>view==='lesson'&&cur?{title:'درس: '+((cur.lesson&&cur.lesson.title_ar)||cur.title),ref:{t:'learn',id:cur.id}}:view==='reader'&&curRead?{title:'قراءة: '+curRead.title,ref:{t:'read',id:curRead.id}}:null);
D.rest.kind('content',d=>D.learnOpen(d.id));
D.learnOpen=id=>{const l=lessons().find(x=>x.id===id);if(!l){toast('هذا الدرس لم يعد في مكتبتكِ');return}cur=l;view='lesson';D.show('learn')};
const area=()=>$('#ln-area');
/* back.js: one level up from the open screen. «كتاب يوتيوب» and «تعلّمي مع أغنية» are first screens of their own, opened from «أتعلّم» */
let docUp=null;
const up=()=>view==='reader'?(curRead&&curRead.yt&&curRead.ytHome?curRead.ytHome==='song'?songHome:ytHome:home):view==='doc'?docUp:['lesson','busy','blocked','community'].includes(view)?home:null;
D.inner.learn=()=>{const f=up();return f?{n:f===community?2:1,fn:()=>{D.activityDone&&D.activityDone('learn');f()}}:null};
D.learnTop=()=>{if(view==='yt'||view==='song')view='home'};
/* she went back while something was being prepared: it does not open over what she does now */
const left=()=>view!=='busy';
function home(){
  view='home';const a=area();a.replaceChildren();
  /* one way in: a link, a pasted text or a file; then the learner chooses to read it as it is or to turn it into a lesson */
  const inp=h('textarea',{rows:'4',dir:'auto',placeholder:'الصقي رابطاً (YouTube، مقالة، PDF) أو نصاً بالألمانية…','aria-label':'رابط أو نص'});
  const segIn=h('input',{type:'text',dir:'ltr',placeholder:'02:00–08:30','aria-label':'الدقائق'});
  const segRow=h('label',{class:'f',style:'max-width:260px',hidden:true},'فيديو طويل؟ اختاري الدقائق (اختياري)',segIn);
  const fileIn=h('input',{type:'file',accept:'.pdf,.epub,.txt,.md,.mp3,.m4a,.wav,.ogg,.aac,.flac,audio/*,application/pdf,application/epub+zip,text/plain',hidden:true});
  const isUrl=v=>/^https?:\/\/\S+$/i.test(v.trim());
  inp.value=lastIn;inp.addEventListener('input',()=>{segRow.hidden=!/youtu\.?be/i.test(inp.value);lastIn=inp.value});
  const toLesson=()=>{const v=inp.value.trim();if(!v){inp.focus();return}if(isUrl(v)){fromLink(v,segIn.value.trim());return}
    if(v.split(/\s+/).length<20){toast('الصقي نصاً أطول قليلاً');return}fromText({type:'text',title:v.split(/\n/)[0].slice(0,60),text:v})};
  {const all=reads(),bad=new Set(all.filter(r=>r.url&&r.words<15).map(r=>r.id));if(bad.size){saveReads(all.filter(r=>!bad.has(r.id)));for(const id of bad)idb.del('read_'+id)}} // pages that were never read
  const rs=reads().slice().reverse();
  a.append(
    h('div',{class:'task-card reader-in'},h('h3',{text:'تعلّمي من محتوى يهمّكِ'}),
      h('p',{class:'why',style:'margin:0 0 6px',text:'فيديو أو مقالة أو كتاب أو بودكاست. اقرئيه كما هو مع ترجمة كل كلمة تضغطين عليها، أو حوّليه إلى درس بمستواكِ.'}),
      inp,segRow,
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'حوّليه إلى درس',onclick:toLesson}),
        h('button',{class:'btn ghost',type:'button',text:'اقرئيه كما هو',onclick:()=>{const v=inp.value.trim();if(v)readerStart(v);else inp.focus()}}),
        h('button',{class:'mini',type:'button',text:'أو اختاري ملفاً',onclick:()=>fileIn.click()})),fileIn,h('div',{id:'ln-file'}),
      h('p',{class:'hint',text:'الفيديو يجب أن يكون عاماً. المواقع التي تحتاج اشتراكاً لا يمكن قراءتها: الصقي نصها بدلاً من ذلك.'})),
    /* YouTube and songs live here, not in the overview of «أتعلّم» (Ammar, 2026-12-23) */
    h('div',{class:'ln-more'},
      h('button',{class:'lh-card',type:'button',onclick:ytHome},h('b',{text:'كتاب يوتيوب'}),h('span',{text:'فيديو ألماني ونصّه يتبع الكلام'})),
      h('button',{class:'lh-card',type:'button',onclick:()=>songHome()},h('b',{text:'تعلّمي مع أغنية'}),h('span',{text:'أغنية تختارينها، وكلماتها تتبع الغناء'}))),
    rs.length?h('div',{},h('h2',{class:'h2',text:'نصوصي المقروءة'}),h('div',{class:'weak reads'},rs.map(r=>h('div',{class:'wk'},de('b',r.title),
      h('p',{class:'why',style:'margin:4px 0',text:`${new Date(r.created).toLocaleDateString(D.locale?D.locale():'ar')} · ${r.words} كلمة`}),
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:r.yt?'شاهدي':'اقرئي',onclick:()=>D.readerOpen(r.id)}),h('button',{class:'mini',type:'button',text:'حذف',onclick:()=>{saveReads(reads().filter(x=>x.id!==r.id));idb.del('read_'+r.id);home()}})))))):null,
    D.shared&&D.shared.enabled()?h('div',{class:'task-card community-entry'},h('h3',{text:'مكتبة المجتمع'}),h('p',{style:'margin:0',text:'دروس جاهزة ولّدها مستخدمون آخرون من فيديوهات ومقالات عامة، ودروس قواعد وشروح: تفتح فوراً دون انتظار.'}),h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:'تصفّحي مكتبة المجتمع',onclick:community}))):null,
    h('h2',{class:'h2',text:'دروسي من المحتوى'}),libraryList());
  fileIn.addEventListener('change',()=>{const f=fileIn.files[0];if(f)fromFile(f);fileIn.value=''});
}
/* the kind of source as an icon at the top of each lesson card (label kept for screen readers and on hover) */
const TYPE_SVG={youtube:'<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor"/>',
  web:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  pdf:'<path d="M2 4h7a3 3 0 0 1 3 3v14a2.5 2.5 0 0 0-2.5-2.5H2zM22 4h-7a3 3 0 0 0-3 3v14a2.5 2.5 0 0 1 2.5-2.5H22z"/>',
  audio:'<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
  text:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h6"/>'};
TYPE_SVG.epub=TYPE_SVG.pdf;
function typeIcon(t){const lab=TYPE_AR[t]||t||'';const s=h('span',{class:'wk-ic',role:'img','aria-label':lab,title:lab});
  s.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TYPE_SVG[t]||TYPE_SVG.text}</svg>`;return s}
function libraryList(){
  const ls=lessons().slice().reverse();if(!ls.length)return D.emptyBox('لا دروس بعد. جرّبي فيديو تحبّينه أو مقالة عن موضوع يهمّكِ.','الصقي رابطاً أو نصاً',()=>{const t=document.querySelector('#ln-area textarea');if(t){t.scrollIntoView({block:'center'});t.focus()}},'learn');
  return h('div',{class:'weak'},ls.map(l=>{const done=Object.keys(l.done||{}).length,tot=6;return h('div',{class:'wk'},h('div',{class:'wk-top'},typeIcon(l.type),h('b',{text:l.lesson.title_ar||l.lesson.title_de||l.title})),
    h('p',{class:'why',style:'margin:4px 0'},de('span',l.lesson.title_de||''),` · ${l.level}${l.partCount>1?` · الجزء ${l.part+1} من ${l.partCount}`:''}`),
    h('div',{class:'bar',style:'height:8px'},h('i',{style:`width:${Math.round(done/tot*100)}%`})),
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'افتحي',onclick:()=>{cur=l;renderLesson(l)}}),
      l.partCount>1&&l.part+1<l.partCount?h('button',{class:'btn ghost',type:'button',text:'الجزء التالي',onclick:()=>nextPart(l)}):null,
      h('button',{class:'mini',type:'button',text:'حذف',onclick:()=>{saveLessons(lessons().filter(x=>x.id!==l.id));idb.del(l.srcKey);D.paraTr.drop('lesson_'+l.id);home()}})))}))
}
function busy(t){view='busy';area().replaceChildren(h('div',{class:'typing',text:t}));area().scrollIntoView({block:'start'})}
function fail(e){if(left())return;if(e&&e.code==='no_key'){home();D.needKey();return}area().replaceChildren(h('div',{class:'empty',text:D.failMsg(e)+(e&&e.message&&!/ \(/.test(D.failMsg(e))?' ('+e.message+')':'')}),h('div',{class:'acts',style:'justify-content:center'},h('button',{class:'btn',type:'button',text:'رجوع',onclick:home})))}

async function fromLink(u,seg){
  if(!S.key){D.needKey();return}
  const yt=ytNorm(u);
  if(D.shared&&D.shared.enabled()){busy('أبحث في مكتبة المجتمع…');try{const hit=await D.shared.get('learn',`${yt||u}|${seg||''}|0${LK()}`,lvFor(yt?'youtube':'web'));if(left())return;if(hit){openShared(hit);return}}catch{}}
  busy(yt?'أشاهد الفيديو وأفرّغ كلامه… (قد يستغرق دقيقة)':'أقرأ الصفحة…');
  try{const x=yt?await fromYouTube(yt,seg):await fromUrl(u,seg);if(left())return;if(failedExtract(x)){if(!yt)return readerBlocked(u);throw{code:'empty',message:'لم أجد محتوى كافياً'}}
    await fromText({type:yt?'youtube':/\.pdf($|\?)/i.test(u)?'pdf':'web',title:x.title||u,text:x.text,lang:x.lang,url:yt||u,seg,more:x.more})}
  catch(e){fail(e)}
}
async function fromFile(f){
  if(!S.key){D.needKey();return}
  const box=$('#ln-file');box.replaceChildren(h('div',{class:'typing',text:'أقرأ الملف…'}));
  try{
    if(/\.pdf$/i.test(f.name)||f.type==='application/pdf'){
      const doc=await pdfOpen(f);const n=doc.numPages;const from=h('input',{type:'number',min:'1',max:String(n),value:'1','aria-label':'من صفحة'}),to=h('input',{type:'number',min:'1',max:String(n),value:String(Math.min(n,4)),'aria-label':'إلى صفحة'});
      box.replaceChildren(h('p',{text:`«${f.name}»: ${n} صفحة. اختاري الصفحات التي تريدين التعلّم منها (يُفضّل 2–6 صفحات للدرس الواحد).`}),h('div',{class:'acts'},h('label',{class:'f'},'من',from),h('label',{class:'f'},'إلى',to),
        h('button',{class:'btn',type:'button',text:'حوّليها إلى درس',onclick:async()=>{const a=Math.max(1,+from.value),b=Math.min(n,Math.max(a,+to.value));busy('أستخرج نص الصفحات…');
          try{let text=await pdfText(doc,a,b);let lang;
            if(text.split(/\s+/).length<40){busy('الصفحات صور ممسوحة، أقرؤها بالذكاء الاصطناعي…');const x=await fromMediaFile(f,LANG.P.pages({a,b}),LANG.P.extractPdf);text=x.text;lang=x.lang}
            await fromText({type:'pdf',title:f.name.replace(/\.pdf$/i,'')+` (ص ${a}–${b})`,text,lang,pages:[a,b],pageCount:n})}catch(e){fail(e)}}})));
      return;
    }
    if(/\.epub$/i.test(f.name)){
      const book=await epubOpen(f);if(!book.chapters.length)throw{code:'empty',message:'no chapters'};
      const sel=h('select',{'aria-label':'الفصل'},book.chapters.map((c,i)=>h('option',{value:String(i),text:`${i+1}. ${c.title.slice(0,60)} (${c.text.split(/\s+/).length} كلمة)`})));
      box.replaceChildren(h('p',{text:`«${book.title}»: ${book.chapters.length} فصلاً. اختاري الفصل:`}),sel,h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'حوّليه إلى درس',onclick:()=>{const c=book.chapters[+sel.value];fromText({type:'epub',title:`${book.title} — ${c.title}`,text:c.text})}})));
      return;
    }
    if(/^audio\//.test(f.type)||/\.(mp3|m4a|wav|ogg|aac|flac|opus)$/i.test(f.name)){
      const seg=h('input',{type:'text',dir:'ltr',placeholder:'اختياري: 00:00–05:00','aria-label':'الدقائق'});
      box.replaceChildren(h('p',{text:`«${f.name}» (${(f.size/1e6).toFixed(1)} MB). للحلقات الطويلة اختاري جزءاً من 3–8 دقائق.`}),h('label',{class:'f',style:'max-width:260px'},'الدقائق',seg),
        h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'حوّليه إلى درس',onclick:async()=>{busy('أستمع إلى الحلقة وأفرّغها… (قد يستغرق دقيقة)');try{const x=await fromMediaFile(f,seg.value.trim(),LANG.P.extractAudio);await fromText({type:'audio',title:x.title||f.name,text:x.text,lang:x.lang,seg:seg.value.trim()})}catch(e){fail(e)}}})));
      return;
    }
    const text=await f.text();await fromText({type:'text',title:f.name,text});
  }catch(e){box.replaceChildren(h('p',{class:'why',text:'تعذّرت قراءة الملف: '+(e&&e.message||'')}))}
}
async function fromText(src){
  const parts=chunk(src.text);const id='l'+Date.now().toString(36);const srcKey='src_'+id;
  const pub0=isPublic(src);
  if(parts.length>1||!pub0)await idb.put(srcKey,{...src,parts});
  /* a pasted text or a file: someone may already have shared a lesson for exactly this text */
  if(!pub0&&D.shared&&D.shared.enabled()){busy('أبحث في مكتبة المجتمع…');try{const fp=await textKey(parts[0],0);const hit=await D.shared.get('learn',fp,lvFor(src.type));if(left())return;if(hit){openShared(hit,{srcKey,partCount:parts.length,title:src.title});return}}catch{}}
  busy(parts.length>1?`المحتوى طويل، قسّمته إلى ${parts.length} أجزاء. أجهّز درس الجزء الأول…`:'أجهّز الدرس بمستواكِ…');
  const pub=isPublic(src);
  try{const lesson=await makeLesson({...src,text:parts[0]},pub);
    const l={id,srcKey,...(src.readId?{fromRead:src.readId}:{}),type:src.type,title:src.title,url:src.url||'',seg:src.seg||'',level:lvFor(src.type),part:0,partCount:parts.length,excerpt:parts[0].slice(0,6000),lang:src.lang||'de',lesson,done:{},created:Date.now()};
    if(pub)shareLesson(l);
    saveLessons([...lessons(),l]);if(left()){ready();return}cur=l;D.act('read');D.gainXP(5);renderLesson(l);
  }catch(e){fail(e)}
}
const ready=()=>{toast('الدرس جاهز: تجدينه في «من محتواك»');if(view==='home')home()};
async function nextPart(l){
  const p=l.part+1;
  if(l.url&&D.shared&&D.shared.enabled()){try{const hit=await D.shared.get('learn',`${l.url}|${l.seg||''}|${p}${LK()}`,l.level);if(hit){openShared(hit);return}}catch{}}
  const src=await idb.get(l.srcKey);if(!src||!src.parts){toast('المصدر الأصلي غير محفوظ على هذا الجهاز. أدخليه مرة أخرى.');return}
  if(!l.url&&D.shared&&D.shared.enabled()){try{const hit=await D.shared.get('learn',await textKey(src.parts[p],p),l.level);if(hit){openShared(hit,{srcKey:l.srcKey,partCount:src.parts.length,title:l.title});return}}catch{}}
  busy(`أجهّز درس الجزء ${p+1} من ${src.parts.length}…`);const pub=isPublic(src);
  try{const lesson=await makeLesson({...src,text:src.parts[p]},pub);const nl={...l,id:'l'+Date.now().toString(36),part:p,excerpt:src.parts[p].slice(0,6000),lesson,done:{},created:Date.now()};if(pub)shareLesson(nl);saveLessons([...lessons(),nl]);if(left()){ready();return}cur=nl;renderLesson(nl)}catch(e){fail(e)}
}
/* ---------------- reader: a text or an article exactly as it is, every word tappable ---------------- */
let lastIn=''; // what she pasted stays in the box when a lesson request fails and the screen is drawn again
const RKEY='dt_reads_v1',reads=()=>store.get(RKEY,[]),saveReads=a=>store.set(RKEY,a.slice(-30));
const URL_RE=/https?:\/\/[^\s"'<>]+/i;
/* «اقرئيه كما هو» from the key card (js/ux.js): YouTube and pasted text need no key */
D.readAsIs=()=>{const i=document.querySelector('#v-learn .reader-in textarea');const v=(i&&i.value.trim())||lastIn.trim();if(v)readerStart(v);else if(i)i.focus()};
async function readerStart(input,title=''){
  const s=String(input||'').trim();const m=s.match(URL_RE);
  if(m&&s.split(/\s+/).length<=12){ // a link, alone or inside a short shared note
    const url=m[0].replace(/[),.;]+$/,'');const yv=url.match(YT);if(yv&&D.ytBook)return ytStart(yv[5],title); // «كتاب يوتيوب», no Gemini
    if(!S.key){D.needKey();return}
    busy('أقرأ الصفحة…');
    try{const x=await fromUrl(url,'');if(left())return;if(failedExtract(x))return readerBlocked(url);
      await readerSave({title:x.title||title||url,url,text:x.text,more:!!x.more})}catch(e){fail(e)}
    return;
  }
  if(s.split(/\s+/).length<3){toast('الصقي نصاً أطول قليلاً');return}
  await readerSave({title:title||s.split('\n')[0].slice(0,70),text:s});
}
function readerBlocked(url){
  view='blocked';area().replaceChildren(h('div',{class:'task-card'},h('h3',{text:'تعذّرت قراءة هذه الصفحة'}),
      h('p',{style:'margin:0 0 6px',text:'الموقع لا يسمح بقراءة صفحاته آلياً، أو يحتاج اشتراكاً. افتحي الصفحة في المتصفح، وحدّدي نص المقال، ثم شاركيه مع التطبيق أو انسخيه والصقيه في «القارئ».'}),
      h('div',{class:'acts'},h('a',{class:'btn',href:url,target:'_blank',rel:'noopener',text:'افتحي الصفحة'}),h('button',{class:'btn ghost',type:'button',text:'رجوع',onclick:home}))));
}
/* a YouTube video in the reader: player + transcript (ytbook.js); the same video reopens its saved entry */
/* fromHome: where «back» leads — true: «كتاب يوتيوب», 'song': «تعلّمي مع أغنية», false: «من محتواكِ» */
async function ytStart(vid,title='',fromHome=false,tx=null){
  const old=reads().find(x=>x.yt===vid);if(old){if(tx){const o=await idb.get('read_'+old.id);if(!(o&&o.yt&&(o.yt.lrc||o.yt.S&&o.yt.S.length)))await idb.put('read_'+old.id,{text:'',yt:tx})}old.ytHome=fromHome;renderReader(old,'');return}
  const id='r'+Date.now().toString(36);/* a shared video brings its text: without the count, home() took it for one that was never read and deleted it */
  const words=(tx&&tx.S||[]).reduce((n,x)=>n+x.de.split(/\s+/).length,0);const meta={id,title:title||'YouTube',url:'https://www.youtube.com/watch?v='+vid,yt:vid,words,created:Date.now()};
  await idb.put('read_'+id,tx?{text:'',yt:tx}:{text:''});const all=reads();for(const x of all.slice(0,Math.max(0,all.length+1-30)))idb.del('read_'+x.id);
  saveReads([...all,meta]);D.act('read');meta.ytHome=fromHome;renderReader(meta,'');
}
D.ytOpen=(vid,o={})=>{D.show('learn');ytStart(vid,o.title||'',false,o.tx||null)};
/* «كتاب يوتيوب» home (from «أتعلّم»): a link, the app's ready videos, her videos */
function ytHome(){
  view='yt';const a=area();const inp=h('input',{type:'url',dir:'ltr',placeholder:'https://www.youtube.com/watch?v=…','aria-label':'رابط فيديو يوتيوب'});
  const go=()=>{const m=inp.value.trim().match(YT);if(!m){toast('الصقي رابط فيديو من يوتيوب');inp.focus();return}ytStart(m[5],'',true)};
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')go()});
  const mine=reads().filter(r=>r.yt).reverse(),lib=h('div',{});
  a.replaceChildren(h('div',{class:'task-card'},h('h3',{text:'كتاب يوتيوب'}),
      h('p',{class:'why',style:'margin:0 0 6px',text:'شاهدي فيديو ألمانياً ونصّه تحته: الجملة التي تُقال تُميَّز وتتبعها الصفحة، واضغطي على أي كلمة لترين معناها. بلا مفتاح Gemini.'}),
      inp,h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'افتحي الفيديو',onclick:go}))),
    lib,
    mine.length?h('div',{},h('h2',{class:'h2',text:'فيديوهاتي'}),h('div',{class:'weak reads'},mine.map(r=>h('div',{class:'wk'},de('b',r.title),
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'شاهدي',onclick:()=>{r.ytHome=true;renderReader(r,'')}}),h('button',{class:'mini',type:'button',text:'حذف',onclick:()=>{saveReads(reads().filter(x=>x.id!==r.id));idb.del('read_'+r.id);ytHome()}})))))):null);
  fetch('yt/index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).catch(()=>[]).then(list=>{if(!list.length||view!=='yt')return;
    const lv=lvFor('youtube');list=list.slice().sort((x,y)=>(x.level===lv?0:1)-(y.level===lv?0:1));
    lib.replaceChildren(h('h2',{class:'h2',text:'فيديوهات جاهزة'}),h('div',{class:'weak reads'},list.map(v=>h('div',{class:'wk'},de('b',v.title),
      h('p',{class:'why',style:'margin:4px 0',text:[v.level,v.min?v.min+' د':'' ,v.about_ar||''].filter(Boolean).join(' · ')}),
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'شاهدي',onclick:()=>ytStart(v.id,v.title,true)}))))));D.applyGender&&D.applyGender()});
  a.scrollIntoView({block:'start'});
}
D.ytHome=()=>{D.show('learn');ytHome()};
/* «تعلّمي مع أغنية» (Ammar, 2026-12-22): a song's name → YouTube's search in a new tab, its link → the video with the
   words following the singing (lyrics.js); below, the songs she opened before */
let songQ='';
const songSearch=q=>window.open('https://www.youtube.com/results?search_query='+encodeURIComponent(q),'_blank','noopener');
function songHome(again){
  view='song';const a=area();
  const inp=h('input',{type:'text',dir:'auto',placeholder:'اسم الأغنية أو رابطها','aria-label':'اسم الأغنية أو رابطها من يوتيوب',oninput:()=>label(),onkeydown:e=>{if(e.key==='Enter')go()}});
  const tip=h('p',{class:'why',role:'status',hidden:!again,text:again?'جرّبي نسخة فيها كلمة «Lyrics» أو من قناة أخرى، فكثير منها مسموح هنا. ثم انسخي رابطها والصقيه.':'اختاري الأغنية في يوتيوب، ثم انسخي رابطها («مشاركة» ← «نسخ الرابط») والصقيه هنا.'});
  const btn=h('button',{class:'btn',type:'button',text:'ابحثي في يوتيوب',onclick:()=>go()});
  const label=()=>{btn.textContent=YT.test(inp.value)?'افتحي الأغنية':'ابحثي في يوتيوب';D.applyGender&&D.applyGender()};
  const go=()=>{const v=inp.value.trim();if(!v){inp.focus();return}const m=v.match(YT);if(m){ytStart(m[5],'','song');return}
    songQ=v;songSearch(v);tip.hidden=false;inp.value=''};
  const mine=reads().filter(r=>r.yt&&r.song).reverse(),lib=h('div',{});
  a.replaceChildren(h('div',{class:'task-card'},h('h3',{text:'تعلّمي مع أغنية'}),
      h('p',{class:'why',style:'margin:0 0 6px',text:'اختاري أغنية من يوتيوب: كلماتها تظهر تحتها وتتبع الغناء سطراً سطراً، واضغطي على أي كلمة لترين معناها.'}),
      h('div',{class:'ytb-lyr'},inp),h('div',{class:'acts'},btn),tip),
    lib,
    mine.length?h('div',{},h('h2',{class:'h2',text:'أغانيّ'}),h('div',{class:'weak reads'},mine.map(r=>h('div',{class:'wk'},de('b',r.title),
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'استمعي',onclick:()=>{r.ytHome='song';renderReader(r,'')}}),h('button',{class:'mini',type:'button',text:'حذف',onclick:()=>{saveReads(reads().filter(x=>x.id!==r.id));idb.del('read_'+r.id);songHome()}})))))):null);
  /* songs the owner shared (ytbook.js, libForm): with their times, without the words */
  fetch('yt/songs.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).catch(()=>[]).then(list=>{list=list.filter(v=>v&&v.id&&v.lrc);if(!list.length||view!=='song')return;
    const lv=lvFor('song');list.sort((x,y)=>(x.level===lv?0:1)-(y.level===lv?0:1));
    lib.replaceChildren(h('h2',{class:'h2',text:'أغانٍ مختارة'}),h('div',{class:'weak reads'},list.map(v=>h('div',{class:'wk'},de('b',v.title),
      h('p',{class:'why',style:'margin:4px 0',text:[v.level,v.min?v.min+' د':'',v.about_ar||''].filter(Boolean).join(' · ')}),
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'استمعي',onclick:()=>ytStart(v.id,v.title,'song',{S:[],lrc:v.lrc})}))))));D.applyGender&&D.applyGender()});
  D.applyGender&&D.applyGender();a.scrollIntoView({block:'start'});
}
D.songHome=()=>{songQ='';D.show('learn');songHome()};
async function readerSave(r){
  const id='r'+Date.now().toString(36);const meta={id,title:r.title,url:r.url||'',more:!!r.more,words:r.text.split(/\s+/).length,created:Date.now()};
  await idb.put('read_'+id,{text:r.text});const old=reads();for(const x of old.slice(0,Math.max(0,old.length+1-30)))idb.del('read_'+x.id);
  saveReads([...old,meta]);D.act('read');renderReader(meta,r.text);
}
async function readerMore(meta,text){
  if(!S.key){D.needKey();return}busy('أقرأ الجزء التالي…');
  try{const x=await fromUrl(meta.url,LANG.P.readerMore({text}));if(left())return;if(!x||!x.text)throw{code:'empty'};
    const t2=text+'\n\n'+x.text;const m2={...meta,more:!!x.more,words:t2.split(/\s+/).length};
    await idb.put('read_'+meta.id,{text:t2});saveReads(reads().map(r=>r.id===meta.id?m2:r));renderReader(m2,t2)}catch(e){fail(e)}
}
/* «اليوم ← تابِعي»: the last video she watched and the last text she read (Ammar, 2026-12-21) */
const RESUME='dt_resume_v1';
const markResume=meta=>{const r=store.get(RESUME,{});r[meta.yt?'video':'read']={id:meta.id,t:Date.now()};store.set(RESUME,r)};
/* the lesson made from a text she was reading (Ammar 2026-12-24: after «حوّليه إلى درس» the app kept offering the reader and
   «حوّليه إلى درس» again). Older lessons carry no fromRead: then the same title and source tell */
const lessonOfRead=m=>lessons().slice().reverse().find(l=>l.fromRead===m.id||!l.fromRead&&l.title&&l.title===m.title&&(m.url?l.url===m.url:!l.url&&l.type==='text'))||null;
D.resumeItems=()=>{const r=store.get(RESUME,{}),all=reads(),pos=store.get('dt_ytpos_v1',{}),out={};
  for(const k of['video','read']){const m=r[k]&&all.find(x=>x.id===r[k].id);if(m&&k==='read'&&lessonOfRead(m))continue; // its lesson goes on instead
    if(m)out[k]={title:m.title||'',t:r[k].t,at:k==='video'?+(pos[m.yt]||0):0,go:()=>D.readerOpen(m.id)}}
  return out};
function renderReader(meta,text){
  markResume(meta);
  if(meta.yt&&D.ytBook){view='reader';curRead=meta;curText='';const a=area();
    D.ytBook(a,meta,{back:meta.ytHome==='song'?songHome:meta.ytHome?ytHome:home,song:meta.ytHome==='song',songName:songQ,other:q=>{if(q)songSearch(q+' lyrics');songHome(true)},loadTx:()=>idb.get('read_'+meta.id).then(x=>x&&x.yt||null),
      /* list: the sentences when tx itself has none (a song's words are not kept, only counted) */
      saveTx:(tx,list=tx.S)=>{idb.put('read_'+meta.id,{text:'',yt:tx});if(list)saveReads(reads().map(r=>r.id===meta.id?{...r,song:!!tx.lrc,words:list.reduce((a,x)=>a+x.de.split(/\s+/).length,0)}:r))},setTitle:t=>saveReads(reads().map(r=>r.id===meta.id?{...r,title:t}:r)),
      toLesson:tx=>{if(!S.key){D.needKey();return}fromText({type:'youtube',title:meta.title,text:tx,url:meta.url})}});
    D.activityStart&&D.activityStart('learn','فيديو: '+meta.title,()=>{if(view!=='reader'||curRead!==meta)renderReader(meta,'')});a.scrollIntoView({block:'start'});return}
  view='reader';curRead=meta;curText=text;const a=area();const tEl=de('div',text,'text');D.paraTr.text(tEl,{key:'read_'+meta.id,src:/^https?:/.test(meta.url||'')?meta.url:''});
  a.replaceChildren(h('div',{class:'reader'},h('h3',{class:'de',lang:'de',dir:'auto',style:'margin:10px 0 2px',text:meta.title}),
      meta.url?h('a',{href:meta.url,target:'_blank',rel:'noopener',class:'why',style:'color:inherit;font-size:13px',text:'المصدر ↗'}):null,
      h('div',{class:'acts'},(lr=>lr?h('button',{class:'btn ghost',type:'button',text:'افتحي درسه',onclick:()=>{cur=lr;renderLesson(lr)}})
        :h('button',{class:'btn ghost',type:'button',text:'حوّليه إلى درس',onclick:()=>{if(!S.key){D.needKey();return}fromText({type:meta.url?'web':'text',title:meta.title,text,url:meta.url,readId:meta.id})}}))(lessonOfRead(meta)),D.paraTr.allBtn('read_'+meta.id)),
      h('p',{class:'hint',text:'اضغطي على أي كلمة لترين معناها، وتُحفظ جملتها لبطاقاتكِ.'}),
      D.readAloud?D.readAloud(tEl,{key:'read_'+meta.id}):null,tEl,
      meta.more?h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'الجزء التالي',onclick:()=>readerMore(meta,text)})):null));
  D.activityStart&&D.activityStart('learn','قراءة: '+meta.title,()=>{if(view!=='reader'||curRead!==meta)renderReader(meta,text)});
  a.scrollIntoView({block:'start'});
}
D.readerOpen=async id=>{const meta=reads().find(x=>x.id===id);const r=meta&&await idb.get('read_'+id);
  if(!meta||!r){toast('هذا النص لم يعد محفوظاً');return}curRead=meta;curText=r.text;view='reader';D.show('learn')};
/* shared to the installed app (Android share sheet): ?title=&text=&url= */
{const q=new URLSearchParams(location.search);const t=q.get('text')||'',u=q.get('url')||'',ti=q.get('title')||'';
  if(t||u){try{history.replaceState(history.state,'',location.pathname+'#learn')}catch{}setTimeout(()=>{D.show('learn');readerStart(u||t,ti)},60)}}

/* ---------------- community library ---------------- */
const LK=()=>D.lang&&D.lang()!=='ar'?'@'+D.lang():'';
const isPublic=src=>!!src.url&&(src.type==='youtube'||src.type==='web'||src.type==='pdf')&&/^https?:\/\//.test(src.url);
/* the fingerprint of a text: the same text (spaces aside) gives the same key in «مكتبة المجتمع» */
async function textKey(text,part){const t=String(text||'').replace(/\s+/g,' ').trim();const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));
  return 'txt:'+[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')+'|'+part+LK()}
/* a lesson from a pasted text or a file is private; it is shared only after an explicit tap and a warning.
   The lesson is shared as it is (no Gemini request); the learner's name is removed first. */
const reEsc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function scrubNames(v,names){
  if(typeof v==='string'){let s=v;for(const n of names){const w=reEsc(n),B='(?<![\\p{L}\\p{M}])',E='(?![\\p{L}\\p{M}])';
      s=s.replace(new RegExp(`يا\\s+${w}${E}\\s*[,،!]?\\s*`,'gu'),'')
        .replace(new RegExp(`\\s*[,،]\\s*${B}${w}${E}(?=\\s*[!?.,:;؟،؛]|\\s*$)`,'gu'),'')
        .replace(new RegExp(`${B}${w}${E}\\s*[,،]\\s*`,'gu'),'')
        .replace(new RegExp(`${B}${w}(s?)${E}`,'gu'),(m,g)=>(/[\u0600-\u06FF]/.test(n)?'سامي':'Kim')+g)}
    return s.replace(/ {2,}/g,' ').replace(/ ([.!?؟،,])/g,'$1')}
  return JSON.parse(JSON.stringify(v),(k,x)=>typeof x==='string'?scrubNames(x,names):x)}
/* her name taken out of anything she shares (js/share.js uses it too) */
D.scrubMine=v=>{const p=D.P(),names=[...new Set([D.nameAr(),D.nameLat(),p.name].map(x=>String(x||'').trim()).filter(x=>x.length>=2))].sort((a,b)=>b.length-a.length);return names.length?scrubNames(v,names):v};
function shareBox(l){
  if(l.url||l.shared||l.fromLink||!(D.shared&&D.shared.enabled()))return null;
  const box=h('div',{class:'sharebox'});
  const done=()=>box.replaceChildren(h('p',{class:'hint',style:'margin:0',text:'✓ شاركتِ هذا الدرس مع الجميع في مكتبة المجتمع.'}));
  if(l.sharedOwn){done();return box}
  const start=()=>box.replaceChildren(h('button',{class:'btn ghost',type:'button',text:'شاركي هذا الدرس مع الجميع',onclick:ask}));
  function ask(){box.replaceChildren(h('div',{class:'sharewarn'},
    h('b',{text:'قبل المشاركة'}),
    h('ul',{},h('li',{text:'شاركي فقط إذا كان النص لا يحتوي معلومات شخصية، مثل رسالة من Jobcenter أو بريد عمل أو تقرير طبي.'}),
      h('li',{text:'ولا تشاركي نصاً من كتاب محمي بحقوق النشر.'}),
      h('li',{text:'سيُنشر درسكِ كما هو بعد حذف اسمكِ منه. راجعي أمثلته وتمارينه: إن ذكرت عملكِ أو حياتكِ فلا تشاركيه.'}),
      h('li',{text:'يراه كل المستخدمين، ولا يمكن حذفه من التطبيق.'})),
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'نعم، شاركيه',onclick:go}),h('button',{class:'btn ghost',type:'button',text:'إلغاء',onclick:start}))))}
  async function go(){
    box.replaceChildren(h('div',{class:'typing',text:'أشارك الدرس…'}));
    try{const src=l.srcKey?await idb.get(l.srcKey):null;const text=(src&&src.parts?src.parts[l.part]:l.excerpt)||l.lesson.adapted_text_de||'';
      if(!l.lesson||!l.lesson.adapted_text_de)throw{code:'src',message:'الدرس غير مكتمل'};
      const p=D.P(),names=[...new Set([D.nameAr(),D.nameLat(),p.name].map(x=>String(x||'').trim()).filter(x=>x.length>=2))].sort((a,b)=>b.length-a.length);
      const lesson=scrubNames(l.lesson,names);const fp=await textKey(text,l.part);
      const id=await D.shared.put('learn',fp,l.level,{type:l.type,title:lesson.title_de||lesson.title_ar||'',url:'',seg:'',part:l.part,partCount:l.partCount,lang:l.lang,lesson,fp,g:p.gender==='f'?'f':'m'},{title:lesson.title_ar||lesson.title_de||''});
      if(!id)throw{code:'src',message:'الدرس أكبر من حدّ مكتبة المجتمع'};
      const ls=lessons();const x=ls.find(y=>y.id===l.id);if(x){x.sharedOwn=id;x.fp=fp;saveLessons(ls)}l.sharedOwn=id;l.fp=fp;done();D.paraTr.shared('lesson_'+l.id);toast('أُضيف الدرس إلى مكتبة المجتمع');
    }catch(e){box.replaceChildren(h('p',{class:'why',text:'تعذّرت المشاركة: '+D.failMsg(e)}),h('div',{class:'acts'},h('button',{class:'btn ghost',type:'button',text:'حاولي مرة أخرى',onclick:go})))}
  }
  start();return box;
}
function shareLesson(l){D.shared&&D.shared.enabled()&&D.shared.put('learn',`${l.url}|${l.seg||''}|${l.part}${LK()}`,l.level,{type:l.type,title:l.title,url:l.url,seg:l.seg||'',part:l.part,partCount:l.partCount,lang:l.lang,lesson:l.lesson},{title:l.lesson.title_ar||l.title,src:l.url}).catch(e=>console.warn(e))}
function openShared(x,extra={}){const d=x.data;const ex=lessons().find(y=>d.fp?y.fp===d.fp:(y.url===d.url&&y.part===d.part&&(y.seg||'')===(d.seg||'')));if(ex){cur=ex;renderLesson(ex);return}
  const l={id:'l'+Date.now().toString(36),srcKey:'',type:d.type,title:d.title,url:d.url||'',seg:d.seg||'',level:x.level,part:d.part||0,partCount:d.partCount||1,excerpt:'',lang:d.lang||'de',lesson:d.lesson,done:{},created:Date.now(),shared:x.id||null,fp:d.fp||'',...extra};
  saveLessons([...lessons(),l]);cur=l;D.act('read');renderLesson(l);toast(extra.fromLink?'الدرس الذي وصلكِ جاهز':'من مكتبة المجتمع: جاهز فوراً')}
function community(){view='community';const a=area();const box=h('div');a.replaceChildren(box);
  D.communityView(box,{onOpen:x=>openDoc(x)})}
/* a community library document; fromLink: it came with a shared link (js/share.js) */
function openDoc(x,fromLink){if(fromLink&&x.kind!=='video'&&!['read','listen','diktat'].includes(x.kind))D.show('learn');const a=area();
  if(x.kind==='video'){ytStart(String(x.key||'').split('|')[0]);return}if(['read','listen','diktat'].includes(x.kind)&&D.skillsOpenShared){D.skillsOpenShared(x);return}if(x.kind==='learn')openShared(x);else if(x.kind==='lesson'){view='doc';docUp=fromLink?home:community;a.replaceChildren(h('div',{id:'ln-lesson'}));const [g,t]=String(x.key).split('#')[0].split('|');D.lessonView($('#ln-lesson'),{grammar:g,level:x.level,topic:t||'',title:fromLink?'درس وصلكِ':'من مكتبة المجتمع',preset:x.data})}
    else if(x.kind==='bridge'&&D.bridgeShowShared)D.bridgeShowShared(x);else if(x.kind==='graph'&&D.graphOpen)D.graphOpen(x.data.lemma||x.key)}
D.openCommunityDoc=x=>openDoc(x,true);
D.learnOpenLink=x=>{D.show('learn');openShared({id:null,level:x.level,data:x.data},{fromLink:true})};
/* ✎ beside a translation the AI wrote for her lesson (title, summary, meanings): she corrects it and it is kept on her device
   (report my0tj3xr: «كيف يمكن تصحيح هذا الخطأ من قبل المستخدم») */
function arFix(l,o,k,tag,attrs={},pre=''){
  const show=()=>h(tag,{...attrs,class:((attrs.class||'')+' arfx').trim()},h('span',{text:pre+(o[k]||'')}),
    h('button',{class:'arfix',type:'button',text:'✎','aria-label':'صحّحي الترجمة',title:'صحّحي الترجمة',onclick:e=>{const w=e.currentTarget.parentNode;w.replaceWith(editor(w))}}));
  const editor=old=>{const inp=h('input',{type:'text',dir:'rtl',value:o[k]||'','aria-label':'الترجمة الصحيحة'});
    const done=save=>{if(save){const v=inp.value.trim();if(v&&v!==o[k]){o[k]=v;const ls=lessons(),x=ls.find(y=>y.id===l.id);if(x){x.lesson=l.lesson;saveLessons(ls)}toast('حُفظ التصحيح ✓')}}box.replaceWith(show())};
    inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();done(true)}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();done(false)}});
    const box=h('div',{class:'arfx-ed'},inp,h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'احفظي',onclick:()=>done(true)}),h('button',{class:'btn ghost',type:'button',text:'إلغاء',onclick:()=>done(false)})));
    setTimeout(()=>{inp.focus();inp.select()},0);return box};
  return show();
}
/* «+» beside one word or expression: only this one into «كلماتي» (report my1apj4d); «أضيفي الكل» stays */
function addOne(x,kind){const b=h('button',{class:'mini addone',type:'button',text:'+','aria-label':'أضيفي إلى كلماتي',title:'أضيفي إلى كلماتي',onclick:()=>{
  const ok=kind?D.addWord(x,kind):D.addWord(x);b.disabled=true;b.textContent='✓';b.setAttribute('aria-label',ok?'أُضيفت إلى كلماتي':'موجودة في كلماتي');toast(ok?'أُضيفت إلى كلماتي ✓':'موجودة في كلماتي')}});return b}
function mark(l,k,score){const ls=lessons();const x=ls.find(y=>y.id===l.id);if(!x)return;x.done={...x.done,[k]:score??true};saveLessons(ls);l.done=x.done}

/* ---------------- lesson view ---------------- */
/* after a check: update badges in place, so the results and explanations stay on screen */
function refresh(l){
  const a=area(),L=l.lesson;
  for(const d of a.querySelectorAll('details.lsec')){const k=d.dataset.k,sm=d.querySelector('summary');let b=sm&&sm.querySelector('.badge.m');if(!sm)continue;
    if(l.done[k]==null){b&&b.remove();continue}
    if(!b)sm.append(b=h('span',{class:'badge m'}));b.textContent=typeof l.done[k]==='number'?l.done[k]+'%':'✓'}
  const rb=l.done.text!=null&&a.querySelector('details.lsec[data-k=text] [data-read]');if(rb)rb.replaceWith(h('span',{class:'badge m',text:'قرأتِه وتحقّقتِ من فهمه ✓'}));
  const need=['text','questions','exercises'].filter(k=>k!=='questions'||(L.questions||[]).length).filter(k=>k!=='exercises'||(L.exercises||[]).length);
  if(need.every(k=>l.done[k]!=null))D.activityDone&&D.activityDone('learn');
}
function renderLesson(l,keep){
  const y=window.scrollY,opened=new Set([...area().querySelectorAll('details.lsec[open]')].map(d=>d.dataset.k));
  view='lesson';cur=l;const L=l.lesson,a=area();a.replaceChildren();
  const need=['text','questions','exercises'].filter(k=>k!=='questions'||(L.questions||[]).length).filter(k=>k!=='exercises'||(L.exercises||[]).length);
  if(need.every(k=>l.done[k]!=null))D.activityDone&&D.activityDone('learn');else D.activityStart&&D.activityStart('learn','درس: '+(L.title_ar||l.title),()=>{if(view!=='lesson'||cur!==l)renderLesson(l)});
  D.rest.at({k:'content:'+l.id,kind:'content',title:L.title_ar||l.title,d:{id:l.id}});
  let secN=0;const num=n=>(D.lang&&D.lang()!=='ar'?String(n):String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]))+'. ';
  const sec=(k,title,body)=>h('details',{class:'lsec','data-k':k,open:keep?(opened.has(k)?'':null):(k==='text'?'':null)},h('summary',{},h('span',{},h('span',{text:num(++secN)}),h('span',{text:title})),l.done[k]!=null?h('span',{class:'badge m',text:typeof l.done[k]==='number'?l.done[k]+'%':'✓'}):null),body);
  const words=(L.vocab||[]).filter(v=>v&&v.de&&v.ar),exprs=(L.expressions||[]).filter(x=>x&&x.de);const lTxt=h('div',{class:'text de'},L.adapted_text_de||'');D.paraTr.text(lTxt,{key:'lesson_'+l.id,src:l.url||'',ok:()=>!!l.sharedOwn});
  const lSrc=l.excerpt?h('div',{class:'text de',style:'font-size:16px'},l.excerpt.slice(0,3000)+(l.excerpt.length>3000?' …':'')):null;if(lSrc)D.paraTr.text(lSrc,{key:'lesson_'+l.id,src:l.url||'',id:'lesson_'+l.id+'_src'});
  a.append(h('button',{class:'mini',type:'button',text:'← من محتواك',onclick:home}),l.shared&&D.sharedBadgeId?D.sharedBadgeId(l.shared):null,
    h('div',{class:'lvlhero'},h('div',{style:'flex:1;min-width:200px'},(L.title_ar?arFix(l,L,'title_ar','p',{style:'font-weight:700;font-size:20px'}):h('p',{style:'font-weight:700;font-size:20px',text:l.title})),de('p',L.title_de||'',''),(L.summary_ar?arFix(l,L,'summary_ar','p',{style:'opacity:.85;margin-top:6px'}):null)),
      h('div',{},h('span',{class:'badge',text:TYPE_AR[l.type]}),' ',h('span',{class:'badge',text:'درسكِ: '+l.level}),L.source_level?h('p',{style:'margin-top:6px;font-size:13px;opacity:.8',text:'مستوى المصدر الأصلي: '+L.source_level}):null,l.url?h('a',{href:l.url,target:'_blank',rel:'noopener',style:'color:inherit;font-size:13px',text:'المصدر ↗'}):null)),
    D.shareBtn?h('div',{class:'acts share-row'},D.shareBtn(()=>({kind:'learn',level:l.level,title:L.title_ar||l.title,sharedId:l.shared||l.sharedOwn||null,data:{type:l.type,title:l.title,url:l.url||'',seg:l.seg||'',part:l.part||0,partCount:l.partCount||1,lang:l.lang,lesson:l.lesson,fp:l.fp||(l.url?'':'lk'+l.id)}}))):null,
    shareBox(l),
    sec('text','النص بمستواكِ',h('div',{},D.readAloud?D.readAloud(lTxt,{key:'lesson_'+l.id}):null,h('div',{class:'acts'},D.paraTr.allBtn('lesson_'+l.id)),lTxt,h('div',{class:'acts'},l.done.text!=null?h('span',{class:'badge m',text:'قرأتِه وتحقّقتِ من فهمه ✓'}):h('button',{class:'mini',type:'button','data-read':'1',text:'قرأتُه: تحقّقي من فهمي',onclick:()=>{if(!(L.questions||[]).length){mark(l,'text');D.act('read');renderLesson(l,true);return}const q=area().querySelector('details.lsec[data-k=questions]');q.open=true;q.scrollIntoView({block:'start',behavior:'smooth'});toast('أجيبي عن أسئلة الفهم ليُحسب النص مقروءاً')}})),
      h('p',{class:'hint',text:'اضغطي على أي كلمة لترين معناها في معجمكِ.'}),
      l.excerpt?h('details',{},h('summary',{text:'النص الأصلي (مقتطف)'}),lSrc):null)),
    sec('vocab','المفردات',h('div',{},h('div',{class:'examples'},words.map(v=>h('div',{class:'exm'},h('div',{},de('b',v.de),arFix(l,v,'ar','span',{},' — '),v.example_de?de('div',v.example_de,'why'):null),h('div',{class:'acts',style:'margin:0'},D.sayBtn(v.de),addOne(v),h('button',{class:'mini',type:'button',text:'خريطة',onclick:()=>D.graphOpen&&D.graphOpen(v.de)}))))),
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'أضيفي كل المفردات إلى ذاكرتي',onclick:e=>{let n=0;for(const v of words)if(D.addWord(v))n++;e.currentTarget.disabled=true;e.currentTarget.textContent=`أُضيفت ${n} ✓`;mark(l,'vocab')}})))),
    exprs.length?sec('expr','التعابير',h('div',{},h('div',{class:'examples'},exprs.map(x=>h('div',{class:'exm'},h('div',{},de('b',x.de),x.ar?arFix(l,x,'ar','div',{class:'why',style:'margin:0'}):null,x.example_de?de('div',x.example_de,'why'):null),h('div',{class:'acts',style:'margin:0'},D.sayBtn(x.de),addOne(x,'p'))))),
      h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'أضيفي كل التعابير إلى ذاكرتي',onclick:e=>{let n=0;for(const x of exprs)if(D.addWord(x,'p'))n++;e.currentTarget.disabled=true;e.currentTarget.textContent=`أُضيفت ${n} ✓`;mark(l,'expr')}})))):h('span'),
    (L.grammar||[]).length?sec('grammar','القواعد في هذا المحتوى',h('div',{class:'examples'},L.grammar.map(g=>h('div',{class:'exm'},h('div',{},de('b',g.point_de),h('div',{class:'why',style:'margin:0',text:g.ar}),g.example_de?de('div',g.example_de):null),h('button',{class:'mini',type:'button',text:'درس',onclick:()=>{mark(l,'grammar');D.overLesson({grammar:g.point_de,level:l.level,topic:`${LANG.P.contentWord}: ${L.title_de}. ${L.adapted_text_de.slice(0,400)}`,title:'درس من: '+(L.title_ar||l.title),onDone:()=>{}})}}))))):h('span'),
    sec('questions','أسئلة الفهم',(L.questions||[]).length?D.questionsBlock(L.questions,(sc,ok,{prev}={})=>{const wasRead=l.done.text!=null;mark(l,'questions',sc);if(sc>=50){mark(l,'text');if(!(prev&&wasRead))D.act('read')}else if(!prev)toast('راجعي النص ثم أعيدي الأسئلة ليُحسب مقروءاً');if(prev)D.reviseScore('read',prev.sc,sc);else D.addScore('read',sc,{lesson:l.id});refresh(l)},{text:L.adapted_text_de,level:l.level,sharedId:l.shared}):h('p',{text:'—'})),
    sec('exercises','تمارين المفردات',(L.exercises||[]).length?D.exercisesBlock(L.exercises,(sc,ok,n,rev)=>{mark(l,'exercises',sc);if(rev)D.reviseScore('vocab',rev.prev.sc,sc);else D.addScore('vocab',sc,{lesson:l.id});refresh(l)},
      {level:l.level,sharedId:l.shared,onChecked:its=>{L.exercises=its;const ls=lessons();const x=ls.find(y=>y.id===l.id);if(x){x.lesson={...x.lesson,exercises:its};saveLessons(ls)}}}):h('p',{text:'—'})),
    sec('talk','تحدّثي عن المحتوى',h('div',{},h('ol',{},(L.discussion_de||[]).map(q=>de('li',q))),talkBox(l),
      h('p',{class:'hint',text:'المدرّب سيناقشكِ في المحتوى، ويطرح أسئلة تحتاجين فيها مفردات هذا الدرس.'}))),
    L.writing&&L.writing.situation_de?sec('write','مهمة كتابة',h('div',{},h('p',{text:L.writing.situation_ar||''}),de('p',L.writing.situation_de,'why'),(L.writing.points_de||[]).length?h('ul',{},L.writing.points_de.map(p=>de('li',p))):null,D.writeBlock({...L.writing,kind:'lesson'},l.level,()=>{mark(l,'write');refresh(l)}))):h('span'),
    l.partCount>1&&l.part+1<l.partCount?h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:`الجزء التالي (${l.part+2} من ${l.partCount})`,onclick:()=>nextPart(l)})):null);
  if(keep)window.scrollTo({top:y});else a.scrollIntoView({block:'start'});
}
function talkBox(l){
  const L=l.lesson;
  return D.talkBox({id:'lesson_'+l.id,labels:{chat:'محادثة مكتوبة عنه',live:'مكالمة صوتية عنه'},topic:()=>[('درس: '+(L.title_ar||l.title)).slice(0,60),LANG.P.contentTalk({L})],
    prep:()=>{const words=(L.vocab||[]).filter(v=>v.de).map(v=>v.de);for(const v of L.vocab||[])D.addWord(v);
      D.memSetTargets&&D.memSetTargets(D.shuffle(words).slice(0,4));mark(l,'talk')}});
}
})();
