/* native.js — only in the Android app (branch `mobile`): tools/build-web.mjs loads it before every other script.
   A web page inside an app lacks some things a browser has. They are added here under their browser names, on top of Capacitor
   plugins, so js/ stays the same as on the website and `main` can be merged at any time. */
(()=>{
'use strict';
const C=window.Capacitor;if(!C||!C.isNativePlatform||!C.isNativePlatform())return;
const P=n=>C.Plugins&&C.Plugins[n]||null;
const say=(ar,de,en)=>{const l=document.documentElement.lang;return l==='de'?de:l==='en'?en:ar};
const toast=t=>window.DT&&window.DT.toast&&window.DT.toast(t);

/* the files are inside the app already: no service worker, and nothing to download for use without internet */
if(window.ServiceWorkerContainer)ServiceWorkerContainer.prototype.register=()=>Promise.reject(new Error('app'));
document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#offCard{display:none!important}';document.head.append(s)});

/* ---------- the phone's back button: js/back.js follows the browser's history; at the very start the app goes to the background ---------- */
const App=P('App');
if(App)App.addListener('backButton',e=>{if(e&&e.canGoBack)history.back();else App.minimizeApp()});

/* the phone's own signs: the page reaches under the status bar (newer WebView): the gold header is there, so they are dark.
   In an older WebView a strip in the colour of the theme is there instead. The buttons at the bottom follow the theme */
const Bars=P('SystemBars'),dark=window.matchMedia('(prefers-color-scheme: dark)');
if(Bars){
  const f=()=>{const p=document.createElement('i');p.style.cssText='position:fixed;visibility:hidden;height:env(safe-area-inset-top)';document.body.append(p);const under=p.offsetHeight>0;p.remove();
    const th=dark.matches?'DARK':'LIGHT';
    for(const[bar,style]of[['StatusBar',under?'LIGHT':th],['NavigationBar',th]])Bars.setStyle({bar,style}).catch(()=>{})};
  dark.addEventListener('change',f);addEventListener('load',()=>{f();setTimeout(f,1500)});
}

/* ---------- speech out: speechSynthesis ---------- */
const T=P('TextToSpeech');
if(T){
  let voices=[],cur=null;
  const synth=new EventTarget();
  const fire=(u,type,x)=>{const f=u['on'+type];if(f)try{f.call(u,{type,utterance:u,...x})}catch(e){console.error(e)}};
  const end=(u,type,x)=>{if(cur!==u)return;cur=null;fire(u,type,x)};
  T.addListener('onRangeStart',d=>{if(cur&&d&&d.start>=0)fire(cur,'boundary',{name:'word',charIndex:d.start,charLength:Math.max(0,(d.end||d.start)-d.start)})});
  Object.assign(synth,{pause(){},resume(){},getVoices:()=>voices,
    cancel(){const u=cur;if(!u)return;T.stop().catch(()=>{});end(u,'error',{error:'canceled'})},
    speak(u){synth.cancel();cur=u;
      const i=u.voice?voices.indexOf(u.voice):-1;
      T.speak({text:u.text,lang:u.lang||'de-DE',rate:u.rate||1,pitch:u.pitch||1,volume:u.volume==null?1:u.volume,...(i<0?{}:{voice:i})})
        .then(()=>end(u,'end'),()=>end(u,'error',{error:'synthesis-failed'}));
      setTimeout(()=>{if(cur===u)fire(u,'start')},0)}});
  Object.defineProperties(synth,{speaking:{get:()=>!!cur},pending:{get:()=>false},paused:{get:()=>false}});
  Object.defineProperty(window,'speechSynthesis',{value:synth,configurable:true});
  window.SpeechSynthesisUtterance=function(text=''){Object.assign(this,{text,lang:'',rate:1,pitch:1,volume:1,voice:null})};
  /* the engine of the phone needs a moment to start. The place in this list is the number the plugin wants, so the order stays;
     the plugin calls every voice «German Germany», its address tells them apart */
  let n=0;const load=()=>T.getSupportedVoices().catch(()=>null).then(r=>{const v=r&&r.voices||[];
    if(v.length){voices=v.map(x=>({name:x.voiceURI||x.name,voiceURI:x.voiceURI,lang:x.lang,localService:x.localService!==false,default:false}));synth.dispatchEvent(new Event('voiceschanged'))}
    else if(++n<20)setTimeout(load,500)});
  load();
}

/* ---------- speech in: SpeechRecognition ---------- */
const S=P('SpeechRecognition');
if(S){
  let now=null; // one at a time, as in the browser
  S.addListener('partialResults',d=>now&&now._text((d&&d.matches&&d.matches[0]||'').trim()));
  window.webkitSpeechRecognition=class{
    constructor(){this.lang='de-DE'}
    _emit(t,x){const f=this['on'+t];if(f)try{f.call(this,{type:t,...x})}catch(e){console.error(e)}}
    _give(final){const r=[{transcript:this._t,confidence:1}];r.isFinal=final;this._emit('result',{resultIndex:0,results:[r]})}
    _text(t){if(!t)return;this._t=t;this._new=true;if(!this._over)this._give(false)}
    start(){this._t='';this._over=false;const old=now;now=this;if(old)old._end();
      (async()=>{
        const p=await S.requestPermissions().catch(()=>null);
        if(p&&p.speechRecognition!=='granted'){this._emit('error',{error:'not-allowed'});return this._end()}
        if(this._over)return;
        try{await S.start({language:this.lang||'de-DE',partialResults:true,popup:false,maxResults:1})}
        catch{this._emit('error',{error:'service-not-allowed'});return this._end()}
        if(this._over)return;
        this._emit('start');this._watch();
      })()}
    /* the plugin says nothing when it ends without words, so it is asked. The last words may come a little after the end */
    async _watch(){
      while(!this._over){
        await new Promise(r=>setTimeout(r,300));if(this._over)return;
        const l=await S.isListening().catch(()=>({listening:false}));if(l.listening)continue;
        this._new=false;for(let k=0;k<12&&!this._new&&!this._over;k++)await new Promise(r=>setTimeout(r,100));
        return this._end();
      }}
    stop(){if(!this._over)S.stop().catch(()=>{})}
    abort(){this._t='';this.stop();this._end()}
    _end(){if(this._over)return;this._over=true;if(now===this)now=null;if(this._t)this._give(true);this._emit('end')}
  };
}

/* ---------- sharing and saving files ---------- */
const F=P('Filesystem'),Sh=P('Share');
const b64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=no;r.readAsDataURL(b)});
const clean=n=>String(n||'file').replace(/[^\p{L}\p{N}._-]+/gu,'-');
const put=async(b,name,directory)=>(await F.writeFile({path:clean(name),data:await b64(b),directory,recursive:true})).uri;
if(Sh){
  navigator.canShare=d=>!(d&&d.files&&d.files.length)||!!F;
  navigator.share=async(d={})=>{
    const files=[];for(const f of d.files||[])files.push(await put(f,f.name,'CACHE'));
    try{await Sh.share({...(d.title?{title:d.title}:{}),...(d.text?{text:d.text}:{}),...(d.url?{url:d.url}:{}),...(files.length?{files}:{})})}
    catch(e){if(/cancel/i.test(e&&e.message||''))throw new DOMException('canceled','AbortError');throw e}};
}
/* a link with `download` does nothing in an app. The file goes to the phone's folder «Documents»; where that is not allowed, the share sheet opens */
if(F){
  const save=async a=>{
    const name=a.download||'file';
    const b=await fetch(a.href).then(r=>r.blob());
    try{await put(b,name,'DOCUMENTS');toast(say('حُفظ الملف في مجلد Documents على هاتفك: ','Gespeichert im Ordner Documents: ','Saved in the folder Documents: ')+clean(name))}
    catch{try{await navigator.share({files:[new File([b],name,{type:b.type})]})}catch(e){if(e.name!=='AbortError')toast(say('تعذّر حفظ الملف.','Die Datei konnte nicht gespeichert werden.','The file could not be saved.'))}}};
  document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[download]');if(!a||!/^(blob|data):/.test(a.href))return;e.preventDefault();save(a)},true);
}
})();
