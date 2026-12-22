/* nightly.mjs — the nightly job of the analytics project (docs/analytics.md): deletes what is older than 90 days, then writes the daily totals.
   Needs ANALYTICS_KEY (service account of the project). Runs in .github/workflows/analytics-nightly.yml. No packages.
   The log is public (the repository is): it shows only how many documents were handled, never a number about learners' behaviour. */
import crypto from 'node:crypto';import {pathToFileURL} from 'node:url';
import {loadEvents,totals,returned,versions,dayOf,addDays,isSmall,DAY} from './totals.mjs';
export const RAW_DAYS=90,TOTAL_DAYS=730,REDO=3; // kept: recorded events, totals. Worked out again every night: the last days, for batches that arrived late

const val=x=>x===null?{nullValue:null}:typeof x==='number'?{integerValue:String(x)}:x instanceof Date?{timestampValue:x.toISOString()}:{stringValue:String(x)};
const plain=d=>Object.fromEntries(Object.entries(d.fields||{}).map(([k,v])=>[k,v.integerValue!=null?+v.integerValue:v.timestampValue!=null?Date.parse(v.timestampValue):v.stringValue]));
const idOf=d=>d.name.split('/').pop();

export function database({project,token,host='https://firestore.googleapis.com'}){
  const base=`projects/${project}/databases/(default)/documents`;let reads=0,writes=0;
  const call=async(path,body)=>{for(let n=0;;n++){
    let r;try{r=await fetch(`${host}/v1/${path}`,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body&&JSON.stringify(body)})}catch(e){if(n<4){await new Promise(f=>setTimeout(f,500*2**n));continue}throw e}
    if(r.ok)return r.json();
    if((r.status===429||r.status>=500)&&n<4){await new Promise(f=>setTimeout(f,500*2**n));continue}
    if(r.status===404&&!body)return null;throw Error(`Firestore ${r.status} at ${path.replace(/[0-9a-f]{32}/g,'…').slice(0,120)}`)}};
  const query=async(parent,q)=>{const a=await call(`${base}${parent?'/'+parent:''}:runQuery`,{structuredQuery:q}),d=a.filter(x=>x.document).map(x=>x.document);reads+=Math.max(1,d.length);return d};
  const where=(f,op,v)=>({fieldFilter:{field:{fieldPath:f},op,value:val(v)}});
  return{
    count:()=>({reads,writes}),query,where,
    get:async p=>{reads++;const d=await call(`${base}/${p}`);return d&&plain(d)},
    /* every identifier, also those that have no document of their own yet */
    people:async()=>{const out=[];let t='';do{const r=await call(`${base}/u?pageSize=300&showMissing=true${t?'&pageToken='+encodeURIComponent(t):''}`);for(const d of(r&&r.documents)||[]){out.push([idOf(d),d.fields?plain(d):null]);reads++}t=r&&r.nextPageToken}while(t);return out},
    commit:async ws=>{for(let i=0;i<ws.length;i+=400){const part=ws.slice(i,i+400);await call(base+':commit',{writes:part});writes+=part.length}},
    set:(p,o)=>({update:{name:`${base}/${p}`,fields:Object.fromEntries(Object.entries(o).map(([k,v])=>[k,val(v)]))}}),
    del:p=>({delete:p.startsWith('projects/')?p:`${base}/${p}`})
  };
}
const each=async(xs,n,f)=>{const it=xs[Symbol.iterator]();await Promise.all(Array.from({length:n},async()=>{for(const x of it)await f(x)}))};

