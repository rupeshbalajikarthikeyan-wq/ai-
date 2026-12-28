// Dragon AI - app lock. Shown AFTER the entry video finishes (or is skipped),
// on every fresh app launch. Settings in the full app can change the password
// or turn the lock off.
(function(){
 const EK='dragon_lock_enabled', PK='dragon_lock_password', SK='dragon_unlocked';
 function enabled(){const v=localStorage.getItem(EK);return v===null?true:v==='1'}
 function pass(){return localStorage.getItem(PK)||'dragon'}
 window.dragonLockEnabled=enabled;
 window.dragonLockGet=pass;
 window.dragonLockSet=function(on,newPass){localStorage.setItem(EK,on?'1':'0');if(typeof newPass==='string'&&newPass.trim())localStorage.setItem(PK,newPass.trim())};
 function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]))}
 function showLock(){
  if(document.getElementById('appLock'))return;
  const d=document.createElement('div');d.id='appLock';
  d.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#050b18;display:flex;align-items:center;justify-content:center;padding:20px;font:15px system-ui,Segoe UI,sans-serif';
  d.innerHTML='<div style="max-width:340px;width:100%;background:#0f1b30;border:1px solid #27374f;border-radius:16px;padding:28px;color:#eaf2ff;text-align:center">'
   +'<div style="font-size:40px;margin-bottom:6px">🔒</div><h3 style="margin:0 0 4px">Dragon AI is locked</h3>'
   +'<p style="color:#8aa0bd;margin:0 0 16px;font-size:13px">Enter the password to continue.</p>'
   +'<input id="lockPass" type="password" placeholder="Password" autocomplete="off" style="width:100%;box-sizing:border-box;padding:11px;border-radius:9px;border:1px solid #27374f;background:#0c1627;color:#fff;margin-bottom:12px;font-size:15px;text-align:center">'
   +'<button id="lockGo" style="width:100%;padding:11px;border:0;border-radius:9px;background:#54c8ff;color:#06203a;font-weight:700;cursor:pointer;font-size:15px">Unlock</button>'
   +'<p id="lockMsg" style="color:#ff9a9a;min-height:16px;font-size:13px;margin:10px 0 0"></p></div>';
  document.body.appendChild(d);
  const input=d.querySelector('#lockPass'),msg=d.querySelector('#lockMsg');
  function tryUnlock(){
   if(input.value===pass()){sessionStorage.setItem(SK,'1');d.remove()}
   else{msg.textContent='Wrong password. Try again.';input.value='';input.focus()}
  }
  d.querySelector('#lockGo').addEventListener('click',tryUnlock);
  input.addEventListener('keydown',e=>{if(e.key==='Enter')tryUnlock()});
  setTimeout(()=>input.focus(),50);
 }
 window.dragonLockShow=showLock;
 let started=false;
 function start(){
  if(started)return;started=true;
  if(!enabled()||sessionStorage.getItem(SK)==='1')return;
  let introOn=true;try{introOn=localStorage.getItem('dragon_intro')!=='0'}catch(e){}
  // Only the main page loads intro.js; wait for its "done" signal before asking for the password.
  if(window.__dragonIntroPresent&&introOn&&!window.dragonIntroFinished){
   let done=false;
   const go=()=>{if(done)return;done=true;clearTimeout(safety);showLock()};
   window.addEventListener('dragonIntroDone',go);
   const safety=setTimeout(go,25000); // never leave the password stuck if video/animation fails
  }else showLock();
 }
 window.dragonLockStart=start;
 // Wait for all deferred scripts (including intro.js) before deciding whether to show the lock.
 if(document.readyState==='complete')start();else document.addEventListener('DOMContentLoaded',start);
})();
