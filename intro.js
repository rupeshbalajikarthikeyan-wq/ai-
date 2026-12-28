// Dragon AI entry video: plays intro.mp4 full-screen BEFORE the App Lock password.
// Click / Esc / Enter / Space / Skip = skip.  If the browser blocks sound, it plays muted and shows a 🔊 button.
// If the video cannot play at all, the built-in animation (intro-fallback.js) is shown instead.
(function(){
 var KEY='dragon_intro';
 window.__dragonIntroPresent=true;
 function on(){try{return localStorage.getItem(KEY)!=='0'}catch(e){return true}}
 window.dragonIntroSet=function(v){try{localStorage.setItem(KEY,v?'1':'0')}catch(e){}var c=document.getElementById('introOn');if(c)c.checked=on()};
 document.addEventListener('DOMContentLoaded',function(){var c=document.getElementById('introOn');if(c)c.checked=on()});
 window.dragonIntroPlay=function(force){if(!force&&!on())return;play()};
 window.dragonIntroPlayReal=window.dragonIntroPlay;
 var running=false;
 function finish(){
  window.dragonIntroFinished=true;
  try{window.dispatchEvent(new Event('dragonIntroDone'))}catch(e){}
 }
 function btn(txt,pos){var b=document.createElement('button');b.type='button';b.textContent=txt;
  b.style.cssText='position:absolute;'+pos+';background:rgba(0,0,0,.45);color:#fff;border:1px solid rgba(255,255,255,.4);border-radius:999px;padding:9px 18px;font:14px system-ui,Segoe UI,sans-serif;cursor:pointer;z-index:2';return b}
 function play(){
  if(running)return;running=true;
  var sp=document.createElement('div');sp.id='introSplash';
  sp.style.cssText='position:fixed;inset:0;z-index:99999;background:#000;transition:opacity .6s ease;cursor:pointer';
  var v=document.createElement('video');v.setAttribute('playsinline','');v.playsInline=true;v.preload='auto';v.src='intro.mp4';
  function fit(){v.style.objectFit=(window.innerWidth/window.innerHeight)<1.3?'contain':'cover'}
  v.style.cssText='width:100%;height:100%;display:block;background:#000';fit();window.addEventListener('resize',fit);
  sp.appendChild(v);
  var skip=btn('Skip ▸','right:16px;bottom:16px'),snd=btn('🔊 Sound on','left:16px;bottom:16px');snd.style.display='none';
  sp.appendChild(skip);sp.appendChild(snd);(document.body||document.documentElement).appendChild(sp);
  var done=false,falling=false;
  function clean(){window.removeEventListener('resize',fit);document.removeEventListener('keydown',key);clearTimeout(stallTimer);clearTimeout(maxTimer)}
  function end(){
   if(done)return;done=true;clean();try{v.pause();v.removeAttribute('src');v.load()}catch(e){}
   sp.style.opacity='0';sp.style.pointerEvents='none';
   setTimeout(finish,220);
   setTimeout(function(){if(sp.parentNode)sp.parentNode.removeChild(sp);running=false},700);
  }
  function fallback(){
   if(done||falling)return;done=true;falling=true;clean();
   try{v.pause();v.removeAttribute('src');v.load()}catch(e){}
   if(sp.parentNode)sp.parentNode.removeChild(sp);
   window.__dragonIntroFallback=true;running=false;
   var s=document.createElement('script');s.src='intro-fallback.js';
   s.onload=function(){if(window.dragonIntroCanvas)window.dragonIntroCanvas();else finish()};
   s.onerror=finish;document.head.appendChild(s);
  }
  function key(e){if(e.key==='Escape'||e.key==='Enter'||e.key===' ')end()}
  document.addEventListener('keydown',key);sp.addEventListener('click',end);
  skip.addEventListener('click',function(e){e.stopPropagation();end()});
  snd.addEventListener('click',function(e){e.stopPropagation();v.muted=false;snd.style.display='none'});
  v.addEventListener('ended',end);
  v.addEventListener('error',fallback);
  v.muted=false;
  var pr;try{pr=v.play()}catch(e){}
  if(pr&&pr.catch)pr.catch(function(){            // sound blocked -> play muted + offer a sound button
   v.muted=true;snd.style.display='block';var p2;try{p2=v.play()}catch(e){fallback();return}
   if(p2&&p2.catch)p2.catch(fallback)});
  var stallTimer=setTimeout(function(){if(!done&&v.readyState<2&&v.currentTime===0)fallback()},8000);
  var maxTimer=setTimeout(function(){if(!done)end()},30000);
 }
 if(on()&&!window.__dragonIntroSkipAuto)play();
})();