export async function nightly(db,EV,now=Date.now()){
  const today=dayOf(now),last=addDays(today,-1),state=await db.get('job/state');
  /* after nights without a run the missing days are worked out too */
  let from=addDays(last,1-REDO);if(state&&state.last&&addDays(state.last,1)<from)from=addDays(state.last,1);const oldest=addDays(today,-30);if(from<oldest)from=oldest;
  const days=[];for(let d=from;d<=last;d=addDays(d,1))days.push(d);
  const cutoff=new Date(now-RAW_DAYS*DAY),keepFrom=addDays(today,-RAW_DAYS);

  /* 1. deletion first: it is a promise, the totals are not */
  const all=await db.people(),people=new Map();let gone=0;
  await each(all,20,async([aid,doc])=>{
    const mem=doc&&doc.m?JSON.parse(doc.m):{},old=doc?Object.values(mem).some(x=>x.first<=addDays(keepFrom,1)):true;
    if(old)for(;;){const xs=await db.query(`u/${aid}`,{from:[{collectionId:'b'}],where:db.where('created','LESS_THAN',cutoff),limit:300});if(!xs.length)break;await db.commit(xs.map(x=>db.del(x.name)));gone+=xs.length;if(xs.length<300)break}
    people.set(aid,{doc,...mem});
  });
  const old=[];for(const q of[{f:'day',v:addDays(today,-TOTAL_DAYS)},{f:'small',v:keepFrom}])for(;;){const xs=await db.query('',{from:[{collectionId:'totals'}],where:db.where(q.f,'LESS_THAN',q.v),limit:300});if(!xs.length)break;await db.commit(xs.map(x=>db.del(x.name)));old.push(...xs)}

  /* 2. the events since the day before the first day worked out: a session may have begun before midnight */
  await each([...people],20,async([aid,p])=>{p.batches=(await db.query(`u/${aid}`,{from:[{collectionId:'b'}],where:db.where('day','GREATER_THAN_OR_EQUAL',addDays(from,-1))})).map(plain)});
  const t=totals(EV,people,days,{keepFrom});

  /* 3. write */
  const ws=[],put=(id,o)=>ws.push(db.set('totals/'+id,o)),at=new Date(now);
  for(const[k,r]of t.rows){const{env,cut,day,users,...d}=r;put(k,{env,cut,day,users,d:JSON.stringify(d),at,...(isSmall(cut,users)?{small:day}:{})})}
  const back=returned(t.people,addDays(last,-33),last);
  for(const env of['prod','test'])for(const cut of new Set([...Object.keys(back)].filter(k=>k.startsWith(env+'_')).map(k=>k.slice(5)))){
    const id=`${env}_${cut}_back`,o=await db.get('totals/'+id),m={...(o?JSON.parse(o.d):{}),...back[`${env}_${cut}`]};
    for(const d of Object.keys(m))if(d<addDays(today,-TOTAL_DAYS))delete m[d];put(id,{env,cut,d:JSON.stringify(m),at})}
  const V=versions(t.people);for(const env of['prod','test'])put(env+'_index',{env,last,d:JSON.stringify(V[env]),at});
  for(const[aid,m]of t.people){const doc=people.get(aid).doc,s=JSON.stringify(m);if(s==='{}'){if(doc)ws.push(db.del('u/'+aid))}else if(!doc||doc.m!==s)ws.push(db.set('u/'+aid,{m:s}))}
  ws.push(db.set('job/state',{last,at}));await db.commit(ws);
  return{days:days.length,batchesDeleted:gone,totalsDeleted:old.length,...db.count()};
}

async function token(key){
  const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url'),now=Math.floor(Date.now()/1000);
  const head=b64({alg:'RS256',typ:'JWT'})+'.'+b64({iss:key.client_email,scope:'https://www.googleapis.com/auth/datastore',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
  const t=await(await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:head+'.'+crypto.sign('RSA-SHA256',Buffer.from(head),key.private_key).toString('base64url')})})).json();
  if(!t.access_token)throw Error('Google refused the key: '+(t.error||''));return t.access_token;
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)(async()=>{
  let key;try{key=JSON.parse(process.env.ANALYTICS_KEY||'')}catch{throw Error('ANALYTICS_KEY is missing or is not the JSON file of a service account')}
  if(key.project_id!=='app-usage-6fea9')throw Error('ANALYTICS_KEY belongs to another project');
  const r=await nightly(database({project:key.project_id,token:await token(key)}),loadEvents());
  console.log(`Done: ${r.days} days worked out again, ${r.batchesDeleted} batches and ${r.totalsDeleted} totals deleted, ${r.reads} reads and ${r.writes} writes of the free 50,000 and 20,000.`);
})().catch(e=>{console.error(e.message);process.exit(1)});
