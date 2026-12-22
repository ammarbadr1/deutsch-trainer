/* The database rules, tried as different people. Run through run.sh (needs the emulators). */
import test,{before,after,beforeEach} from 'node:test';
import fs from 'node:fs';
import {initializeTestEnvironment,assertFails as no,assertSucceeds as yes} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,getDocs,updateDoc,deleteDoc,writeBatch,collection,serverTimestamp as now,Timestamp,Bytes,setLogLevel} from 'firebase/firestore';
setLogLevel('silent');
let env;const T=Math.floor(Date.now()/1000);
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-rules',firestore:{rules:fs.readFileSync(new URL('../docs/firestore.rules',import.meta.url),'utf8'),host:'127.0.0.1',port:8080}})});
after(()=>env.cleanup());beforeEach(()=>env.clearFirestore());
const as=(u,x={})=>env.authenticatedContext(u,{email_verified:true,auth_time:T,firebase:{sign_in_provider:'password',identities:{}},...x}).firestore();
const anon=u=>as(u,{email_verified:false,firebase:{sign_in_provider:'anonymous',identities:{}}});
const out=()=>env.unauthenticatedContext().firestore();
const acc=(x={})=>({created:now(),validAfter:Timestamp.fromMillis((T-5)*1000),status:'active',consent:'2026-12',...x});
const open=(...us)=>Promise.all(us.map(u=>setDoc(doc(as(u),'accounts',u),acc())));
const state=(x={})=>({data:Bytes.fromUint8Array(new Uint8Array([1,2])),commits:['a'],updated:now(),...x});
const take=(f,u,n,x={})=>{const b=writeBatch(f);b.set(doc(f,'usernames',n),{uid:u,created:now()});b.set(doc(f,'profiles',u),{username:n,name:'N',created:now(),...x});return b.commit()};

