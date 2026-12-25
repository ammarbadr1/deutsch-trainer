/* js/gender.js: what addresses the learner becomes masculine, content words stay. Run: node --test tests/gender.test.mjs */
import fs from 'node:fs';import vm from 'node:vm';import test from 'node:test';import assert from 'node:assert';
const DT={S:{profile:{gender:'m'}},on(){}},box={window:{DT},document:{addEventListener(){}},MutationObserver:class{observe(){}},NodeFilter:{},LANG:{}};
try{vm.runInNewContext(fs.readFileSync(new URL('../js/gender.js',import.meta.url),'utf8'),box)}catch(e){if(!DT.masc)throw e}
const same=s=>assert.equal(DT.masc(s),s),turns=(a,b)=>assert.equal(DT.masc(a),b);
test('content words stay',()=>{['آرامي أو عبري','من هذا يا جدي؟','كان جدّي يعزف.','المهر على قدميه.','يجب أن أنهي المكالمة.','دُعي شاهدان.','لينا تُري صديقتها الشقّة.'].forEach(same)});
test('I and she are not «you»',()=>{['قرأتُ الجريدة.','توقّفت حركة القطارات.','توقّفتُ عن السلام.','لم يأتِ الباص.','ولم تأتِ نور أمس.','لم نأتِ عبثاً.'].forEach(same)});
test('the learner is still addressed as a man',()=>{turns('اختاري الإجابة الصحيحة','اختر الإجابة الصحيحة');turns('هل قرأتِ النص؟','هل قرأتَ النص؟');turns('ماذا كتبتِ؟','ماذا كتبتَ؟');turns('توقفتِ هنا','توقفتَ هنا');turns('هل أتيتِ؟','هل أتيتَ؟')});
