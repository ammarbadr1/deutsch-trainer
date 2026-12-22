/* The database rules, tried as different people. Run through run.sh (needs the emulators). */
import test,{before,after,beforeEach} from 'node:test';
import fs from 'node:fs';
import {initializeTestEnvironment,assertFails as no,assertSucceeds as yes} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,getDocs,updateDoc,deleteDoc,deleteField,query,where,writeBatch,collection,serverTimestamp as now,Timestamp,Bytes,setLogLevel} from 'firebase/firestore';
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

/* ---------- profiles, following, blocking ---------- */
const ref=(f,p)=>doc(f,p),pair=(a,b)=>`${a}_${b}`,P=(from,to)=>({from,to,created:now()});
const person=async(u,x={},sec={})=>{await open(u);await take(as(u),u,'name_'+u,x);for(const[k,v]of Object.entries(sec))await setDoc(ref(as(u),`profiles/${u}/sections/${k}`),v)};
/* one counted action, the way js/social.js writes it */
const count=async(b,f,u,id)=>{const r=ref(f,`accounts/${u}/limits/social`),d=(await getDoc(r)).data();b.set(r,{start:d?d.start:now(),n:(d?d.n:0)+1,last:id,at:now()})};
const ask=async(u,to,c='requests',f=as(u))=>{const b=writeBatch(f),id=pair(u,to);b.set(ref(f,`${c}/${id}`),P(u,to));await count(b,f,u,id);return b.commit()};
const accept=(u,from,f=as(u))=>{const b=writeBatch(f),id=pair(from,u);b.set(ref(f,`follows/${id}`),P(from,u));b.delete(ref(f,`requests/${id}`));return b.commit()};
const block=(u,who,f=as(u))=>{const b=writeBatch(f);b.set(ref(f,`blocks/${pair(u,who)}`),P(u,who));for(const c of['follows','requests'])for(const id of[pair(u,who),pair(who,u)])b.delete(ref(f,`${c}/${id}`));return b.commit()};
const secs=(f,u,...vis)=>getDocs(query(collection(f,`profiles/${u}/sections`),where('vis','in',vis)));

