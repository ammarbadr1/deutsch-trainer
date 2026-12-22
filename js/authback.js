/* authback.js — runs only in auth.html, the one page Google may send people back to (docs/accounts.md, «Google»).
   It keeps the answer for this tab, takes it out of the address and returns to the app that asked; js/account.js does the rest. */
(()=>{
'use strict';
let back='./';
try{
  const go=JSON.parse(sessionStorage.getItem('acct_go')||'null');
  if(go){sessionStorage.setItem('acct_back',location.href);
    const u=new URL(go.back,location.origin);if(u.origin===location.origin)back=u.href} // never another site
}catch{}
location.replace(back);
})();
