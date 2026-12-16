/* gender.js — the interface is written addressing a woman; for a male user every user-facing text
   (static HTML, rendered views, toasts, placeholders, AI answers) is converted to masculine forms.
   Only words that address the user are mapped; content words (زميلة، المعلّمة …) stay untouched.
   Conversion is reversible (original text kept), so switching gender needs no reload. */
(()=>{
'use strict';
const D=window.DT;
const PAIRS=`حدّدي حدّد|حلّلي حلّل|شاركيه شاركه|انسخيه انسخه|والصقيه والصقه|تضغطين تضغط|حدّثي حدّث|تحتاجينها تحتاجها|متأكدة متأكداً|اعترضي اعترض|أتقني أتقن|أجري أجرِ|أجريه أجرِه|أجيبي أجب|أخرجي أخرج|أرسلي أرسل|أضيفي أضف|أضيفيها أضفها|أطلقي أطلق|أعيدي أعد|أعيديه أعده|أغلقي أغلق|أكملي أكمل|ابحثي ابحث|ابدئي ابدأ|اختاري اختر|اختبريني اختبرني|اختبري اختبر|اربطي اربط|استخدمي استخدم|استخدميها استخدمها|استكشفي استكشف|استمري استمر|استمرّي استمرّ|استمعي استمع|اسمحي اسمح|اسألي اسأل|اشرحي اشرح|اضغطي اضغط|افتحي افتح|اقتربي اقترب|اقترحي اقترح|اقرئي اقرأ|اقرئيها اقرأها|اكتبي اكتب|اكتبيه اكتبه|اكتبيها اكتبها|اكشفي اكشف|الصقي الصق|الصقيه الصقه|العبي العب|انتظري انتظر|انتبهي انتبه|انسخي انسخ|انقليه انقله|تأكدي تأكد|تأكّدي تأكّد|تبدئي تبدأ|تتحدثين تتحدث|تتدبرين تتدبر|تتدربين تتدرب|تتذكرينها تتذكرها|تتذكريه تتذكره|تتقدمي تتقدم|تتقنينه تتقنه|تتكلمي تتكلم|تتكلمين تتكلم|تتكلمينها تتكلمها|تتواصلين تتواصل|تتعلمين تتعلم|تجيبين تجيب|تحتاجين تحتاج|تحدثي تحدث|تحديني تحدَّني|تحسنينه تحسنه|تحصلين تحصل|تحققي تحقق|تختاري تختار|تخططين تخطط|تدربي تدرب|ترجمي ترجم|تريدين تريد|ترين ترى|ترينه تراه|تريه تره|تستخدمين تستخدم|تستخدميها تستخدمها|تستطيعين تستطيع|تسكنين تسكن|تسمعين تسمع|تسمعينه تسمعه|تسمعينها تسمعها|تصفرين تصفّر|تصفين تصف|تضغطي تضغط|تضيفي تضيف|تعبرين تعبر|تعرفين تعرف|تفهمين تفهم|تقرئينه تقرؤه|تقولين تقول|تكتبي تكتب|تكتبين تكتب|تكلمي تكلم|تمرني تمرّن|تنسينه تنساه|تنسينها تنساها|تهمسين تهمس|جربي جرب|حاولي حاول|حللي حلل|خذي خذ|خذيه خذه|خططي خطط|دوري دوّر|راجعي راجع|ساعديني ساعدني|ستقرئينها ستقرؤها|سجلي سجل|شاركي شارك|صححي صحح|صفي صف|ضعي ضع|ضعيها ضعها|عرفي عرّف|قولي قل|قوليها قلها|قيمي قيّم|كرري كرر|لترين لترى|أبقي أبقِ|تجاوبي تجاوب|قربي قرّب|اطلبي اطلب|تعلمي تعلم|ركزي ركز|لاحظي لاحظ|كوني كن|انتقلي انتقل|ارجعي ارجع|أنهي أنهِ|اذهبي اذهب|أخبريني أخبرني|استعدي استعد|تذكري تذكر|أعطي أعطِ|اسمعي اسمع|تابعي تابع|غيري غيّر|اعرفي اعرف|احفظي احفظ|مبتدئة مبتدئ|متعلمة متعلم|نشيطة نشيط|متحدثة متحدث|واثقة واثق|محترفة محترف|خبيرة خبير|أستاذة أستاذ|مستعدة مستعد|جاهزة جاهز|صديقتي صديقي|صديقة صديق|ممرضة ممرض|مهندسة مهندس|معلمة معلم|أدخلي أدخل|أدخليه أدخله|حوليه حوّله|حوليها حوّلها|تحبينه تحبّه|تحبين تحب|تجربي تجرب|أرسليه أرسله|ناقشي ناقش|بنفسكِ بنفسك|نفسكِ نفسك|تؤدّين تؤدّي|تتدرّبي تتدرّب|تتصرّفي تتصرّف|تتصرّفين تتصرّف|تتعاملين تتعامل|تحكين تحكي|تعرضين تعرض|تعرفينه تعرفه|تفهمي تفهم|تقدّمين تقدّم|تبرّرينه تبرّره|تجدي تجد|تطلبين تطلب|تعيدين تعيد|تملئين تملأ|تناقشين تناقش|أظهري أظهر|احكي احكِ|اذكري اذكر|استفيدي استفد|اعبري اعبر|افهمي افهم|تتوقّعي تتوقّع|تسألي تسأل|تستيقظين تستيقظ|تعرفي تعرف|تعمّقي تعمّق|تفتقدين تفتقد|تقصدينه تقصده|تقولينه تقوله|تقوليها تقولها|تكوني تكون|تلحّي تلحّ|تنقلي تنقل|ستأتين ستأتي|ستفعلين ستفعل|أخبري أخبر|صفيها صِفها|عبّري عبّر|فكّري فكّر|خمّني خمّن|قارني قارن|تنتقلي تنتقل|صفي صِف`.split('|').map(p=>p.split(' '));
const DIA='[\\u064B-\\u0652\\u0670]*';
const strip=t=>t.replace(/[ً-ْٰ]/g,'');
const MAP=new Map(PAIRS.map(([f,m])=>[strip(f),m]));
const alt=[...MAP.keys()].sort((a,b)=>b.length-a.length).map(k=>[...k].join(DIA)+DIA).join('|');
const AR='\\u0621-\\u064A\\u064B-\\u0652\\u0670';
const WORD=new RegExp(`(?<![${AR}])([وفلب]?)(${alt})(?![${AR}])`,'g');
// "معلمة" etc. are content words in some scenarios; only convert them inside UI phrases that address the user
const CONTENT_ONLY=new Set(['معلمة','صديقة','ممرضة','مهندسة']);
function masc(s){
  if(!s||!/[؀-ۿ]/.test(s))return s;
  let out=s.replace(WORD,(all,pre,w)=>{const k=strip(w);if(CONTENT_ONLY.has(k)&&!/(مثلاً|صديقة ترسل|كود صديقة|الصديقة|مهنتكِ|أصدقائي)/.test(s))return all;return pre+(MAP.get(k)||w)});
  out=out.replace(/كِ(?=[^ء-يً-ْ]|$)/g,'ك').replace(/تِ(?=[^ء-يً-ْ]|$)/g,'تَ');
  return out;
}
const isMale=()=>(D.genderPreview||(D.S.profile&&D.S.profile.gender)||'f')==='m';
const arUI=()=>!D.lang||D.lang()==='ar';
D.g=s=>isMale()&&arUI()?masc(s):s;
D.masc=masc;D.isMale=isMale;

/* DOM conversion with originals kept */
const orig=new WeakMap(),origAttr=new WeakMap(),ATTRS=['placeholder','aria-label','title'];
const skip=n=>{const p=n.parentElement;return!p||p.closest('.de,[lang=de],[data-nog],script,style,textarea,input,code')};
function convNode(n){if(n.nodeType!==3||skip(n))return;const v=n.nodeValue;const o=orig.get(n);if(o!==undefined&&masc(o)===v)return;const m=masc(v);if(m!==v){orig.set(n,v);n.nodeValue=m}}
function convAttrs(el){if(el.nodeType!==1||el.closest('.de,[lang=de],[data-nog]'))return;for(const a of ATTRS){const v=el.getAttribute(a);if(!v)continue;const m=masc(v);if(m!==v){const map=origAttr.get(el)||{};map[a]=v;origAttr.set(el,map);el.setAttribute(a,m)}}}
function walk(root){if(root.nodeType===3){convNode(root);return}if(root.nodeType!==1)return;convAttrs(root);const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);let n;while((n=tw.nextNode()))n.nodeType===3?convNode(n):convAttrs(n)}
function revert(root){const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);let n=root;do{if(n.nodeType===3){const o=orig.get(n);if(o!==undefined&&masc(o)===n.nodeValue)n.nodeValue=o;orig.delete(n)}else if(n.nodeType===1){const m=origAttr.get(n);if(m){for(const[a,v]of Object.entries(m))n.setAttribute(a,v);origAttr.delete(n)}}}while((n=tw.nextNode()))}
let obs=null;
function apply(){
  if(!arUI())return;
  if(isMale()){walk(document.body);if(!obs){obs=new MutationObserver(ms=>{if(!isMale())return;for(const m of ms){if(m.type==='characterData')convNode(m.target);else if(m.type==='attributes')convAttrs(m.target);else for(const n of m.addedNodes)walk(n)}});obs.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS})}
    document.title=masc(document.title)}
  else{if(obs){obs.disconnect();obs=null}revert(document.body)}
}
D.applyGender=apply;
D.on(()=>{const m=isMale();if(m!==D._lastMale){D._lastMale=m;apply()}});
D._lastMale=isMale();if(D._lastMale)document.readyState==='loading'?document.addEventListener('DOMContentLoaded',apply):apply();
})();
