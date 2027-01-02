// ---- Voice input: shows real errors, and works in Brave too (records, then your AI provider turns it into text) ----
(function(){
const $$=id=>document.getElementById(id);let rec=null;
const say=t=>{try{typeof toast==='function'?toast(t):alert(t)}catch(e){}};
const fire=(type,d)=>{try{window.dispatchEvent(new CustomEvent('dragon-voice',{detail:Object.assign({type},d||{})}))}catch(e){}};
const btn=on=>{const b=$$('voiceBtn');if(b)b.textContent=on?'🔴':'🎙';fire(on?'listen-start':'listen-end')};
const MICBLOCK='The microphone is blocked. Click the microphone/lock icon in the address bar or window and allow it, and in Windows turn on Settings > Privacy & security > Microphone (and "Let desktop apps access your microphone").';
async function isBrave(){try{return !!(navigator.brave&&await navigator.brave.isBrave())}catch(e){return false}}
function send(t){t=String(t||'').trim();if(!t){say('I did not catch that. Please try again.');return}fire('listen-word',{text:t});const i=$$('chatInput');if(i)i.value=t;if(typeof sendChat==='function')sendChat()}
function viaBrowser(onFail){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return onFail('unsupported');
 const r=new SR();r.lang='en-IN';r.interimResults=false;r.maxAlternatives=1;let failed=false;
 r.onresult=ev=>send(ev.results[0][0].transcript);
 r.onerror=ev=>{failed=true;const c=ev.error;
  if(c==='no-speech'){say('I did not hear anything. Speak after the red dot appears.');btn(false);rec=null}
  else if(c==='not-allowed'){say(MICBLOCK);btn(false);rec=null}
  else if(c==='audio-capture'){say('No microphone was found.');btn(false);rec=null}
  else if(c==='aborted'){btn(false);rec=null}
  else onFail(c)}   // "network", "service-not-allowed" ... this browser has no speech service
 r.onend=()=>{if(!failed){btn(false);rec=null}};
 try{r.start();rec={stop(){try{r.stop()}catch(e){}}};btn(true)}catch(e){onFail('start')}}
async function viaRecorder(){
 let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}
 catch(e){say(e&&e.name==='NotFoundError'?'No microphone was found.':MICBLOCK);btn(false);rec=null;return}
 const mime=['audio/webm;codecs=opus','audio/webm','audio/ogg'].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m))||'';
 const mr=new MediaRecorder(stream,mime?{mimeType:mime}:undefined),chunks=[];
 const AC=window.AudioContext||window.webkitAudioContext,ac=new AC(),an=ac.createAnalyser();an.fftSize=1024;ac.createMediaStreamSource(stream).connect(an);
 const buf=new Uint8Array(an.fftSize);let spoke=false,quiet=0,timer;const t0=Date.now();
 const finish=()=>{clearInterval(timer);try{if(mr.state!=='inactive')mr.stop()}catch(e){}};
 timer=setInterval(()=>{an.getByteTimeDomainData(buf);let m=0;for(const v of buf)m=Math.max(m,Math.abs(v-128));
  if(m/128>0.06){spoke=true;quiet=0}else if(spoke)quiet+=100;
  if((spoke&&quiet>=1300)||Date.now()-t0>30000||(!spoke&&Date.now()-t0>7000))finish()},100);
 mr.ondataavailable=ev=>{if(ev.data&&ev.data.size)chunks.push(ev.data)};
 mr.onstop=async()=>{clearInterval(timer);stream.getTracks().forEach(t=>t.stop());try{ac.close()}catch(e){}btn(false);rec=null;
  if(!spoke){say('I did not hear anything. Speak after the red dot appears.');return}
  say('Understanding…');
  try{const r=await fetch('/api/transcribe',{method:'POST',body:new Blob(chunks,{type:mr.mimeType||'audio/webm'})});const d=await r.json();
   if(d.text)send(d.text);else say(d.error||'Could not understand the audio.')}
  catch(e){say('Could not reach the speech service. Check your internet.')}};
 mr.start();rec={stop:finish};btn(true)}
window.startDragonVoice=async function(){
 if(rec){rec.stop();return}            // press again to stop early
 btn(true);
 if(await isBrave()||!(window.SpeechRecognition||window.webkitSpeechRecognition))return viaRecorder();
 viaBrowser(()=>{rec=null;viaRecorder()});
};
})();

