/* gender.js — the interface source is written addressing a woman; unless the user explicitly chose the feminine form, every user-facing text
   (static HTML, rendered views, toasts, placeholders, AI answers) is converted to masculine forms.
   Only words that address the user are mapped; content words (زميلة، المعلّمة …) stay untouched.
   Conversion is reversible (original text kept), so switching gender needs no reload. */
(()=>{
'use strict';
const D=window.DT;
const PAIRS=`تبادلي تبادل|ابقي ابقَ|انفيها انفها|تنصحينها تنصحها|تجيدينه تجيده|تريدينه تريده|تشعرين تشعر|تستأذنين تستأذن|تقرّرين تقرّر|تفعليه تفعله|تحلمين تحلم|تنتهين تنتهي|تغيّري تغيّر|تشمّين تشمّ|تشكرين تشكر|شدّدي شدّد|اشتكي اشتكِ|خفّفي خفّف|تكلّمين تكلّم|دافعي دافع|تؤمنين تؤمن|اعترفي اعترف|ردّي ردّ|تردّين تردّ|تعجبين تعجب|انتهي انتهِ|احذري احذر|تنصحين تنصح|تندمين تندم|تقلّدي تقلّد|تعاملي تعامل|تلفتي تلفت|تنقلين تنقل|تصنعين تصنع|تنخدعي تنخدع|تقنعي تقنع|اقسمي اقسم|اصنعي اصنع|تخالفين تخالف|تشكّين تشكّ|اخترعي اخترع|اجعليها اجعلها|اجعليه اجعله|فكّيها فكّها|سمّيه سمّه|غيّريها غيّرها|تفعلي تفعل|تفعلين تفعل|تخمّنين تخمّن|تهدين تهدي|تعتذرين تعتذر|انفي انفِ|تعتقدين تعتقد|تأملين تأمل|تتعبين تتعب|تمرضين تمرض|اقلبي اقلب|تفضّلين تفضّل|تتطلّعين تتطلّع|ادعي ادعُ|اجعلي اجعل|انصحي انصح|تلغين تلغي|تنظّمين تنظّم|تعترفين تعترف|تنتقدين تنتقد|تساعدين تساعد|تسافرين تسافر|تفرحين تفرح|تتردّدين تتردّد|تنجحين تنجح|تفرّقي تفرّق|خمّني خمّن|طبّقي طبّق|انظري انظر|احذفي احذف|استعملي استعمل|تخلطي تخلط|تخلطيها تخلطها|تعتمدي تعتمد|تعمّمي تعمّم|تصحّحي تصحّح|ستخطئين ستخطئ|تعرفينها تعرفها|تسمعينه تسمعه|تبحثي تبحث|تحقّقي تحقّق|رتّبي رتّب|تثقين تثق|قرأتِ قرأتَ|توقفتِ توقفتَ|استنتجي استنتج|اكتشفي اكتشف|انتبهي انتبه|انشري انشر|قرّري قرّر|أظهريه أظهره|اجعليه اجعله|حمّليه حمّله|اختاريه اختره|أوقفيه أوقفه|شغّليه شغّله|تؤثّري تؤثّر|تحلّي تحلّ|تختمي تختم|تخطّطي تخطّط|تخفّفي تخفّف|تخمّني تخمّن|تدمجي تدمج|تطابقي تطابق|تعتذري تعتذر|تعترفي تعترف|تفاوضي تفاوض|تفكّي تفكّ|تنتقدي تنتقد|تهدّئي تهدّئ|توازني توازن|توزّعي توزّع|استعيدي استعد|استعيديها استعدها|أكّدي أكّد|تفقّدي تفقّد|تغلقي تغلق|انقلي انقل|انقليه انقله|ادمجي ادمج|ادمجيه ادمجه|تستطيعي تستطيع|أخرجيه أخرجه|أخرجيها أخرجها|امسحي امسح|نزّلي نزّل|زامني زامن|أخفي أخفِ|احذفي احذف|أخبرينا أخبرنا|أرفقيها أرفقها|تخطّي تخطَّ|حدّدي حدّد|حلّلي حلّل|شاركيه شاركه|انسخيه انسخه|والصقيه والصقه|تضغطين تضغط|حدّثي حدّث|تحتاجينها تحتاجها|متأكدة متأكداً|اعترضي اعترض|أتقني أتقن|أجري أجرِ|أجريه أجرِه|أجيبي أجب|أخرجي أخرج|أرسلي أرسل|أضيفي أضف|أضيفيها أضفها|أطلقي أطلق|أعيدي أعد|أعيديه أعده|أغلقي أغلق|أكملي أكمل|ابحثي ابحث|ابدئي ابدأ|اختاري اختر|اختبريني اختبرني|اختبري اختبر|اربطي اربط|استخدمي استخدم|استخدميها استخدمها|استكشفي استكشف|استمري استمر|استمرّي استمرّ|استمعي استمع|اسمحي اسمح|اسألي اسأل|اشرحي اشرح|اضغطي اضغط|افتحي افتح|اقتربي اقترب|اقترحي اقترح|اقرئي اقرأ|اقرئيها اقرأها|اكتبي اكتب|اكتبيه اكتبه|اكتبيها اكتبها|اكشفي اكشف|الصقي الصق|الصقيه الصقه|العبي العب|انتظري انتظر|انتبهي انتبه|انسخي انسخ|انقليه انقله|تأكدي تأكد|تأكّدي تأكّد|تبدئي تبدأ|تتحدثين تتحدث|تتدبرين تتدبر|تتدربين تتدرب|تتذكرينها تتذكرها|تتذكريه تتذكره|تتقدمي تتقدم|تتقنينه تتقنه|تتكلمي تتكلم|تتكلمين تتكلم|تتكلمينها تتكلمها|تتواصلين تتواصل|تتعلمين تتعلم|تجيبين تجيب|تحتاجين تحتاج|تحدثي تحدث|تحديني تحدَّني|تحسنينه تحسنه|تحصلين تحصل|تحققي تحقق|تختاري تختار|تخططين تخطط|تدربي تدرب|ترجمي ترجم|تريدين تريد|ترين ترى|ترينه تراه|تريه تره|تستخدمين تستخدم|تستخدميها تستخدمها|تستطيعين تستطيع|تسكنين تسكن|تسمعين تسمع|تسمعينه تسمعه|تسمعينها تسمعها|تصفرين تصفّر|تصفين تصف|تضغطي تضغط|تضيفي تضيف|تعبرين تعبر|تعرفين تعرف|تفهمين تفهم|تقرئينه تقرؤه|تقولين تقول|تكتبي تكتب|تكتبين تكتب|تكلمي تكلم|تمرني تمرّن|تنسينه تنساه|تنسينها تنساها|تهمسين تهمس|جربي جرب|حاولي حاول|حللي حلل|خذي خذ|خذيه خذه|خططي خطط|دوري دوّر|راجعي راجع|ساعديني ساعدني|ستقرئينها ستقرؤها|سجلي سجل|شاركي شارك|صححي صحح|صفي صف|ضعي ضع|ضعيها ضعها|عرفي عرّف|قولي قل|قوليها قلها|قيمي قيّم|كرري كرر|لترين لترى|أبقي أبقِ|تجاوبي تجاوب|قربي قرّب|اطلبي اطلب|تعلمي تعلم|ركزي ركز|لاحظي لاحظ|كوني كن|انتقلي انتقل|ارجعي ارجع|أنهي أنهِ|اذهبي اذهب|أخبريني أخبرني|استعدي استعد|تذكري تذكر|أعطي أعطِ|اسمعي اسمع|تابعي تابع|غيري غيّر|اعرفي اعرف|احفظي احفظ|مبتدئة مبتدئ|متعلمة متعلم|نشيطة نشيط|متحدثة متحدث|واثقة واثق|محترفة محترف|خبيرة خبير|أستاذة أستاذ|مستعدة مستعد|جاهزة جاهز|صديقتي صديقي|صديقة صديق|ممرضة ممرض|مهندسة مهندس|معلمة معلم|أدخلي أدخل|أدخليه أدخله|حوليه حوّله|حوليها حوّلها|تحبينه تحبّه|تحبين تحب|تجربي تجرب|أرسليه أرسله|ناقشي ناقش|بنفسكِ بنفسك|نفسكِ نفسك|تؤدّين تؤدّي|تتدرّبي تتدرّب|تتصرّفي تتصرّف|تتصرّفين تتصرّف|تتعاملين تتعامل|تحكين تحكي|تعرضين تعرض|تعرفينه تعرفه|تفهمي تفهم|تقدّمين تقدّم|تبرّرينه تبرّره|تجدي تجد|تطلبين تطلب|تعيدين تعيد|تملئين تملأ|تناقشين تناقش|أظهري أظهر|احكي احكِ|اذكري اذكر|استفيدي استفد|اعبري اعبر|افهمي افهم|تتوقّعي تتوقّع|تسألي تسأل|تستيقظين تستيقظ|تعرفي تعرف|تعمّقي تعمّق|تفتقدين تفتقد|تقصدينه تقصده|تقولينه تقوله|تقوليها تقولها|تكوني تكون|تلحّي تلحّ|تنقلي تنقل|ستأتين ستأتي|ستفعلين ستفعل|أخبري أخبر|صفيها صِفها|عبّري عبّر|فكّري فكّر|خمّني خمّن|قارني قارن|تنتقلي تنتقل|صفي صِف`.split('|').map(p=>p.split(' '));
const DIA='[\\u064B-\\u0652\\u0670]*';
const strip=t=>t.replace(/[ً-ْٰ]/g,'');
/* verbs: [masculine imperative, masculine present (2nd person)], optional [feminine imperative, feminine present].
   From each line the feminine forms are generated: imperative (اكتبي), present (تكتبين), subjunctive/jussive (أن تكتبي)
   and the same with object suffixes (اكتبيها، تسمعينه، دعيني). Covers the wording of AI-generated exercises and explanations. */
const VERBS=`شغّل تشغّل|اجلب تجلب|دقّق تدقّق|أوقف توقف|أخطئ تخطئ|وافق توافق|زامن تزامن|أخّر تؤخّر|قدّم تقدّم|افتح تفتح|اطبع تطبع|عدّل تعدّل|أبلغ تبلغ|حمّل تحمّل|خصّص تخصّص|اعرض تعرض|اترك تترك|احتفظ تحتفظ|استعد تستعيد|ثبّت تثبّت|احصل تحصل|ارفع ترفع|ولّد تولّد|تصفّح تتصفّح|تهجَّ تتهجّى|املأ تملأ|صِل تصل|ضع تضع|رتّب ترتّب|حوّل تحوّل|انتبه تنتبه|لاحظ تلاحظ|تذكّر تتذكّر|قل تقول قولي|كن تكون كوني|استخدم تستخدم|صِف تصف صفي|تحدّث تتحدّث|عبّر تعبّر|صحّح تصحّح|ترجم تترجم|كوّن تكوّن|اذهب تذهب|انسَ تنسى|اقلق تقلق|انظر تنظر|تابع تتابع|حاول تحاول|انطق تنطق|اقرأ تقرأ|أجب تجيب أجيبي|استمع تستمع|اكتب تكتب|اسمع تسمع|فكّر تفكّر|اسحب تسحب|قارن تقارن|اذكر تذكر|استبدل تستبدل|أعد تعيد أعيدي|اقصد تقصد|تعلّم تتعلّم|دع تدع دعي|اسمح تسمح|خف تخاف خافي|اعمل تعمل|اسكن تسكن|ادرس تدرس|ابحث تبحث|خذ تأخذ خذي|أعطِ تعطي|اشرح تشرح|اختر تختار اختاري|أكمل تكمل|ابدأ تبدأ|حدّد تحدّد|اضغط تضغط|جرّب تجرّب|ركّز تركّز|تأكّد تتأكّد|تحقّق تتحقّق|تدرّب تتدرّب|تكلّم تتكلّم|اعرف تعرف|افهم تفهم|شاهد تشاهد|تخيّل تتخيّل|ناقش تناقش|لخّص تلخّص|صنّف تصنّف|اجمع تجمع|اطرح تطرح|راجع تراجع|احفظ تحفظ|استنتج تستنتج|ميّز تميّز|أنشئ تنشئ|ادخل تدخل|اجلس تجلس|قم تقوم قومي|تفضّل تتفضّل|انتظر تنتظر|سجّل تسجّل|استخرج تستخرج|أخبر تخبر|اسأل تسأل|عدّ تعدّ|انسخ تنسخ|الصق تلصق|شارك تشارك|ارسم ترسم|أنهِ تنهي|اقترح تقترح|تجنّب تتجنّب|استعمل تستعمل|اهتمّ تهتمّ|اكتشف تكتشف|توقّف تتوقّف|كرّر تكرّر|بدّل تبدّل|ركّب تركّب|صوّب تصوّب|انقر تنقر|اختبر تختبر|أرسل ترسل|أضف تضيف أضيفي|اشترِ تشتري|امشِ تمشي|عِش تعيش عيشي|زر تزور زوري|عد تعود عودي|نم تنام نامي|تعالَ تأتي تعالي|جِد تجد|أحبب تحبّ أحبّي|استعدّ تستعدّ|اتّصل تتّصل|احجز تحجز|اطلب تطلب|ادفع تدفع|احمل تحمل|حضّر تحضّر|جهّز تجهّز|انتقل تنتقل|استيقظ تستيقظ|كل تأكل كلي|اشرب تشرب|اطبخ تطبخ|البس تلبس|العب تلعب|اقضِ تقضي|التقِ تلتقي|تعرّف تتعرّف|استمتع تستمتع|ابتسم تبتسم|اسكت تسكت|اختصر تختصر|وضّح توضّح|صِغ تصوغ صوغي|أعرب تعرب|صرّف تصرّف|اربط تربط|ضع تضع|أشر تشير أشيري|ارجع ترجع|تمرّن تتمرّن|ثق تثق ثقي|تمهّل تتمهّل|تنفّس تتنفّس|اقرئي تقرأ اقرئي|ري ترى ري|اعنِ تعني`;
const keepSh=t=>t.replace(/[ًٌٍَُِْٰ]/g,'');
const _rows=VERBS.split('|').map(r=>r.split(' '));
const GEN=[];
const fem=(b,suf)=>/أ$/.test(b)?b.slice(0,-1)+'ئ'+suf:/[يى]$/.test(b)&&suf==='ين'?b.slice(0,-1)+'ين':b+suf;
for(const[im,pr,fIm,fPr]of _rows){
  const imS=keepSh(im),prS=keepSh(pr),mIm=im.replace(/[ًٌٍَُِْ]$/,''),fi=fIm||fem(imS,'ي'),fp=fPr||fem(prS,'ين');
  const subj=/ى$/.test(prS)?prS.slice(0,-1)+'ي':/ي$/.test(prS)?null:fem(prS,'ي');
  GEN.push([fi,mIm],[fp,pr]);if(subj)GEN.push([subj,pr]);
  for(const x of['ه','ها','هم','ني','هما']){GEN.push([fi+x,mIm+x],[fp+x,pr.replace(/ى$/,'ا')+x]);if(subj)GEN.push([subj+x,pr.replace(/ى$/,'ا')+x])}
}
const EXTRA=[['عزيزتي','عزيزي'],['دعيني','دعني']];
/* exact keys keep the shadda (كوّني → كوّن, كوني → كن); a second map without diacritics catches undiacritized text */
const MAPSH=new Map(),MAP=new Map();
for(const[f,m]of[...EXTRA,...PAIRS,...GEN]){if(!f||!m)continue;const a=keepSh(f),b=strip(f);if(!MAPSH.has(a))MAPSH.set(a,m);if(!MAP.has(b))MAP.set(b,m)}
const alt=[...new Set([...MAP.keys(),...MAPSH.keys()])].sort((a,b)=>b.length-a.length).map(k=>[...k].join(DIA)+DIA).join('|');
const AR='\\u0621-\\u064A\\u064B-\\u0652\\u0670';
const WORD=new RegExp(`(?<![${AR}])([وفلب]?س?)(${alt})(?![${AR}])`,'g');
// "معلمة" etc. are content words in some scenarios; only convert them inside UI phrases that address the user
const CONTENT_ONLY=new Set(['معلمة','صديقة','ممرضة','مهندسة']);
// words that only look like an address to the learner: Hebrew, my grandfather / serious, his feet, I finish, was invited, it shows
const CONTENT=/^(?:عبري|جدّ?ي|قدميه|أُ?نهي|دُعي|تُري)$/;
// verbs of the speaker or of a third person: قرأتُ (I), توقّفت / توقّفتْ (she, it)
const NOT_YOU=/ت[ُْ]?$/;
function masc(s){
  if(!s||!/[؀-ۿ]/.test(s))return s;
  let out=s.replace(WORD,(all,pre,w,at)=>{const k=strip(w);if(CONTENT.test(w)||NOT_YOU.test(w))return all;if(k==='تقدمي'&&!/(?:^|\s)(?:أن|لن|لم|لا|كي|حتى)\s$/.test(s.slice(0,at)))return all; // «تقدّمي» = my progress, not the verb
    if(CONTENT_ONLY.has(k)&&!/(مثلاً|صديقة ترسل|كود صديقة|الصديقة|مهنتكِ|أصدقائي)/.test(s))return all;if(pre.endsWith('س')&&!/^ت/.test(k))return all;return pre+(MAPSH.get(keepSh(w))||MAP.get(k)||w)});
  out=out.replace(/كِ(?=[^ء-يً-ْ]|$)/g,'ك').replace(/(?<!(?<![ء-ي])[وف]?[يتن]أ)تِ(?=[^ء-يً-ْ]|$)/g,'تَ'); // not «لم يأتِ»
  /* past tense with an object suffix: قرأتِه، أتقنتِها → قرأتَه، أتقنتَها */
  out=out.replace(/تِ(?=(?:ه|ها|هما|هم|ني|نا)(?![ء-يً-ْ]))/g,'تَ');
  /* adjectives describing the learner right after «أنتَ / كنتَ / كن …»: رائعة → رائع، طالبة مجتهدة → طالب مجتهد */
  out=out.replace(/(^|[^ء-ي])(أنتَ|أنت|كنتَ|كن|صرتَ|أصبحتَ|لستَ)((?:\s+(?!ال)[ء-ي][ء-يًّ]*?ة[ًٌٍ]?(?=[\s،.!؟:؛]|$))+)/g,(m,b,p,rest)=>b+p+(/^أنت/.test(p)?rest.replace(/ةً/g,'اً').replace(/ة[ٌٍ]?(?=[\s،.!؟:؛]|$)/g,''):rest.replace(/ة[ًٌٍ]?(?=[\s،.!؟:؛]|$)/g,'اً')));
  return out;
}
/* feminine only when the user chose it explicitly; no choice yet = masculine */
const isMale=()=>(D.genderPreview||(D.S.profile&&D.S.profile.gender)||'')!=='f';
const arUI=()=>!D.lang||D.lang()==='ar';
D.g=s=>arUI()?conv(s):s;
D.masc=masc;D.isMale=isMale;

/* DOM conversion with originals kept */
const orig=new WeakMap(),origAttr=new WeakMap(),ATTRS=['placeholder','aria-label','title'];
const skip=n=>{const p=n.parentElement;return!p||p.closest('.de,[lang=de],[data-tl],[data-nog],script,style,textarea,input,code')};
/* what the learner reads: the language's name from the pack (LANG.uiText), then the masculine form */
/* a pack explained in Arabic among other languages (LANG.two): the translation of a sentence keeps its gender, it is not addressed to the learner
   (אַתְּ is «أنتِ» for everybody). Translations: {de,ar} pairs, translation_ar, q_ar beside q_de, first column of a rule table */
let trans=null;const isTrans=s=>{if(!LANG.two||!D.COURSE)return false;
  if(!trans){trans=new Set();const add=x=>typeof x==='string'&&trans.add(x.trim());const w=v=>{if(!v||typeof v!=='object')return;if(Array.isArray(v)){v.forEach(w);return}
    if(v.de!=null)add(v.ar);if(v.q_de!=null)add(v.q_ar);add(v.translation_ar);if(v.firstAr)(v.rows||[]).forEach(r=>add(r[0]));Object.values(v).forEach(w)};
    w(D.COURSE);w(D.COURSE_START);w(D.COURSE_EXTRA);w(D.BANK)}
  return trans.has(s.trim())};
const conv=s=>{if(isTrans(s))return s;const u=LANG.uiText?LANG.uiText(s,'ar'):s;return isMale()?masc(u):u};
const on=()=>isMale()||!!LANG.uiText;
function convNode(n){if(n.nodeType!==3||skip(n))return;const v=n.nodeValue;const o=orig.get(n);if(o!==undefined&&conv(o)===v)return;const m=conv(v);if(m!==v){orig.set(n,v);n.nodeValue=m}}
function convAttrs(el){if(el.nodeType!==1||el.closest('.de,[lang=de],[data-tl],[data-nog]'))return;for(const a of ATTRS){const v=el.getAttribute(a);if(!v)continue;const m=conv(v);if(m!==v){const map=origAttr.get(el)||{};map[a]=v;origAttr.set(el,map);el.setAttribute(a,m)}}}
function walk(root){if(root.nodeType===3){convNode(root);return}if(root.nodeType!==1)return;convAttrs(root);const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);let n;while((n=tw.nextNode()))n.nodeType===3?convNode(n):convAttrs(n)}
function revert(root){const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);let n=root;do{if(n.nodeType===3){const o=orig.get(n);if(o!==undefined&&masc(o)===n.nodeValue)n.nodeValue=o;orig.delete(n)}else if(n.nodeType===1){const m=origAttr.get(n);if(m){for(const[a,v]of Object.entries(m))n.setAttribute(a,v);origAttr.delete(n)}}}while((n=tw.nextNode()))}
let obs=null;
function apply(){
  if(!arUI())return;
  if(on()){walk(document.body);if(!obs){obs=new MutationObserver(ms=>{if(!on())return;for(const m of ms){if(m.type==='characterData')convNode(m.target);else if(m.type==='attributes')convAttrs(m.target);else for(const n of m.addedNodes)walk(n)}});obs.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS})}
    document.title=conv(document.title)}
  else{if(obs){obs.disconnect();obs=null}revert(document.body)}
}
D.applyGender=apply;
D.on(()=>{const m=isMale();if(m!==D._lastMale){D._lastMale=m;apply()}});
D._lastMale=isMale();if(on())document.readyState==='loading'?document.addEventListener('DOMContentLoaded',apply):apply();
})();
