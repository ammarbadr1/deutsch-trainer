/* The rules of the analytics project. Run through analytics.sh (needs the emulator). */
import test,{before,after,beforeEach} from 'node:test';
import fs from 'node:fs';
import {initializeTestEnvironment,assertFails as no,assertSucceeds as yes} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,getDocs,updateDoc,deleteDoc,collection,collectionGroup,serverTimestamp as now,Timestamp,setLogLevel} from 'firebase/firestore';
setLogLevel('silent');
let env;const A='0123456789abcdef0123456789abcdef',S='0011223344556677',at=`u/${A}/b/${S}_1`;
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-analytics-rules',firestore:{rules:fs.readFileSync(new URL('../docs/analytics.rules',import.meta.url),'utf8'),host:'127.0.0.1',port:8080}})});
after(()=>env.cleanup());beforeEach(()=>env.clearFirestore());
const db=()=>env.unauthenticatedContext().firestore();
const batch=(x={})=>({sid:S,day:'2026-12-22',n:1,events:'[{"n":"session_start"}]',v:1,app:'dt',ver:'dt-v163',env:'prod',plat:'web',dev:'phone',lang:'ar',level:'A1',created:now(),...x});

test('a batch is written once and never changed',async()=>{const f=db();
  await yes(setDoc(doc(f,at),batch()));await no(setDoc(doc(f,at),batch({n:2})));await no(updateDoc(doc(f,at),{n:2}));
});
test('refused: other fields, wrong types, text, too much, another time',async()=>{const f=db();
  for(const x of[{email:'a@b.c'},{n:61},{n:'1'},{n:0},{events:'x'.repeat(20001)},{events:['a']},{app:'some words'},{level:'Ich bin'},{env:'live'},{created:Timestamp.fromMillis(1e12)},{day:'today'},{sid:'ffffffffffffffff'},{v:0}])await no(setDoc(doc(f,at),batch(x)));
  const {created,...without}=batch();await no(setDoc(doc(f,at),without));
  for(const p of[`u/short/b/${S}_1`,`u/${A}/b/x`,`u/${A}`,'other/x'])await no(setDoc(doc(f,p),batch()));
});
test('whoever has the number sees and deletes its data; nobody can look for numbers',async()=>{const f=db();
  await yes(setDoc(doc(f,at),batch()));await yes(getDocs(collection(f,`u/${A}/b`)));
  await no(getDocs(collection(f,'u')));await no(getDocs(collectionGroup(f,'b')));await no(getDoc(doc(f,'u/x/b/y')));
  await yes(deleteDoc(doc(f,at)));
});
test('the totals are for the owner only, and nobody writes them; what the job remembers goes with the data',async()=>{
  await env.withSecurityRulesDisabled(async c=>{await setDoc(doc(c.firestore(),'totals/x'),{d:'{}'});await setDoc(doc(c.firestore(),'u/'+A),{m:'{}'});await setDoc(doc(c.firestore(),'job/state'),{last:'x'})});
  const own=env.authenticatedContext('not-set-yet').firestore(),other=env.authenticatedContext('somebody').firestore();
  await yes(getDoc(doc(own,'totals/x')));await yes(getDocs(collection(own,'totals')));await no(setDoc(doc(own,'totals/x'),{}));await no(getDocs(collection(own,'u')));
  for(const f of[db(),other]){await no(getDoc(doc(f,'totals/x')));await no(getDocs(collection(f,'totals')));await no(getDoc(doc(f,'job/state')))}
  await no(setDoc(doc(db(),'u/'+A),{m:'x'}));await yes(deleteDoc(doc(db(),'u/'+A)));
});