test('an account is opened by its owner only, never by an anonymous sign-in',async()=>{
  await yes(setDoc(doc(as('a'),'accounts/a'),acc()));
  await no(setDoc(doc(as('b'),'accounts/c'),acc()));await no(setDoc(doc(anon('x'),'accounts/x'),acc()));await no(setDoc(doc(out(),'accounts/y'),acc()));
  await no(setDoc(doc(as('d'),'accounts/d'),acc({role:'admin'})));await no(setDoc(doc(as('d'),'accounts/d'),acc({status:'moderator'})));
});
test('nobody else reads an account, its progress or its devices',async()=>{
  await open('a','b');const A=as('a');
  await yes(setDoc(doc(A,'accounts/a/state/dt_words'),state()));await yes(setDoc(doc(A,'accounts/a/devices/abcdefghijklmnop'),{name:'Chrome',last:now()}));
  await yes(getDocs(collection(A,'accounts/a/devices')));
  for(const f of[as('b'),anon('b'),out()]){
    for(const p of['accounts/a','accounts/a/state/dt_words','accounts/a/devices/abcdefghijklmnop'])await no(getDoc(doc(f,p)));
    await no(getDocs(collection(f,'accounts/a/state')));await no(getDocs(collection(f,'accounts')));
    await no(setDoc(doc(f,'accounts/a/state/dt_words'),state()));await no(deleteDoc(doc(f,'accounts/a/state/dt_words')));await no(updateDoc(doc(f,'accounts/a'),{status:'deleting'}));
  }
});
test('progress documents: only the known shape and size',async()=>{
  await open('a');const A=as('a'),p=doc(A,'accounts/a/state/dt_words');
  await no(setDoc(p,state({data:'text'})));await no(setDoc(p,state({extra:1})));await no(setDoc(p,state({updated:Timestamp.now()})));
  await no(setDoc(p,state({commits:Array(21).fill('x')})));await no(setDoc(p,state({data:Bytes.fromUint8Array(new Uint8Array(950001))})));
  await no(setDoc(doc(A,'accounts/a/state/Something-else'),state()));await yes(setDoc(p,state({data:Bytes.fromUint8Array(new Uint8Array(900000))})));
});
test('signing out everywhere refuses older sign-ins at once',async()=>{
  await open('a');const A=as('a',{auth_time:T-3});await yes(setDoc(doc(A,'accounts/a/state/dt_words'),state()));
  await no(updateDoc(doc(A,'accounts/a'),{validAfter:Timestamp.fromMillis(0)}));
  await yes(updateDoc(doc(A,'accounts/a'),{validAfter:now()}));
  await no(getDoc(doc(A,'accounts/a/state/dt_words')));await no(updateDoc(doc(A,'accounts/a'),{validAfter:now()}));await yes(getDoc(doc(A,'accounts/a')));
  await yes(getDoc(doc(as('a',{auth_time:T+100}),'accounts/a/state/dt_words')));
});
test('usernames: one owner, own profile, verified address, valid form',async()=>{
  await open('a','b');const A=as('a'),B=as('b');
  await no(take(as('a',{email_verified:false}),'a','anna'));await yes(take(A,'a','anna'));
  await no(take(B,'b','anna'));await no(take(B,'a','bert'));
  for(const n of['ab','Anna','1abc','a b','admin','a'.repeat(21),'ännа'])await no(take(B,'b',n));
  await no(setDoc(doc(B,'usernames/bert'),{uid:'b',created:now()}));
  await no(setDoc(doc(B,'profiles/b'),{username:'anna',name:'x',created:now()}));
  await no(deleteDoc(doc(B,'usernames/anna')));await no(deleteDoc(doc(A,'usernames/anna')));
  await yes(getDoc(doc(B,'usernames/anna')));await no(getDoc(doc(anon('z'),'usernames/anna')));await no(getDocs(collection(B,'usernames')));await no(getDoc(doc(B,'profiles/a')));
});
test('a username is changed or released only together with the profile',async()=>{
  await open('a');const A=as('a');await take(A,'a','anna');const created=(await getDoc(doc(A,'profiles/a'))).data().created;
  let b=writeBatch(A);b.delete(doc(A,'usernames/anna'));b.set(doc(A,'usernames/anna2'),{uid:'a',created:now()});b.set(doc(A,'profiles/a'),{username:'anna2',name:'N',created});await yes(b.commit());
  await no(deleteDoc(doc(A,'profiles/a')));
  b=writeBatch(A);b.delete(doc(A,'usernames/anna2'));b.delete(doc(A,'profiles/a'));await yes(b.commit());await yes(deleteDoc(doc(A,'accounts/a')));
});
test('the community library and the reports work as before',async()=>{
  const X=anon('x'),l={kind:'read',key:'k',level:'A1',title:'t',data:'{}',uid:'x',v:1,created:now()};
  for(const c of['lessons','en_lessons','ar_lessons']){await yes(setDoc(doc(X,c,'1'),l));await yes(getDoc(doc(out(),c,'1')));await no(updateDoc(doc(X,c,'1'),{title:'z'}));await no(deleteDoc(doc(X,c,'1')));await no(setDoc(doc(X,c,'2'),{...l,uid:'y'}))}
  const{key,...link}=l;await yes(setDoc(doc(X,'links/1'),link));await yes(getDoc(doc(out(),'links/1')));await no(getDocs(collection(out(),'links')));
  await yes(setDoc(doc(X,'feedback/1'),{uid:'x',kind:'bug',text:'t',created:now()}));await no(getDoc(doc(X,'feedback/1')));await yes(getDoc(doc(as('H32BYwESd8X2Ta3M1IPYVmGpfWA3'),'feedback/1')));
  await yes(setDoc(doc(X,'reports/1'),{lesson:'1',uid:'x',reason:'r',created:now()}));await no(getDoc(doc(X,'reports/1')));await no(setDoc(doc(X,'anything/1'),{a:1}));
});
