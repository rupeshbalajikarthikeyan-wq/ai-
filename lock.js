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
 function showLock(){
  if(document.getElementById('appLock'))return;
  const d=document.createElement('div');d.id='appLock';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Dragon AI is locked');
  d.innerHTML='<div class="lk-card">'
   +'<div class="lk-ring"><img src="dragon.jpg" alt=""></div>'
   +'<span class="lk-tag">SECURE ACCESS // DRAGON AI</span>'
   +'<h3>Dragon AI is locked</h3>'
   +'<p>Enter the password to continue.</p>'
   +'<input id="lockPass" type="password" placeholder="Password" autocomplete="off" aria-label="Password">'
   +'<button id="lockGo" type="button">Unlock</button>'
   +'<p id="lockMsg" class="lk-msg" role="alert"></p>'
   +'<div class="lk-foot">Dragon Core · Local Session</div></div>';
  document.body.appendChild(d);
  const card=d.querySelector('.lk-card'),input=d.querySelector('#lockPass'),msg=d.querySelector('#lockMsg');
  function tryUnlock(){
   if(input.value===pass()){sessionStorage.setItem(SK,'1');d.remove()}
   else{msg.textContent='Wrong password. Try again.';input.value='';input.focus();card.classList.remove('shake');void card.offsetWidth;card.classList.add('shake')}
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
