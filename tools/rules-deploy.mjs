/* rules-deploy.mjs — compares docs/firestore.rules with the rules that are live in Firebase, and publishes them with --deploy.
   Several tasks change this file. So nothing is replaced unless the live rules are a version this branch was built on:
   they must be the same as some version of docs/firestore.rules in the history of HEAD. Otherwise it stops and shows the difference.
   Needs FIREBASE_RULES_KEY (service account with the role «Firebase Rules Admin»); runs in .github/workflows/rules.yml. No packages. */
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import crypto from 'node:crypto';import {execFileSync,spawnSync} from 'node:child_process';import {pathToFileURL} from 'node:url';
/* docs/analytics.rules belongs to the second project (docs/analytics.md): name it as an argument. A key of the other project is refused. */
const PROJECT={'docs/firestore.rules':'deutsch-trainer-61b8e','docs/analytics.rules':'app-usage-6fea9'};
const FILE=process.argv.slice(2).find(a=>a in PROJECT)||'docs/firestore.rules',git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:1<<26});
export const norm=s=>String(s).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/[ \t]+$/gm,'').trim(); // pasting may change line ends and the edges
/* the commit whose version is live, or null */
export function known(live,versions){const l=norm(live);const v=versions.find(([,text])=>norm(text)===l);return v?v[0]:null}
/* what the console sets for a new database: everything is refused. Nothing is lost when it is replaced */
export const untouched=s=>{const a=norm(s).replace(/\/\/.*$/gm,'').match(/\ballow\b[^;]*;/g)||[];return a.length===1&&/^allow read, write: if false;$/.test(a[0])};
export const history=()=>git('log','--format=%h','HEAD','--',FILE).trim().split('\n').filter(Boolean).map(c=>{try{return[c,git('show',`${c}:${FILE}`)]}catch{return null}}).filter(Boolean);
const diff=(a,b)=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'rules-')),x=path.join(d,'live'),y=path.join(d,'repository');fs.writeFileSync(x,norm(a)+'\n');fs.writeFileSync(y,norm(b)+'\n');return spawnSync('diff',['-u',x,y],{encoding:'utf8'}).stdout};

async function main(){
  const deploy=process.argv.includes('--deploy');let key;
  try{key=JSON.parse(process.env.FIREBASE_RULES_KEY||'')}catch{throw Error('FIREBASE_RULES_KEY is missing or is not the JSON file of a service account')}
  for(const k of['client_email','private_key','project_id'])if(!key[k])throw Error('FIREBASE_RULES_KEY has no '+k);
  if(key.project_id!==PROJECT[FILE])throw Error(`the key is for ${key.project_id}, but ${FILE} belongs to ${PROJECT[FILE]}`);
  const b64=o=>Buffer.from(typeof o==='string'?o:JSON.stringify(o)).toString('base64url'),now=Math.floor(Date.now()/1000);
  const head=b64({alg:'RS256',typ:'JWT'})+'.'+b64({iss:key.client_email,scope:'https://www.googleapis.com/auth/firebase',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+600});
  const t=await(await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:head+'.'+crypto.sign('RSA-SHA256',Buffer.from(head),key.private_key).toString('base64url')})})).json();
  if(!t.access_token)throw Error('Google refused the key: '+(t.error||'')+' '+(t.error_description||''));
  const api=async(p,method='GET',body)=>{const r=await fetch('https://firebaserules.googleapis.com/v1/'+p,{method,headers:{Authorization:'Bearer '+t.access_token,'Content-Type':'application/json'},body:body&&JSON.stringify(body)}),j=await r.json();if(!r.ok)throw Error(`${method} ${p}: ${r.status} ${j.error&&j.error.message}`);return j};
  const P='projects/'+key.project_id,REL=P+'/releases/cloud.firestore';
  const read=async()=>{const rel=await api(REL),files=(await api(rel.rulesetName)).source.files;if(files.length!==1)throw Error('the live rules have '+files.length+' files');return{name:rel.rulesetName,at:rel.updateTime,text:files[0].content}};
  const mine=fs.readFileSync(FILE,'utf8'),live=await read();
  console.log(`live: ${live.name}, published ${live.at}`);
  if(norm(live.text)===norm(mine)){console.log('The live rules are the same as '+FILE+'. Nothing to do.');return}
  const from=known(live.text,history())||(untouched(live.text)?'(new database, everything closed)':null);console.log('\n--- live\n+++ this branch\n'+diff(live.text,mine));
  if(!from)throw Error('STOP: the live rules are not a version this branch was built on. Another task or a person changed them. Merge that change first; nothing was published.');
  console.log('The live rules are the version of commit '+from+', which this branch contains.');
  if(!deploy){console.log('Only checked, nothing was published.');return}
  const set=await api(P+'/rulesets','POST',{source:{files:[{name:'firestore.rules',content:mine}]}}); // refused here when they do not compile
  if((await read()).name!==live.name)throw Error('STOP: somebody published other rules just now. Run again.');
  await api(REL,'PATCH',{release:{name:REL,rulesetName:set.name}});
  const after=await read();if(after.name!==set.name||norm(after.text)!==norm(mine))throw Error('published, but the live rules read back differently');
  console.log(`Published: ${set.name}. To go back: release ${live.name}.`);
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href)main().catch(e=>{console.error(e.message);process.exit(1)});
