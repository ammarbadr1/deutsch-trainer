/* grammar-kit.js — the German app's texts for the short notation of the grammar lessons. The notation itself is explained in js/gle-kit.js.
   Texts of the lessons: 'Arabic|German|English'. */
GLE.kit(LANG.GRAM,{langs:['ar','de','en'],
 Q:{g:'أكملي الجملة.|Ergänze den Satz.|Complete the sentence.',m:'اختاري الجواب المناسب.|Wähle die passende Antwort.|Choose the right answer.',s:'أي جملة تناسب الموقف؟|Welcher Satz passt zur Situation?|Which sentence fits the situation?',o:'رتّبي الكلمات في جملة.|Bilde einen Satz.|Put the words in order.',f:'في الجملة خطأ واحد. اكتبيها صحيحة.|Im Satz ist ein Fehler. Schreib ihn richtig.|There is one mistake. Write the sentence correctly.',k:'كوّني جملة من هذه الكلمات.|Bilde einen Satz mit diesen Wörtern.|Make a sentence with these words.'},
 own:'يفحص التطبيق صيغة القاعدة فقط.|Geprüft wird nur die Form der Regel.|Only the form of the rule is checked.',
 cause:n=>({ar:`ربما تحتاج مهارة «${n.ar}» إلى تثبيت.`,de:`Vielleicht sitzt «${n.de}» noch nicht.`,en:`Maybe «${n.en||n.de}» needs more practice.`})
});
