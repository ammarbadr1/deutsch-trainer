# سجلّ التنفيذ — مهمة UX dt-v177

## dt-v178: فصل المستويات (اختاره عمار في 2026-12-23)

**ما تغيّر:**

- **محادثة تحديد المستوى** (`js/app.js`، `placeOffer`):
  - لم تعد تكتب `profile.level`.
  - تضبط مستوى تمارين المحادثة (`skillLv.speak`).
  - إن اختلف التقدير عن مستوى المسار، تعرض «انقل مساري إلى B1» و«أبقِ مساري على A2». النقل يعيد بناء المسار (`buildPath(true)`)، فتُحفظ وحدات المستوى القديم في الأرشيف كما في اختبار الانتقال.
- **التمارين تأخذ مستوى المهارة** (`D.skillLevel`) بدل مستوى المسار:
  - دروس «من محتواك»: الفيديو للاستماع، والنص والصفحة والملف للقراءة. يشمل ذلك البحث في مكتبة المجتمع وترتيب الفيديوهات والأغاني.
  - خريطة المعاني: القراءة.
  - تحليل النطق: المحادثة.
  - المستوى الافتراضي في كتاب يوتيوب: الاستماع.
- **بطاقة «مستوياتي»** في تقدّمي ← مستواي، فيها:
  - مستوى المسار وما الذي يغيّره.
  - جدول لكل مهارة: الكفاءة (`dt_comp_v1`) ومستوى التمارين (`skillLv`).
  - جملة تشرح الفرق بينهما.
- **سطر المستوى في التمارين** (`js/ux.js`): صار «مستوى التمرين». إذا اختلف عن مستوى المسار، يقول «مسارك A2: صعوبة التمارين تتبع نتائجك في كل مهارة».

**ما لم يتغيّر:**

- لا مفتاح جديد، ولا ترحيل بيانات.
- اختبار تحديد المستوى واختبار الانتقال يغيّران مستوى المسار كما كانا.
- التكيّف التلقائي (3 نتائج) كما هو.
- مستوى المسار ما زال يحدّد: فهرس القواعد، وجنس الكلمة الافتراضي، ومراجعة الكلمات بالفراغات. هذه كلها مرتبطة بالمسار أو بالمفردات، لا بمهارة واحدة.

**الاختبارات:**

- `tests/talk`، `stay`، `key`: 20 من 20.
- `check-engine`: 0 خطأ.
- فحص الشاشات الأربع عشرة بأربعة عروض: لا أخطاء JavaScript، ولا مخالفات axe.
- اختبار المستويات (`lv.mjs`)، بالصيغتين المذكّرة والمؤنثة، 16 من 16:
  - محادثة واحدة تُبقي المسار على A2 وتضبط المحادثة على B1.
  - العرض يظهر.
  - «انقل» ينقل المسار إلى B1.
  - البطاقة تعرض A2 وB1.
  - سطر التمرين يشرح الفرق.

**مفتوح:**

- لا يوجد بعد اختبار آلي دائم في `tests/` للمستويات. الاختبار الحالي في `/tmp`.
- الكفاءة تظهر «—» حتى أول اختبار قصير.

**نُشر** بموافقة عمار في 2026-12-23 الساعة 09:05 UTC (main 422fe4b). تحقّقت منه على الموقع: 16 من 16.

## dt-v179: تقنين ظهور اختبارات المستوى (طلب عمار في 2026-12-23)

**أين كانت تظهر:**

- اختبار تحديد المستوى: في التعريف الأول وفي مساري.
- اختبار الانتقال: عند إنهاء وحدات المستوى، في مساري واليوم وتقدّمي.
- اختبارات الكفاءة: في تقدّمي ← مستواي، حتى 6 دعوات في الشاشة نفسها:
  - بطاقة اقتراح.
  - 5 أزرار «اختبر الآن».
  
  ويحدث ذلك من اليوم الأول.

**القاعدة الجديدة:**

- اختبارات المستوى للمسار تبقى في أماكنها، فهي مرتبطة بخطوة حقيقية.
- اختبار الكفاءة لا يُقترح قبل إنهاء أول وحدة.
- يُقترح اختبار واحد فقط في كل مرة، ومعه «لاحقاً». «لاحقاً» يخفيه 14 يوماً، ويُحفظ في `compLater` ويُزامن بين الأجهزة.
- قائمة الاختبارات الخمسة مطويّة تحت «اختبارات الكفاءة»، ويمكن فتحها في أي وقت.