// Dragon AI API slots: one for IMAGES and one for 3D. Pollinations free + built-in 3D stay as they are; "My API" is the switchable upgrade.
(function(){
const $$=id=>document.getElementById(id);
const get=(k,d)=>{try{return Object.assign({},d,JSON.parse(localStorage.getItem(k)||'{}'))}catch(e){return Object.assign({},d)}};
const set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const PKMSG='That is a pk_ (app) key. Pollinations only accepts the SECRET key that starts with sk_. Create one at enter.pollinations.ai > Keys, then paste it here.';
const cleanKey=k=>String(k||'').replace(/[\s"']/g,'');
const IMG_PRESETS={
 tripo:{label:'Tripo (text-to-image, key starts with tsk_)',base:'https://openapi.tripo3d.ai/v3',model:'seedream_v5',note:'Use your Tripo API key (starts with tsk_). Tripo makes the picture on its server, so it takes about 10 to 60 seconds. It uses your Tripo credits.'},
 pollikey:{label:'Pollinations with a key (free sign-up)',base:'https://gen.pollinations.ai',model:'flux',note:'Go to enter.pollinations.ai > Keys and create a SECRET key (starts with sk_). A pk_ key does NOT work. Then press Test key. Premium models use Pollen credits.'},
 together:{label:'Together AI (has a free FLUX model)',base:'https://api.together.xyz/v1',model:'black-forest-labs/FLUX.1-schnell-Free',note:'Key from api.together.xyz. If the free model name has changed, copy the current free FLUX name from their model list.'},
 openai:{label:'Any OpenAI-compatible image API',base:'https://api.openai.com/v1',model:'gpt-image-1',note:'Works with OpenAI and any service that supports /images/generations. Fill in Base URL, key and model.'}};
const D3_PRESETS={
 tripo:{label:'Tripo (text-to-3D, key starts with tsk_)',model:'v3.1-20260211',note:'Use your Tripo API key (starts with tsk_). Makes a coloured 3D model in about 1 to 3 minutes and uses your Tripo credits. The same key can be used for images.'},
 pollinations:{label:'Pollinations 3D (same key as above)',model:'trellis-2',note:'Use the same SECRET key (sk_...) from enter.pollinations.ai. 3D uses Pollen credits; press Test key to see your balance. Takes 1 to 3 minutes.'},
 meshy:{label:'Meshy (free plan: about 100 credits a month)',model:'',note:'Key: meshy.ai > API settings. The free plan is small (only a few models a month). Takes 1 to 3 minutes.'}};
window.dragonSlots={IMG_PRESETS,D3_PRESETS,PKMSG,
 img:()=>get('dragon_img_cfg',{preset:'pollikey',base:'',key:'',model:''}),
 threeD:()=>get('dragon_3d_cfg',{preset:'pollinations',key:'',model:''}),
 imgEngine:()=>localStorage.getItem('dragon_img_engine')==='api'?'api':'polli',
 eng3d:()=>localStorage.getItem('dragon_3d_engine')==='api'?'api':'builtin',
 setImgEngine:e=>localStorage.setItem('dragon_img_engine',e),
 setEng3d:e=>localStorage.setItem('dragon_3d_engine',e)};

// ---- Tripo API v3 (text-to-image + text-to-3D). Docs: developers.tripo3d.com ----
const TRIPO_NET='Tripo blocks direct calls from a web page, and the Dragon helper is not running. Fix: close the ball (right-click > Quit), then start Dragon again with Dragon-Ball.vbs (make sure you replaced ball.ps1 with the new one). The helper only runs when Dragon is started from the ball.';
const TRIPO_OFFLINE='The Dragon helper is running, but it could not reach Tripo. Check your internet connection (or a firewall / VPN blocking openapi.tripo3d.ai) and try again.';
function tripoErr(status,j){const m=String((j&&(j.message||(j.error&&(j.error.message||j.error))||j.suggestion))||'').slice(0,160),code=j&&j.code!==undefined?j.code:'';
 const detail=' [Tripo said: HTTP '+status+(code!==''?', code '+code:'')+(m?', "'+m+'"':'')+']';
 if(status===402||/credit|balance|insufficient|quota/i.test(m))return 'Tripo says there are not enough credits on this account.'+detail;
 if(status===401||status===403)return 'Tripo did not accept this key. Check that the key is complete and was created for the same Tripo site (platform.tripo3d.ai = global, platform.tripo3d.com = China).'+detail;
 if(status===429)return 'Tripo rate limit reached. Wait a minute and try again.'+detail;
 return 'Tripo error '+status+detail}
window.dragonTripo={pollMs:2500,base:'',H:'http://127.0.0.1:17653',_h:null,_ht:0,
 // the helper is started by the ball (ball.ps1). It lets the page call Tripo, which browsers otherwise block (CORS).
 async hasHelper(){if(this._h===true)return true;if(this._h===false&&Date.now()-this._ht<8000)return false;
  try{const r=await fetch(this.H+'/ping');this._h=r.ok&&/dragon-helper/.test(await r.text())}catch(e){this._h=false}this._ht=Date.now();return this._h},
 async call(key,method,path,body){
  const viaHelper=await this.hasHelper();
  const list=viaHelper?[this.H+'/tripo/ai/v3',this.H+'/tripo/com/v3']:[this.base,'https://openapi.tripo3d.ai/v3','https://openapi.tripo3d.com/v3'];
  let net=false,rejected=null;
  for(const b of list.filter((x,i,a)=>x&&a.indexOf(x)===i)){let r;
   try{r=await fetch(b+path,{method,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})}catch(e){net=true;continue}
   let j={};try{j=await r.json()}catch(e){}
   if(viaHelper&&r.status===502&&j&&j.code===-1){net=true;continue}   // helper could not reach that Tripo server, try the other one
   if(r.status===401||r.status===403){rejected=rejected||new Error(tripoErr(r.status,j));continue}   // maybe the key belongs to the other Tripo region: try it
   if(!r.ok||(j.code!==undefined&&j.code!==0))throw new Error(tripoErr(r.status,j));
   this.base=b;return j.data||j}
  if(rejected)throw rejected;
  throw new Error(viaHelper?TRIPO_OFFLINE:TRIPO_NET)},
 // download a result file (image / .glb). Goes through the helper when it is running (the file server blocks pages too).
 async fetchFile(url){if(await this.hasHelper())return fetch(this.H+'/fetch?u='+encodeURIComponent(url));return fetch(url)},
 async wait(key,id,onp,limit){const t0=Date.now();
  while(Date.now()-t0<(limit||240000)){const d=await this.call(key,'GET','/tasks/'+encodeURIComponent(id));
   if(d.status==='success')return d;
   if(/failed|cancel|banned|expired/.test(String(d.status)))throw new Error('Tripo could not make that'+(d.error_msg?': '+String(d.error_msg).slice(0,120):'.'));
   if(onp)onp(Math.round(d.progress||0));await new Promise(r=>setTimeout(r,this.pollMs))}
  throw new Error('Tripo took too long. Try again.')},
 pick(o,keys){o=o||{};for(const k of keys){let v=o[k];if(v&&typeof v==='object')v=v.url;if(typeof v==='string'&&v)return v}return ''}};
const fill=(id,P)=>{const el=$$(id);if(el)el.innerHTML=Object.keys(P).map(k=>`<option value="${k}">${P[k].label}</option>`).join('')};
function showImg(){const c=window.dragonSlots.img(),P=IMG_PRESETS[c.preset]||IMG_PRESETS.pollikey;
 $$('slImgPreset').value=c.preset;$$('slImgKey').value=c.key||'';$$('slImgModel').value=c.model||P.model;$$('slImgBase').value=c.base||P.base;$$('slImgNote').textContent=P.note}
function show3d(){const c=window.dragonSlots.threeD(),P=D3_PRESETS[c.preset]||D3_PRESETS.pollinations;
 $$('sl3dPreset').value=c.preset;$$('sl3dKey').value=c.key||'';$$('sl3dModel').value=c.model||P.model;$$('sl3dNote').textContent=P.note;$$('sl3dModel').disabled=c.preset==='meshy'}
window.slImgChange=function(){const k=$$('slImgPreset').value,P=IMG_PRESETS[k];$$('slImgModel').value=P.model;$$('slImgBase').value=P.base;$$('slImgNote').textContent=P.note};
window.sl3dChange=function(){const k=$$('sl3dPreset').value,P=D3_PRESETS[k];$$('sl3dModel').value=P.model;$$('sl3dNote').textContent=P.note;$$('sl3dModel').disabled=k==='meshy'};
window.saveImgSlot=function(){const v={preset:$$('slImgPreset').value,key:cleanKey($$('slImgKey').value),model:$$('slImgModel').value.trim(),base:$$('slImgBase').value.trim()};
 if(!v.key){$$('slImgMsg').textContent='Paste your API key first.';return}
 if(v.preset==='pollikey'&&/^pk_/.test(v.key)){$$('slImgMsg').textContent='❌ '+PKMSG;return}
 if(v.preset==='tripo'&&!/^tsk_/.test(v.key)){$$('slImgMsg').textContent='❌ Tripo keys start with tsk_ . Copy the full key from platform.tripo3d.ai.';return}
 set('dragon_img_cfg',v);window.dragonSlots.setImgEngine('api');let note='';
 if(v.preset==='tripo'&&!window.dragonSlots.threeD().key){set('dragon_3d_cfg',{preset:'tripo',key:v.key,model:''});window.dragonSlots.setEng3d('api');show3d();window.render3dEngine&&render3dEngine();note=' The same key is now also set for 3D.'}
 $$('slImgMsg').textContent='✅ Saved. Create Image now uses your API.'+note+' Use the 🆓 Pollinations button on that page to switch back any time.';window.renderImgEngine&&renderImgEngine()};
window.removeImgSlot=function(){localStorage.removeItem('dragon_img_cfg');window.dragonSlots.setImgEngine('polli');showImg();$$('slImgMsg').textContent='Removed. Using free Pollinations.';window.renderImgEngine&&renderImgEngine()};
window.save3dSlot=function(){const v={preset:$$('sl3dPreset').value,key:cleanKey($$('sl3dKey').value),model:$$('sl3dModel').value.trim()};
 if(!v.key){$$('sl3dMsg').textContent='Paste your API key first.';return}
 if(v.preset==='pollinations'&&/^pk_/.test(v.key)){$$('sl3dMsg').textContent='❌ '+PKMSG;return}
 if(v.preset==='tripo'&&!/^tsk_/.test(v.key)){$$('sl3dMsg').textContent='❌ Tripo keys start with tsk_ . Copy the full key from platform.tripo3d.ai.';return}
 set('dragon_3d_cfg',v);window.dragonSlots.setEng3d('api');let note='';
 if(v.preset==='tripo'&&!window.dragonSlots.img().key){set('dragon_img_cfg',{preset:'tripo',key:v.key,model:'',base:''});window.dragonSlots.setImgEngine('api');showImg();window.renderImgEngine&&renderImgEngine();note=' The same key is now also set for images.'}
 $$('sl3dMsg').textContent='✅ Saved. The 3D Viewer now uses your API for objects.'+note+' Use the 🧩 Built-in button on that page to switch back any time.';window.render3dEngine&&render3dEngine()};
window.remove3dSlot=function(){localStorage.removeItem('dragon_3d_cfg');window.dragonSlots.setEng3d('builtin');show3d();$$('sl3dMsg').textContent='Removed. Using the built-in 3D.';window.render3dEngine&&render3dEngine()};
async function tripoCheck(key,msgEl){
 if(!/^tsk_/.test(key)){msgEl.textContent='❌ Tripo keys start with tsk_ .';return}
 msgEl.textContent='⏳ Checking the key…';
 try{const d=await window.dragonTripo.call(key,'GET','/account/balance');msgEl.textContent='✅ The Tripo key works. '+JSON.stringify(d).slice(0,90)}catch(e){msgEl.textContent='❌ '+e.message}}
async function balanceCheck(key,msgEl){
 if(/^pk_/.test(key)){msgEl.textContent='❌ '+PKMSG;return}
 msgEl.textContent='⏳ Checking the key…';
 try{const r=await fetch('https://gen.pollinations.ai/account/balance',{headers:{Authorization:'Bearer '+key}});
  if(r.ok){let t='';try{t=JSON.stringify(await r.json()).slice(0,90)}catch(e){}msgEl.textContent='✅ The key works. '+t}
  else if(r.status===401||r.status===403)msgEl.textContent='❌ Pollinations did not accept this key. Make sure it is the SECRET key (sk_...) and copied completely.';
  else msgEl.textContent='⚠️ Pollinations answered '+r.status+'. The key may still work; try creating one image.'}
 catch(e){msgEl.textContent='⚠️ The browser could not check this (blocked or offline). Try creating one image instead.'}}
window.testImgSlot=async function(){const k=cleanKey($$('slImgKey').value),p=$$('slImgPreset').value,m=$$('slImgMsg');
 if(!k){m.textContent='Paste your API key first.';return}
 if(p==='tripo')return tripoCheck(k,m);
 if(p==='pollikey')return balanceCheck(k,m);
 m.textContent='⏳ Checking the key…';const base=($$('slImgBase').value.trim()||IMG_PRESETS[p].base).replace(/\/+$/,'');
 try{const r=await fetch(base+'/models',{headers:{Authorization:'Bearer '+k}});m.textContent=r.ok?'✅ The key works.':(r.status===401||r.status===403?'❌ This service did not accept the key.':'⚠️ The service answered '+r.status+'. Try creating one image.')}
 catch(e){m.textContent='⚠️ The browser could not check this. Try creating one image instead.'}};
window.test3dSlot=async function(){const k=cleanKey($$('sl3dKey').value),p=$$('sl3dPreset').value,m=$$('sl3dMsg');
 if(!k){m.textContent='Paste your API key first.';return}
 if(p==='tripo')return tripoCheck(k,m);
 if(p==='pollinations')return balanceCheck(k,m);
 m.textContent='Meshy has no quick check here. Save the key and press ✨ Build with AI in the 3D Viewer.'};
document.addEventListener('DOMContentLoaded',()=>{if(!$$('slImgPreset'))return;fill('slImgPreset',IMG_PRESETS);fill('sl3dPreset',D3_PRESETS);showImg();show3d()});
})();

// Dragon AI extras: image creation page and table creation page.
(function(){
const $$=id=>document.getElementById(id);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const STYLES={'None':'','Realistic':'realistic photo, natural lighting, highly detailed','Anime':'anime style, vibrant colours, clean lines','3D render':'3D render, octane render, soft studio lighting','Watercolor':'watercolor painting, soft washes, paper texture','Pixel art':'pixel art, 16-bit, retro game style','Logo':'minimal vector logo, flat design, white background','Cartoon':'cartoon illustration, bold outlines, bright colours','Cinematic':'cinematic, dramatic lighting, film still, ultra detailed'};
let style='None';
window.dragonImageUrl=function(p,o){o=o||{};const w=o.w||1024,h=o.h||1024,seed=o.seed||Math.floor(Math.random()*1e9),model=o.model||'flux';
 const q=encodeURIComponent(p).replace(/[!'()*_]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
 return `https://image.pollinations.ai/prompt/${q}?width=${w}&height=${h}&seed=${seed}&model=${model}&enhance=false&nologo=true&private=true`};
const gal=()=>{try{return JSON.parse(localStorage.getItem('dragon_gallery')||'[]')}catch(e){return[]}};
const saveGal=g=>{g=g.slice(0,30);while(g.length){try{localStorage.setItem('dragon_gallery',JSON.stringify(g));return}catch(e){g.pop()}}try{localStorage.removeItem('dragon_gallery')}catch(e){}};
const imgSrc=x=>x.keyed?x.url+(x.url.includes('?')?'&':'?')+'key='+encodeURIComponent(window.dragonSlots.img().key||''):x.url;
function styleChips(){const b=$$('igStyles');if(!b)return;b.innerHTML=Object.keys(STYLES).map(k=>`<button class="${k===style?'on':''}" onclick="igStyle('${k}')">${k}</button>`).join('')}
window.igStyle=k=>{style=k;styleChips()};
function renderGal(){const g=gal(),box=$$('igGallery');if(!box)return;
 box.innerHTML=g.length?g.map((x,i)=>`<div class="gcard"><a href="${E(imgSrc(x))}" target="_blank" rel="noopener"><img src="${E(imgSrc(x))}" alt="${E(x.prompt)}" loading="lazy" onerror="this.replaceWith(dragonImgErr())"></a><div class="gp">${E(x.prompt.slice(0,110))}</div><div class="ga"><button class="mini" onclick="igSave(${i})">⬇ Save</button><button class="mini" onclick="igVariation(${i})">🔄 New</button><button class="mini" onclick="igReuse(${i})">✏️ Edit</button><button class="mini" onclick="igDel(${i})">🗑</button></div></div>`).join(''):'<div class="empty">Your images will appear here.</div>'}
function loadImg(url,ms){return new Promise((res,rej)=>{const im=new Image();const t=setTimeout(()=>{im.src='';rej(new Error('timeout'))},ms);im.onload=()=>{clearTimeout(t);res()};im.onerror=()=>{clearTimeout(t);rej(new Error('error'))};im.src=url})}
function shrink(src,max,q){return new Promise(res=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{try{const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',q))}catch(e){res(src)}};im.onerror=()=>res(src);im.src=src})}
async function shrinkBlob(blob,max,q){const u=URL.createObjectURL(blob);try{return await shrink(u,max,q)}finally{URL.revokeObjectURL(u)}}
async function errText(r,key){let m='';try{const j=await r.json();m=(j.error&&(j.error.message||j.error))||j.message||''}catch(e){}
 if(r.status===401||r.status===403)return /^pk_/.test(key||'')?window.dragonSlots.PKMSG:'The API key was not accepted. For Pollinations use the SECRET key (sk_...). Check it in Settings > Image API.';
 if(r.status===402)return 'No credits left on this key.';if(r.status===429)return 'Rate limit reached. Wait a minute and try again.';
 return 'API error '+r.status+(m?': '+String(m).slice(0,160):'')}
const NETERR='The browser blocked this API or you are offline. Try the "Pollinations with a key" option, or switch back to free Pollinations.';
async function apiImage(prompt,w,h,onp){
 const S=window.dragonSlots,c=S.img(),P=S.IMG_PRESETS[c.preset]||{},base=(c.base||P.base||'').replace(/\/+$/,''),model=c.model||P.model||'';
 if(!c.key)throw new Error('No API key saved. Open Settings > Image API.');
 if(c.preset==='tripo'){const T=window.dragonTripo;if(c.base&&/^https?:/.test(c.base))T.base=c.base.replace(/\/+$/,'');
  const id=(await T.call(c.key,'POST','/generation/text-to-image',{prompt,model:model||'seedream_v5'})).task_id;
  if(!id)throw new Error('Tripo did not return a task id.');
  const d=await T.wait(c.key,id,p=>onp&&onp(p),200000);
  const u=T.pick(d.output,['generated_image_url','image','image_url','rendered_image_url']);if(!u)throw new Error('Tripo finished but returned no image.');
  try{const r=await T.fetchFile(u);if(r.ok)return{url:await shrinkBlob(await r.blob(),1280,.9)}}catch(e){}
  return{url:await shrink(u,1280,.9)}}
 if(c.preset==='pollikey'){
  const url=`${base}/image/${encodeURIComponent(prompt)}?model=${encodeURIComponent(model)}&width=${w}&height=${h}&seed=${Math.floor(Math.random()*1e9)}`;
  let r;try{r=await fetch(url,{headers:{Authorization:'Bearer '+c.key}})}
  catch(e){await loadImg(url+'&key='+encodeURIComponent(c.key),120000).catch(()=>{throw new Error(NETERR)});return{url,keyed:true}}   // browser would not let us read it, but the picture tag can still show it
  if(!r.ok)throw new Error(await errText(r,c.key));
  return{url:await shrinkBlob(await r.blob(),1280,.9)}}
 const body={model,prompt,n:1};
 if(c.preset==='together'){body.width=w;body.height=h;body.steps=4;body.response_format='base64'}else body.size=w+'x'+h;
 const post=()=>fetch(base+'/images/generations',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+c.key},body:JSON.stringify(body)});
 let r;try{r=await post();if(!r.ok&&r.status===400&&body.size){delete body.size;r=await post()}}catch(e){throw new Error(NETERR)}
 if(!r.ok)throw new Error(await errText(r,c.key));
 const j=await r.json(),d=j.data&&j.data[0];if(!d)throw new Error('The API returned no image.');
 if(d.b64_json)return{url:await shrink('data:image/png;base64,'+d.b64_json,1280,.9)};
 if(d.url)return{url:await shrink(d.url,1280,.9)};
 throw new Error('The API returned no image.')}
// free Pollinations (default): best quality first (Flux, your prompt unchanged), then the faster model if busy
async function make(full,size,shown){const [w,h]=size.split('x').map(Number);const msg=$$('igMsg');const seed=Math.floor(Math.random()*1e9);
 if(window.dragonSlots.imgEngine()==='api'){
  msg.textContent='⏳ Creating with your API… (10–60 seconds)';
  try{const r=await apiImage(full,w,h,p=>{msg.textContent='⏳ Creating with your API… '+p+'%'});const g=gal();g.unshift({prompt:shown,full,size,url:r.url,keyed:!!r.keyed});saveGal(g);renderGal();msg.textContent='✅ Done! (your API)';return true}
  catch(e){msg.textContent='❌ '+(e.message||e)+'  You can switch to 🆓 Pollinations with the buttons above.';return false}}
 msg.textContent='⏳ Creating your image in high quality… (can take 10–60 seconds)';
 for(const model of ['flux','turbo']){const url=window.dragonImageUrl(full,{w,h,seed,model});
  try{await loadImg(url,model==='flux'?80000:45000);const g=gal();g.unshift({prompt:shown,full,size,url});saveGal(g);renderGal();msg.textContent='✅ Done!';return true}
  catch(e){if(model==='flux')msg.textContent='⏳ Busy… trying the faster model'}}
 msg.textContent='❌ The image service is busy or offline. Try again in a moment.';return false}
function renderImgEngine(){const b=$$('igEngine');if(!b)return;const S=window.dragonSlots,e=S.imgEngine(),c=S.img(),P=S.IMG_PRESETS[c.preset]||{},nm=String(c.model||P.model||'').split('/').pop().slice(0,26);
 b.innerHTML=`<button class="${e==='polli'?'on':''}" onclick="igEngine('polli')">🆓 Pollinations (free)</button><button class="${e==='api'?'on':''}" onclick="igEngine('api')">☁ My API${c.key?' — '+E(nm):' (not set)'}</button>`}
window.renderImgEngine=renderImgEngine;
window.igEngine=function(e){const S=window.dragonSlots;
 if(e==='api'&&!S.img().key){$$('igMsg').textContent='Add your image API key in Settings > Image API first.';if(window.go)go('settings');return}
 S.setImgEngine(e);renderImgEngine();$$('igMsg').textContent=e==='api'?'☁ Using your API.':'🆓 Using free Pollinations.'};
window.igGenerate=async function(){const p=$$('igPrompt').value.trim();if(!p){$$('igMsg').textContent='Describe the image first.';return}
 let en=p;
 if(/[^\x00-\x7F]/.test(p)){$$('igMsg').textContent='⏳ Translating your words to English…';
  try{const d=await ask('Translate this image description into English. Keep EVERY detail and the exact meaning. Do not add, remove or improve anything. Output ONLY the translation:\n'+p,'Translate faithfully. Output only the translation.');
   if(d.content)en=d.content.replace(/^["'\s]+|["'\s]+$/g,'')||p}catch(e){}}
 const full=en+(STYLES[style]?', '+STYLES[style]:'');await make(full,$$('igSize').value,p)};
window.igVariation=async function(i){const x=gal()[i];if(x)await make(x.full,x.size||'1024x1024',x.prompt)};
window.igReuse=i=>{const x=gal()[i];if(x){$$('igPrompt').value=x.prompt;$$('igPrompt').focus()}};
window.igDel=i=>{const g=gal();g.splice(i,1);saveGal(g);renderGal()};
window.igClear=()=>{if(confirm('Remove all saved images from this list?')){saveGal([]);renderGal()}};
window.igSave=async function(i){const x=gal()[i];if(!x)return;try{const r=await fetch(imgSrc(x));const b=await r.blob();const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download='dragon-image.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}catch(e){window.open(imgSrc(x),'_blank')}};
async function ask(content,extraSystem){const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content}],noTools:true,bare:true,extraSystem})});return r.json()}
window.igImprove=async function(){const p=$$('igPrompt').value.trim();if(!p){$$('igMsg').textContent='Type a rough idea first.';return}
 $$('igMsg').textContent='✨ Improving…';const d=await ask('Rewrite this as one vivid, detailed English image-generation prompt (max 60 words). Output ONLY the prompt, no quotes:\n'+p,'Output only what was asked.');
 if(d.content){$$('igPrompt').value=d.content.replace(/^["']|["']$/g,'').trim();$$('igMsg').textContent='✅ Prompt improved.'}else $$('igMsg').textContent='❌ '+(d.error||'Failed');};
// ---- tables ----
let lastTable='';
window.tbGenerate=async function(){const p=$$('tbPrompt').value.trim();if(!p){$$('tbMsg').textContent='Describe the table first.';return}
 $$('tbMsg').textContent='⏳ Creating table…';$$('tbOut').innerHTML='';
 const d=await ask('Create a table for: '+p,'For this request output ONLY a markdown table (header row, separator row, data rows). No text before or after it. Keep cells short.');
 if(d.content){lastTable=d.content;$$('tbOut').innerHTML=window.dragonFormat(d.content);$$('tbMsg').textContent=/\|\s*:?-{2,}/.test(d.content)?'✅ Done. Use Copy / CSV / Excel under the table.':'Dragon replied with text, not a table. Try describing the columns.'}else $$('tbMsg').textContent='❌ '+(d.error||'Failed')};
window.tbNote=async function(){if(!lastTable){$$('tbMsg').textContent='Create a table first.';return}
 await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:`Save a note. Title: Table - ${$$('tbPrompt').value.trim().slice(0,40)}. Content: ${lastTable}`}]})});
 if(window.refreshDashboard)refreshDashboard();$$('tbMsg').textContent='✅ Saved in Notes.'};
window.tbChat=function(){if(!lastTable)return;go('chat');$$('chatInput').value='Here is a table I made. Please improve it:\n'+lastTable;$$('chatInput').focus()};
document.addEventListener('DOMContentLoaded',()=>{styleChips();renderGal();renderImgEngine()});
styleChips();renderGal();renderImgEngine();
})();

// ---- timers & stopwatch ----
(function(){
const $$=id=>document.getElementById(id);const TK='dragon_timers';
const tl=()=>{try{return JSON.parse(localStorage.getItem(TK)||'[]')}catch(e){return[]}};
const ts=t=>{try{localStorage.setItem(TK,JSON.stringify(t.slice(-30)))}catch(e){}};
const fmt=s=>{s=Math.max(0,Math.ceil(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':':'')+String(m).padStart(2,'0')+':'+String(x).padStart(2,'0')};
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
let ac=null,ringTimer=null;
function beep(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=880;g.gain.value=.25;o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+.25)}catch(e){}}
function stopAlarm(){clearInterval(ringTimer);ringTimer=null;const a=$$('alarmBox');if(a)a.remove();if(window.DragonVoice)DragonVoice.stop();else window.speechSynthesis&&speechSynthesis.cancel()}
window.dragonStopAlarm=stopAlarm;
function ring(label){stopAlarm();let n=0;ringTimer=setInterval(()=>{beep();if(++n>24)stopAlarm()},600);
 const a=document.createElement('div');a.id='alarmBox';a.innerHTML=`<div class="alarm-in"><div class="alarm-ic">⏰</div><h3>Time is up!</h3><p>${E(label)}</p><button onclick="dragonStopAlarm()">Stop</button></div>`;document.body.appendChild(a);
 try{if('Notification'in window&&Notification.permission==='granted')new Notification('Dragon AI timer',{body:label+' finished'})}catch(e){}
 try{if(typeof speakDragon==='function')speakDragon('Time is up. '+label);else if('speechSynthesis'in window){const u=new SpeechSynthesisUtterance('Time is up. '+label);u.lang='en-IN';speechSynthesis.speak(u)}}catch(e){}}
function askNotify(){try{if('Notification'in window&&Notification.permission==='default')Notification.requestPermission()}catch(e){}}
window.dragonTimers={
 add(a){const sec=Math.round((Number(a.minutes)||0)*60+(Number(a.seconds)||0));if(!(sec>=1&&sec<=86400))return{success:false,error:'Give a time between 1 second and 24 hours'};
  const t=tl();const it={id:'tm_'+Date.now().toString(36)+Math.random().toString(36).slice(2,4),label:String(a.label||'Timer').slice(0,60),end:Date.now()+sec*1000,total:sec,done:false};t.push(it);ts(t);askNotify();draw();
  return{success:true,item:{id:it.id,label:it.label,seconds:sec,rings_at:new Date(it.end).toLocaleTimeString('en-IN')}}},
 list(){const n=Date.now();return{items:tl().map(x=>({id:x.id,label:x.label,status:x.done?'finished':'running',remaining:x.done?'0:00':fmt((x.end-n)/1000)}))}},
 cancel(id){const t=tl(),b=t.length;ts(t.filter(x=>x.id!==id));draw();return{success:tl().length<b}},
 clear(){const b=tl().length;ts([]);draw();return{success:true,removed:b}}
};
window.tmStart=function(){const m=Number($$('tmMin').value)||0,s=Number($$('tmSec').value)||0;const r=window.dragonTimers.add({minutes:m,seconds:s,label:$$('tmLabel').value.trim()||'Timer'});if(!r.success)toast(r.error)};
window.tmPreset=function(m){$$('tmMin').value=m;$$('tmSec').value=0;$$('tmLabel').value=m===25?'Pomodoro focus':m+' min timer';tmStart()};
window.tmCancel=id=>window.dragonTimers.cancel(id);
window.tmClearDone=()=>{ts(tl().filter(x=>!x.done));draw()};
function draw(){const box=$$('tmList');if(!box)return;const n=Date.now(),t=tl();
 const run=t.filter(x=>!x.done);
 const big=$$('tmBig');if(big)big.textContent=run.length?fmt(Math.min(...run.map(x=>(x.end-n)/1000))):'00:00';
 box.innerHTML=t.length?t.slice().reverse().map(x=>{const left=(x.end-n)/1000,pct=x.done?100:Math.min(100,Math.max(0,100-left/x.total*100));
  return `<div class="listitem tm-item"><div style="flex:1"><b class="${x.done?'done':''}">${E(x.label)}</b><br><small>${x.done?'✅ Finished':'⏳ '+fmt(left)+' left'} · ${fmt(x.total)} total</small><div class="bar"><i style="width:${pct}%"></i></div></div><button class="ghost" onclick="tmCancel('${x.id}')">${x.done?'Remove':'Cancel'}</button></div>`}).join(''):'<div class="empty">No timers. Start one above, or tell Dragon: "set a 10 minute timer for maths".</div>'}
// Optimized for low CPU: check once per second, skip DOM redraws when hidden or unchanged.
let lastTimerSec=-1;
setInterval(()=>{
 const t=tl(),n=Date.now();let ch=false;
 for(const x of t){if(!x.done&&x.end<=n){x.done=true;ch=true;if(n-x.end<15000)ring(x.label);else toast('Timer finished while closed: '+x.label)}}
 if(ch)ts(t);
 if(document.hidden)return;
 const sec=Math.floor(n/1000);
 if(ch||sec!==lastTimerSec){lastTimerSec=sec;draw()}
},1000);
// stopwatch
const SW='dragon_sw';const sg=()=>{try{return JSON.parse(localStorage.getItem(SW)||'{"run":false,"base":0,"start":0,"laps":[]}')}catch(e){return{run:false,base:0,start:0,laps:[]}}};
const ss=o=>{try{localStorage.setItem(SW,JSON.stringify(o))}catch(e){}};
const cur=o=>o.base+(o.run?Date.now()-o.start:0);
const fms=ms=>{const s=ms/1000,m=Math.floor(s/60),x=Math.floor(s%60),c=Math.floor(ms%1000/10);return String(m).padStart(2,'0')+':'+String(x).padStart(2,'0')+'.'+String(c).padStart(2,'0')};
let swRunning=sg().run,swLapSig='';
window.dragonStopwatch=function(a){const o=sg();a=String(a||'status').toLowerCase();
 if(a==='start'&&!o.run){o.run=true;o.start=Date.now()}
 else if(a==='stop'&&o.run){o.base=cur(o);o.run=false}
 else if(a==='reset'){o.run=false;o.base=0;o.laps=[]}
 else if(a==='lap'&&o.run){o.laps.push(cur(o))}
 swRunning=o.run;ss(o);swDraw();return{success:true,running:o.run,elapsed:fms(cur(o)),laps:o.laps.map(fms)}};
function swDraw(){const o=sg(),d=$$('swBig');if(!d)return;d.textContent=fms(cur(o));const b=$$('swBtn');if(b)b.textContent=o.run?'⏸ Stop':'▶ Start';
 const box=$$('swLaps');if(box){const sig=o.laps.join('|');if(sig!==swLapSig){swLapSig=sig;box.innerHTML=o.laps.map((l,i)=>`<div class="listitem"><b>Lap ${i+1}</b><span>${fms(l)}</span></div>`).reverse().join('')}}}
window.swToggle=()=>dragonStopwatch(swRunning?'stop':'start');
// 10 fps only while actually running and the tab is visible (was 20 fps unconditionally).
setInterval(()=>{if(swRunning&&!document.hidden)swDraw()},100);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastTimerSec=-1;draw();swDraw()}});
document.addEventListener('DOMContentLoaded',()=>{
 const p=$$('tmPresets');if(p)p.innerHTML=[1,5,10,15,25,30,45,60].map(m=>`<button onclick="tmPreset(${m})">${m===25?'🍅 25':m} min</button>`).join('');draw();swDraw()});
draw();
})();
