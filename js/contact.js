/* contact.js — «تواصل معنا»: a message to the owner of the apps, with an address for the answer (Ammar, 2026-12-22). It stands in
   for a telephone number in the publisher details, so it opens without an account, and directly with ?contact in the address.
   One collection for all apps, /contact: create-only, read by the owner in the Firebase console and by nobody through the app.
   Nothing of a message is kept on the device; when sending fails the text stays in the form. */
(()=>{
'use strict';
const D=window.DT,{$,h}=D;
async function send({email,name,text}){
  const c=D.shared.builtin,a=await D.shared.token(),id=Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10);
  const f={uid:a.uid,app:LANG.app.store,lang:D.lang?D.lang():'ar',email,text,...(name?{name}:{})};
  const r=await fetch(`https://firestore.googleapis.com/v1/projects/${c.projectId}/databases/(default)/documents:commit?key=${c.apiKey}`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+a.id},
    body:JSON.stringify({writes:[{update:{name:`projects/${c.projectId}/databases/(default)/documents/contact/${id}`,fields:Object.fromEntries(Object.entries(f).map(([k,v])=>[k,{stringValue:v}]))},currentDocument:{exists:false},updateTransforms:[{fieldPath:'created',setToServerValue:'REQUEST_TIME'}]}]})});
  if(!r.ok)throw new Error('contact '+r.status);
}
const field=(label,el)=>h('label',{class:'fld'},h('span',{text:label}),el);
function open(){
  const old=$('#contactsheet');if(old)old.remove();
  const close=()=>s.remove();
  const mail=h('input',{type:'email',dir:'ltr',autocomplete:'email',required:true,maxlength:'200',value:(D.acct&&D.acct.user()||{}).email||''}),name=h('input',{type:'text',dir:'auto',autocomplete:'name',maxlength:'80'}),
    text=h('textarea',{dir:'auto',rows:'5',required:true,maxlength:'3000'}),out=h('p',{class:'hint keymsg no',role:'alert'}),go=h('button',{class:'btn',type:'submit',text:'أرسلي الرسالة'});
  const body=h('div',{class:'sheet-in'},h('div',{class:'sheet-top'},h('h3',{id:'ct-h',tabindex:'-1',text:'تواصل معنا'}),h('button',{class:'mini',type:'button',text:'إغلاق',onclick:close})),
    h('form',{class:'acform',onsubmit:async e=>{e.preventDefault();if(go.disabled)return;
      const t=text.value.trim();if(!t){text.focus();return}
      go.disabled=true;out.className='hint keymsg ok';out.textContent='لحظة من فضلكِ…';
      try{await send({email:mail.value.trim(),name:name.value.trim(),text:t});
        body.replaceChildren(h('h3',{id:'ct-h',tabindex:'-1',text:'وصلت رسالتكِ'}),h('p',{class:'why',text:'شكراً لكِ. سنردّ على بريدكِ الإلكتروني.'}),h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:'تم',onclick:close})));$('#ct-h').focus()}
      catch(x){console.warn(x);out.className='hint keymsg no';out.textContent='تعذّر الإرسال. رسالتكِ ما زالت هنا: تحقّقي من الاتصال ثم حاولي مرة أخرى.';go.disabled=false}
      D.applyGender&&D.applyGender()}},
      field('بريدكِ الإلكتروني، للردّ عليكِ',mail),field('الاسم (اختياري)',name),field('الرسالة',text),
      h('p',{class:'hint',text:'نستعمل بريدكِ للردّ على هذه الرسالة فقط.'}),out,h('div',{class:'acts'},go)));
  const s=document.body.appendChild(h('div',{id:'contactsheet',class:'sheet',role:'dialog','aria-modal':'true','aria-labelledby':'ct-h',onclick:e=>{if(e.target===s&&!text.value.trim())close()}},body));
  D.applyGender&&D.applyGender();$('#ct-h').focus();
}
D.contact={open};
$('#contactBtn').addEventListener('click',open);
if(new URLSearchParams(location.search).has('contact'))open();
})();