**الاختبارات:**

- `ct.mjs`، 9 من 9:
  - قبل أول وحدة: لا اقتراح، ولا زرّ اختبار ظاهر.
  - بعدها: زرّ واحد.
  - «لاحقاً» يخفيه، ويبقى مخفياً بعد إعادة التحميل.
  - القائمة المطويّة فيها الاختبارات الخمسة.
- `merge`: 14 من 14.
- `check-engine`: 0 خطأ.
- الشاشات الأربع عشرة: لا أخطاء JavaScript، ولا مخالفات axe.

## Grammar Learning Engine, pilot b1-4 (dt-v195)
Answers to the 8 questions of `UX_GOVERNANCE.md` for the new lesson card:
1. Problem: a wrong answer in a grammar lesson was not explained by its cause, and the app did not know which skill was missing (audit of 2026-12-23).
2. Who: learners at B1 unit 4 for now.
3. How often: once per lesson; the review card only when a grammar skill is due.
4. Where: inside the lesson (card 2 and the last card), and one card in «أراجع».
5. Merged: it replaces the cards «grammar», «exercises» and «test» of this unit; no new section.
6. Mental load: one step at a time, one button on. The only new choice is the offer to review first, with «لا، إلى الدرس».
7. New destination: none.
8. Measured by: `assessment_done.score`, `review_completed`, `prerequisite_skipped`. Look again after 4 weeks or 30 finished lessons.

## Grammar engine for A1–B2, unit a2-x4, «خذ استراحة» (dt-v198)
Answers to the 8 questions of `UX_GOVERNANCE.md`:
1. Problem: four reports from the Passiv lesson (alignment, no meaning under sentences, German terms without Arabic), and Ammar's note that the number of exercises was unknown and there was no way to stop.
2. Who: everyone; the lessons A1–B2, the break button at all levels.
3. How often: every exercise. The card on «اليوم» only while something is paused.
4. Where: inside the exercise, in the line with its number. Nothing new in the navigation.
5. Merged: the new lessons replace «grammar», «exercises» and «test» of the units. While a paused exercise stands on «اليوم», the line «أكمل: …» for the same activity is hidden.
6. Mental load: one small button beside the number; the sheet has two choices, go on or to «اليوم».
7. New destination: none.
8. Measured by: `lesson_start` against `lesson_done` for A1–B2 and `assessment_done.score`. Look again after 4 weeks.

## «الأفعال» and medals (dt-v201)
Answers to the 8 questions of `UX_GOVERNANCE.md`:
1. Problem: irregular and separable verbs were taught in one unit and nowhere practised as a whole. Evidence: a report from Ammar in the app, approved by him on 2026-12-24.
2. Who: all levels; A1 and A2 start with Perfekt, Präteritum comes in from B1.
3. How often: a few times a week, 12 questions a round.
4. Where: «تمارين إضافية بمستواكِ» inside «مساري», beside «جنس الكلمة». Medals in «إنجازاتي».
5. Merged: no, the forms of a verb and the place of a prefix are not a question of gender. It uses the same look, break button and end of a round.
6. Mental load: level and forms are chosen for her and can be changed.
7. New destination: one tab in «أتعلّم», no card on its first page.
8. Measured by: `screen_view` and `screen_leave` of `verbs`. Look again after 4 weeks.

## Grammar engine for C1 and C2 (dt-v202)
The same journey as A1–B2 (answers above), asked for by Ammar on 2026-12-24. Nothing new in the navigation. The order `style` now teaches and practises each skill, and the order `form` shows the discovery question its lessons already had. The other three apps have no grammar pack and do not change.

## dt-v217: مركز مراجعة واحد (طلب عمار في 2026-12-24)

**ما تغيّر في «أراجع ← مراجعة»** (`js/memory.js`، `overview`):

- **رأس واحد:** عدد كل ما يستحق المراجعة، وإجراء رئيسي واحد يبدأ جلسة الكلمات والتعابير والأخطاء، الأضعف أولاً.
- **فلاتر حسب النوع، ومع كل فلتر عدد المستحق:** الكل، كلمات، تعابير، أخطاء، جنس الكلمة، قواعد.
- **لكل مادة:**
  - **لماذا الآن:** احتمال التذكّر، وآخر مراجعة، وعدد مرات النسيان.
  - **من أين جاءت:** النص الذي حُفظت منه الكلمة، وفئة الخطأ وعدد تكراره.