test('a new profile is hidden: nobody opens it, not even by its exact name',async()=>{
  await person('a',{},{words:{vis:'everyone',dt:5}});await person('b');
  await no(getDoc(ref(as('b'),'profiles/a')));await no(getDoc(ref(as('b'),'profiles/a/sections/words')));await no(ask('b','a'));await no(ask('b','a','follows'));
});
test('each part of a profile has its own readers; guests, unverified and anonymous people see nothing',async()=>{
  await person('a',{find:true},{words:{vis:'everyone',dt:5},time:{vis:'followers',dt:60}});await person('b');await person('c');await ask('c','a');await accept('a','c');
  const B=as('b'),C=as('c');
  await yes(getDoc(ref(B,'profiles/a')));await yes(getDoc(ref(B,'profiles/a/sections/words')));await no(getDoc(ref(B,'profiles/a/sections/time')));await yes(getDoc(ref(C,'profiles/a/sections/time')));
  await yes(secs(B,'a','everyone'));await no(secs(B,'a','everyone','followers'));await no(getDocs(collection(B,'profiles/a/sections')));
  const r=await yes(secs(C,'a','everyone','followers'));if(r.size!==2)throw Error('size '+r.size);
  for(const f of[out(),anon('b'),as('b',{email_verified:false})])for(const p of['profiles/a','profiles/a/sections/words'])await no(getDoc(ref(f,p)));
  await updateDoc(ref(as('a'),'profiles/a/sections/words'),{vis:'followers'});await no(getDoc(ref(B,'profiles/a/sections/words')));
  await deleteDoc(ref(as('a'),'follows/c_a'));await no(getDoc(ref(C,'profiles/a/sections/time')));
  await no(getDocs(collection(B,'profiles')));
});
test('parts: only the owner writes them, only known shapes, never «only me»',async()=>{
  await person('a',{find:true});await person('b');const s=(k,v,u='a')=>setDoc(ref(as(u),`profiles/a/sections/${k}`),v);
  await no(s('words',{vis:'everyone',dt:1},'b'));await no(s('words',{vis:'me',dt:1}));await no(s('words',{vis:'everyone',dt:'x'}));await no(s('words',{vis:'everyone',dt:-1}));await no(s('words',{vis:'everyone',mail:'x'}));await no(s('email',{vis:'everyone',text:'x'}));
  await no(s('level',{vis:'everyone',dt:'Z9'}));await no(s('bio',{vis:'everyone',text:'x'.repeat(161)}));await no(s('streak',{vis:'everyone',dt:{n:1,day:'2026-12-22',x:1}}));
  await yes(s('level',{vis:'everyone',dt:'B1',en:'A2'}));await yes(s('bio',{vis:'followers',text:'hi'}));await yes(s('streak',{vis:'everyone',dt:{n:3,day:'2026-12-22'}}));await yes(updateDoc(ref(as('a'),'profiles/a/sections/level'),{en:deleteField()}));
});
test('following: only through a request, unless the profile is open; an approval cannot be forged',async()=>{
  await person('a',{find:true});await person('b');await person('c');await person('o',{find:true,open:true});
  await no(ask('b','a','follows'));await yes(ask('b','a'));await no(accept('b','b'));
  let B=as('b'),b=writeBatch(B);b.set(ref(B,'follows/b_a'),P('b','a'));b.delete(ref(B,'requests/b_a'));await no(b.commit());
  await no(getDoc(ref(as('c'),'requests/b_a')));await no(accept('c','b'));await no(accept('a','c'));await no(setDoc(ref(as('a'),'follows/b_a'),P('b','a')));
  await yes(getDoc(ref(as('a'),'profiles/b'))); // b is hidden, but asked a
  await yes(accept('a','b'));await no(getDoc(ref(as('c'),'follows/b_a')));await yes(ask('b','o','follows'));await no(ask('b','b','follows'));
  await yes(getDocs(query(collection(as('a'),'follows'),where('to','==','a'))));await no(getDocs(query(collection(as('c'),'follows'),where('to','==','a'))));await no(getDocs(collection(as('a'),'follows')));
  await yes(deleteDoc(ref(as('a'),'follows/b_a')));await yes(deleteDoc(ref(B,'follows/b_o')));await no(deleteDoc(ref(as('c'),'follows/b_o')));
  await no(setDoc(ref(as('c'),'requests/b_a'),P('b','a')));
});
test('blocking ends everything in both directions, and the blocked person cannot find out',async()=>{
  await person('a',{find:true},{words:{vis:'everyone',dt:5}});await person('b',{find:true});await ask('b','a');await accept('a','b');await ask('a','b');
  await no(setDoc(ref(as('a'),'blocks/a_b'),P('a','b'))); // only together with the end of the follows
  await yes(block('a','b'));const B=as('b');
  for(const p of['profiles/a','profiles/a/sections/words'])await no(getDoc(ref(B,p)));await no(getDoc(ref(as('a'),'profiles/b')));
  await no(ask('b','a'));await no(ask('a','b'));await no(accept('b','a'));
  await no(getDoc(ref(B,'blocks/a_b')));await no(getDocs(query(collection(B,'blocks'),where('to','==','b'))));await no(deleteDoc(ref(B,'blocks/a_b')));await no(setDoc(ref(B,'blocks/a_c'),P('a','c')));
  await yes(getDocs(query(collection(as('a'),'blocks'),where('from','==','a'))));await yes(deleteDoc(ref(as('a'),'blocks/a_b')));await yes(getDoc(ref(B,'profiles/a')));
});
test('a paused or stopped account disappears; a stopped one cannot free itself',async()=>{
  await person('a',{find:true},{words:{vis:'everyone',dt:5}});await person('b');const A=as('a'),acct=ref(A,'accounts/a');
  await yes(updateDoc(acct,{status:'paused'}));await no(getDoc(ref(as('b'),'profiles/a')));await no(secs(as('b'),'a','everyone'));await no(ask('b','a'));await yes(getDoc(ref(A,'profiles/a')));
  await yes(updateDoc(acct,{status:'active'}));await yes(getDoc(ref(as('b'),'profiles/a')));await no(updateDoc(acct,{status:'suspended'}));
  await env.withSecurityRulesDisabled(c=>updateDoc(doc(c.firestore(),'accounts/a'),{status:'suspended'}));
  await no(updateDoc(acct,{status:'active'}));await no(getDoc(ref(A,'profiles/b')));await no(ask('a','b'));await yes(updateDoc(acct,{status:'deleting'}));await no(updateDoc(acct,{status:'active'}));
});
test('requests and reports are counted: no way around the counter, and 40 are enough for a day',async()=>{
  await person('a',{find:true});await person('b');const B=as('b'),L=ref(B,'accounts/b/limits/social');
  await no(setDoc(ref(B,'requests/b_a'),P('b','a')));await yes(ask('b','a'));await deleteDoc(ref(B,'requests/b_a'));
  await no(setDoc(L,{start:now(),n:1,last:'x',at:now()}));await no(deleteDoc(L));await no(setDoc(L,{start:Timestamp.fromMillis(0),n:1,last:'x',at:now()}));
  await env.withSecurityRulesDisabled(c=>updateDoc(doc(c.firestore(),'accounts/b/limits/social'),{n:40}));await no(ask('b','a'));
  await env.withSecurityRulesDisabled(c=>updateDoc(doc(c.firestore(),'accounts/b/limits/social'),{start:Timestamp.fromMillis((T-90000)*1000)}));
  const b=writeBatch(B);b.set(ref(B,'requests/b_a'),P('b','a'));b.set(L,{start:now(),n:1,last:'b_a',at:now()});await yes(b.commit());
  const rep={from:'b',about:'a',username:'name_a',reason:'spam',text:'',created:now()},send=async(id,x)=>{const w=writeBatch(B);w.set(ref(B,'user_reports/'+id),{...rep,...x});await count(w,B,'b',id);return w.commit()};
  await yes(send('r1'));await no(send('r2',{from:'a'}));await no(send('r3',{reason:'x'}));await no(setDoc(ref(B,'user_reports/r4'),rep));
  for(const f of[as('a'),B])await no(getDoc(ref(f,'user_reports/r1')));await no(getDocs(collection(as('a'),'user_reports')));
});
