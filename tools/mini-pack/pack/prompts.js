/* tools/mini-pack — every prompt is a stand-in that says its own name; see lang.js */
(()=>{
'use strict';
const LANG=window.LANG;
for(const k of['TRANS_RULE','CORR_SCHEMA','BETTER_RULE','TRSCHEMA','GAP_RULE','HINT_RULE','LESSON_SCHEMA'])LANG[k]='['+k+']';
LANG.P=new Proxy({},{get:(_,k)=>{if(typeof k!=='string')return undefined;const f=x=>/^(male|any)Learner$/.test(k)?x:'[prompt '+k+']';f.toString=()=>'['+k+']';return f}});
})();