- **جنس الكلمة:** الكلمات التي أُخطئ في جنسها، وزرّ يفتح جولة بها وحدها (`D.genusWrong` و`D.genusWrongGo` في `js/genus.js`).
- **القواعد:** بطاقة محرّك القواعد الموجودة (`D.gle.reviewCard`).
- **«ما أتقنته»:** قسم مطويّ للكلمات التي ابتعد موعد مراجعتها 3 أسابيع أو أكثر، والأخطاء المصحّحة. فتح الدرس لا يُحسب.
- **«تفاصيل ذاكرتي»:** قسم مطويّ يضم ما كان في الشاشة: الأرقام، وتوقّع 7 أيام، و«قد تنساها قريباً»، والتدرّب على الضعيفة، والاستخدام في محادثة.

**ما لم يتغيّر:**

- كل نوع يبقى في مفتاحه ومحرّكه: `dt_words_v1` و`dt_mistakes_v1` و`dt_genus_v1` والقواعد. لا مفتاح جديد، ولا ترحيل بيانات.
- جلسة المراجعة نفسها لم تتغيّر.
- «كلماتي» و«أخطائي» بقيتا تبويبين كما هما.

**الاختبارات:**

- `rv.mjs`، 11 من 11، بمعطيات مزروعة:
  - الفلاتر والأعداد.
  - المصدر.
  - جولة جنس الكلمات الخاطئة.
  - الزرّ الرئيسي يبدأ جلسة.
  - axe نظيف.
- `talk` و`stay` و`key` و`merge`: 37 من 37.
- `check-engine`: 0 خطأ.
- الشاشات الأربع عشرة: لا أخطاء JavaScript، ولا مخالفات axe.

**مفتوح:**

- عدد تبويب «مراجعة» وشارة «أراجع» في الشريط السفلي ما زالا يعدّان الكلمات والأخطاء فقط (5)، أما الرأس فيعدّ معها الجنس والقواعد (8).
- جولة الجنس تُفتح في شاشة «جنس الكلمة» تحت «أتعلّم».

## dt-v221: رقم واحد للمراجعة، وتقدّمي بلا «تابع» (P0: 0.2 و0.3)

- `D.reviewTotal` في `memory.js`: الكلمات والأخطاء المستحقّة، وكلمات الجنس الخاطئة، والقواعد المستحقّة. يستعمله الرأس والتبويب وشارة الشريط السفلي ومربّع «اليوم».
- `path.js summary`: رابط «إلى مساري ←» بدل زرّ «تابع».
- نُشر بموافقة عمار في 2026-12-24، وتحقّقت منه على الموقع.

## dt-v223: «أتعلّم» صفحة واحدة (P0: 0.4)

**ما تغيّر:**

- `learnHub` في `app.js`، وفيه أربعة أجزاء:
  - **رحلاتي:** بطاقتان بالحجم نفسه. مساري تعرض أين وصل المستخدم، و«من محتواك» تعرض ما يمكنه التعلّم منه.
  - **تدرّب:** تكلّم، ومهارات، وDTZ، والأفعال، وجنس الكلمة.
  - **مقترح لك:** سطر واحد يذكر سببه من هدف المستخدم.
  - **اعرف:** القواعد، والتعابير، والقصص.
- زرّ «كل الأقسام» في السطر العلوي صار اسمه «أتعلّم».
- الجولة صارت ثلاث خطوات، خطوة لكل مجموعة.

**ما بقي كما هو:**

- كل الشاشات.
- شارتا «يُحسب للوحدة» و«يحتاج مفتاح Gemini».
- لا بيانات جديدة.

**الاختبارات:**

- `lh.mjs`، 32 من 32، بالصيغتين المذكّرة والمؤنثة، وفي الوضعين الفاتح والداكن، وبعروض 320 و390 و1280:
  - البطاقات الإحدى عشرة تفتح كلها الشاشة الصحيحة.
  - بطاقتا الرحلتين متساويتان.
  - لا شيء أعرض من الشاشة.
  - axe نظيف.
- `talk` و`stay` و`key` و`merge` و`path-inside` و`skillmap`: 65 من 65.
- `check-engine`: 0 خطأ.
- الشاشات الـ17: لا أخطاء JavaScript، ولا مخالفات axe.
