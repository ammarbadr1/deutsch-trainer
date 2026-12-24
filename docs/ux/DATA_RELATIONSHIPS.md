# علاقات البيانات ومصادر الحقيقة — المرحلة B

لا مفتاح جديد ولا ترحيل في هذه المرحلة. كل كيان له مصدر حقيقة واحد، وبقية الشاشات تقرأ منه.

| الكيان | مصدر الحقيقة | المزامنة (`merge.js`) | من يكتب | من يقرأ |
| --- | --- | --- | --- | --- |
| الملف الشخصي ومستوى المسار | `dt_profile_v1` (`level`، `skillLv`) | مزامن | التعريف الأول، الاختبارات، الإعدادات | المسار، التمارين، مستوياتي |
| المسار | `dt_path_v1`، `dt_paths_v1` (الأرشيف) | مزامن | `path.js` | اليوم، أتعلّم، تقدّمي |
| الكلمات والتعابير | `dt_words_v1` (`kind: w/p`، `mem`، `src`) | مزامن | المعجم، الدروس، التعابير | المراجعة، كلماتي، التمييز في النصوص |
| مصادر الكلمات | `dt_srctexts_v1` | مزامن | `D.wordSource` | المراجعة، كلماتي |
| الأخطاء | `dt_mistakes_v1` (`cat`، `mem`، `mastered`) | مزامن | `D.addMistake` | المراجعة، أخطائي، drill، نقاط الضعف |
| الجنس | `dt_genus_v1` | مزامن | `genus.js` | الجنس، المراجعة |
| القواعد كمهارات | `dt_gram_v1` (محرّك القواعد) | مزامن | `gle-*.js` | الدرس، المراجعة |
| الكفاءة | `dt_comp_v1` | مزامن | `competency.js` | مستوياتي، القصص |
| النتائج | `dt_scores_v1` | مزامن | `D.addScore` | التكيّف، احتساب الخطوة، DTZ (سجلّي) |
| الأيام والنقاط | `dt_days_v1`، `dt_xp_v1` | مزامن | `D.act`، `D.gainXP` | اليوم، تقدّمي |
| الإعدادات | `dt_prefs_v1` (بعضها خاص بالجهاز: `DEVICE_PREFS`) | جزئي | كل الشاشات | كل الشاشات |
| المفتاح | `dt_key` | لا يغادر الجهاز | الإعدادات، ورقة المفتاح | كل طلب Gemini |

```mermaid
erDiagram
  UNIT ||--o{ LESSON : contains
  LESSON ||--o{ GRAMMAR_SKILL : teaches
  MISTAKE }o--|| CATEGORY : has
  CATEGORY ||--o{ LESSON : "CAT_LESSONS"
  MISTAKE }o--o| LESSON : "unit (proposed)"
  WORD }o--o| SOURCE_TEXT : "src"
  WORD ||--|| MEMORY_STATE : mem
  MISTAKE ||--|| MEMORY_STATE : mem
  SCORE }o--|| SKILL : skill
  SCORE }o--o| UNIT : "credits step"
  COMPETENCY ||--|{ SKILL : "dims"
```

**ما يُضاف في P2، اختيارياً، ومع اختبار دمج:**

- **`mistake.unit`:** الدرس الذي وقع فيه الخطأ. حقل جديد داخل مفتاح موجود، تقرؤه النسخ القديمة وتتجاهله.
- **`mistake.ev`:** آخر 5 إجابات في سياقات أخرى `{t, ok, ctx}`، لدليل التحسّن.

لا يُنشأ `LearningItem` كمفتاح مستقلّ. المحوّلات في `memory.js` تقدّم كل نوع للمراجعة من مفتاحه.
