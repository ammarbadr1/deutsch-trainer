/* i18n.js — English and German interface. The app's source text stays Arabic; for lang=en/de every
   visible Arabic UI string (text nodes, placeholders, labels, titles, dialogs) is replaced at runtime from
   js/i18n-data.js (exact strings + templates with {0} placeholders, translated recursively).
   German learning content (.de / lang=de) is never touched. Changing the language reloads the page. */
(()=>{
'use strict';
const D=window.DT;
const LANGS=Object.fromEntries(Object.entries({ar:'العربية',en:'English',de:'Deutsch'}).filter(([k])=>LANG.uiLangs.includes(k)));
const lang=(()=>{try{const p=JSON.parse(localStorage.getItem(D.SK('dt_prefs_v1'))||'{}');return LANGS[p.lang]?p.lang:LANG.uiLangs[0]}catch{return LANG.uiLangs[0]}})();
D.lang=()=>lang;
D.LANGS=LANGS;
D.locale=()=>({ar:'ar',en:'en-GB',de:'de-DE'})[lang];
const NATIVE_DE=LANG.nativeNames;
D.native=()=>{const p=(D.S&&D.S.profile)||{};return p.native||(LANGS.ar&&!LANG.two?'ar':lang)};
/* repair: trying the English interface used to set the learner's own language to English silently.
   With the Arabic interface and no explicit choice in the settings, the learner's language is Arabic. */
{const p=D.S&&D.S.profile;if(p&&lang==='ar'&&p.native==='en'&&!p.nativeSet&&D.saveProfile)D.saveProfile({...p,native:'ar'})}
D.nativeName=()=>{const p=(D.S&&D.S.profile)||{};const n=D.native();return n==='other'?(p.nativeOther||NATIVE_DE.other):NATIVE_DE[n]||NATIVE_DE[LANGS.ar&&!LANG.two?'ar':lang]};
/* a pack in several languages: the built page has only the first one */
const setTitle=()=>{if(!LANG.two)return;const t=document.querySelector('.band h1');if(t)t.textContent=document.title=LANG.app.title};
if(lang==='ar'){D.t=s=>LANG.uiText?LANG.uiText(s,'ar'):s;if(document.body)setTitle();else document.addEventListener('DOMContentLoaded',setTitle);return}

/* number words */
const NW={en:{jumla:['sentence','sentences'],yawm:['day','days'],tamrin:['exercise','exercises'],kalima:['word','words'],khata:['mistake','mistakes'],daqiqa:['minute','minutes'],bitaqa:['card','cards'],marra:['time','times'],wahda:['unit','units'],nuqta:['point','points'],saa:['hour','hours'],shahr:['month','months']},
  de:{jumla:['Satz','Sätze'],yawm:['Tag','Tage'],tamrin:['Übung','Übungen'],kalima:['Wort','Wörter'],khata:['Fehler','Fehler'],daqiqa:['Minute','Minuten'],bitaqa:['Karte','Karten'],marra:['Mal','Mal'],wahda:['Einheit','Einheiten'],nuqta:['Punkt','Punkte'],saa:['Stunde','Stunden'],shahr:['Monat','Monate']}}[lang];
D.n=(x,k)=>{x=Math.round(x);const f=NW[k];if(!f)return String(x);return x+' '+(x===1?f[0]:f[1])};

/* html direction before anything is painted */
document.documentElement.lang=lang;document.documentElement.dir='ltr';
document.documentElement.classList.add('i18n-pending');
const reveal=()=>document.documentElement.classList.remove('i18n-pending');
setTimeout(reveal,4000);

const AR=/[؀-ۿ]/;const I=lang==='en'?0:1;
let own=null,EX=new Map(),TPL=[],PFX=[];const cache=new Map();
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function load(data){
  cache.clear();own=null; // a text asked for before the data arrived is not known yet: ask again
  EX=new Map(Object.entries({...data.exact,...LANG.i18n}).map(([k,v])=>[k,v[I]??v[0]]));
  TPL=data.tpl.map(([k,en,de])=>{const parts=k.split(/\{(\d)\}/);let re='^';const order=[];for(let i=0;i<parts.length;i++){if(i%2){re+='([\\s\\S]*?)';order.push(+parts[i])}else re+=esc(parts[i]).replace(/ /g,'\\s+')}return{re:new RegExp(re+'$'),order,out:I?de:en}});
  PFX=[...EX.keys()].filter(k=>k.length>=3&&(/[:：·،(«]$|\s$/.test(k)||k.length>=6)).sort((a,b)=>b.length-a.length);
}
function tcore(c,depth=0){
  if(!AR.test(c))return c;
  if(cache.has(c))return cache.get(c);
  const quotes=D.ARS&&!EX.has(c)&&D.mostlyLatin(c); // an explanation that quotes the language taught: only our own patterns apply
  cache.set(c,null);
  const sub=x=>{x=x.trim();if(!x)return'';if(!AR.test(x))return x;const y=depth<5?tcore(x,depth+1):null;return y==null&&(D.ARS||D.RTL&&D.isTL(x))?x:y}; // a word of the language taught stays as it is
  let r=EX.has(c)?EX.get(c):null;
  if(r==null)for(const t of TPL){if(quotes&&!AR.test(t.re.source))continue;const m=t.re.exec(c);if(!m)continue;const vals={};let ok=true;t.order.forEach((k,i)=>{const v=m[i+1]||'';const tv=sub(v);if(tv==null)ok=false;vals[k]=tv});if(!ok)continue;r=t.out.replace(/\{(\d)\}/g,(_,k)=>vals[k]??'');break}
  if(r==null)for(const p of PFX){if(!c.startsWith(p)||(!/[:：·،(«\s]$/.test(p)&&c.length>p.length&&!/[\s:،·]/.test(c[p.length])))continue;const rest=c.slice(p.length);const tv=sub(rest);if(tv==null)continue;r=EX.get(p)+(rest.trim()?' '+tv:'');break}
  if(r==null&&quotes){const m=/^([^\p{L}\d]+)(.*)$/u.exec(c);r=m&&depth<5?m[1]+(tcore(m[2],depth+1)??m[2]):c;cache.set(c,r);return r}
  if(r==null){const m=c.match(/^(.*?)\s*([—·:،\-–(]+)\s*$/);if(m&&m[1]){const tv=sub(m[1]);if(tv!=null)r=tv+' '+m[2].replace('،',',')}}
  if(r==null){for(const sep of [': ',' · ',' — ',' – ','، ','. (',' (']){const i=c.indexOf(sep);if(i<=0)continue;let L=sub(c.slice(0,i));const R=sub(sep===' ('||sep==='. ('?'('+c.slice(i+sep.length):c.slice(i+sep.length));if(sep==='. ('&&L==null){const L2=sub(c.slice(0,i)+'.');if(L2!=null&&R!=null){r=L2+' '+R;break}}if(L!=null&&R!=null){r=L+(sep==='. ('?'. ':sep===' ('?' ':sep.replace('،',','))+R;break}}}
  if(r==null){const m=c.match(/^([^\u0600-\u06FF]+?)\s*([\u0600-\u06FF].*)$/);if(m){const tv=sub(m[2]);if(tv!=null)r=m[1]+' '+tv}}
  if(r!=null){r=r.replace(/،/g,',');if(lang==='de')r=r.replace(/\bvor (\d+) (Tage|Monate)\b/g,'vor $1 $2n')}
  cache.set(c,r);return r;
}
/* a pack in the learner's languages (LANG.two): its explanations quote the language taught and are finished texts, never interface strings to translate */
const ownText=c=>{if(!LANG.two||!D.COURSE)return false;if(!own){own=new Set();const w=v=>{if(typeof v==='string'){if(AR.test(v)&&/[A-Za-z]/.test(v))own.add(v.trim().replace(/\s+/g,' '))}else if(v&&typeof v==='object')Object.values(v).forEach(w)};[D.COURSE,D.COURSE_START,D.BANK,D.PLACEMENT].forEach(w)}return own.has(c)};
function tr(s){if(!s||!AR.test(s))return s;const lead=s.match(/^\s*/)[0],trail=s.match(/\s*$/)[0];const c=s.trim().replace(/\s+/g,' ');if(ownText(c))return s;const r=tcore(c);return r==null?s:lead+r+trail}
D.t=LANG.uiText?s=>{const r=tr(s);return D.RTL&&r===s?s:LANG.uiText(r,lang)}:tr; // an explanation that quotes Arabic is not interface text

const SKIP='.de,body [lang=de],[data-tl],script,style,textarea,code,[data-noi18n]';
const ATTRS=['placeholder','aria-label','title'];
const skip=n=>{const p=n.parentElement;return!p||p.closest(SKIP)};
function convNode(n){if(n.nodeType!==3||skip(n))return;const v=n.nodeValue;if(!AR.test(v))return;const r=D.t(v);if(r!==v)n.nodeValue=r}
/* a sentence with Latin words in it was cut into runs (bidiText in core.js): translate it as a whole */
function convRuns(el){const a=el._ar;if(!a)return;if(a.nodes.some(n=>n.parentNode!==el)||el.closest(SKIP))return;const r=D.t(a.s);if(r===a.s)return;el._ar=null;a.nodes[0].before(r);a.nodes.forEach(n=>n.remove())}
function convAttrs(el){if(el.nodeType!==1||el.closest('.de,body [lang=de],[data-tl],[data-noi18n]'))return;for(const a of ATTRS){const v=el.getAttribute(a);if(v&&AR.test(v)){const r=D.t(v);if(r!==v)el.setAttribute(a,r)}}}
function walk(root){if(root.nodeType===3){convNode(root);return}if(root.nodeType!==1)return;convRuns(root);convAttrs(root);const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);let n;while((n=tw.nextNode()))if(n.nodeType===3)convNode(n);else{convRuns(n);convAttrs(n)}}
const oc=window.confirm.bind(window),op=window.prompt.bind(window),oa=window.alert.bind(window);
window.confirm=m=>oc(D.t(String(m)));window.prompt=(m,d)=>op(D.t(String(m)),d);window.alert=m=>oa(D.t(String(m)));

let obs=null;
function start(){
  setTitle();
  walk(document.body);document.title=D.t(document.title);reveal();
  obs=new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')convNode(m.target);else if(m.type==='attributes')convAttrs(m.target);else for(const n of m.addedNodes)walk(n)}obs.takeRecords()});
  obs.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
}
function boot(){if(!window.DT_I18N)return;load(window.DT_I18N);if(document.body)start();else document.addEventListener('DOMContentLoaded',start)}
if(window.DT_I18N)boot();
else{const s=document.createElement('script');s.src='js/i18n-data.js';s.onload=boot;s.onerror=reveal;document.head.append(s)}
})();
