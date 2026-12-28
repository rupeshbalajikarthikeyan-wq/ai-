// Dragon AI: live results INSIDE the chat (3D models, timers, GIF/PNG files, images).
(function(){
 const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
 // ---------- tiny IndexedDB (falls back to memory) ----------
 const mem=new Map();let dbp=null;
 function db(){if(dbp)return dbp;dbp=new Promise((res,rej)=>{try{const r=indexedDB.open('dragon_widgets',1);r.onupgradeneeded=()=>r.result.createObjectStore('w');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}});return dbp}
 async function put(k,v){mem.set(k,v);try{const d=await db();return await new Promise(res=>{const t=d.transaction('w','readwrite');t.objectStore('w').put(v,k);t.oncomplete=()=>res(true);t.onerror=()=>res(false)})}catch(e){return false}}
 async function get(k){if(mem.has(k))return mem.get(k);try{const d=await db();return await new Promise(res=>{const r=d.transaction('w').objectStore('w').get(k);r.onsuccess=()=>res(r.result||null);r.onerror=()=>res(null)})}catch(e){return null}}
 async function del(k){mem.delete(k);try{const d=await db();d.transaction('w','readwrite').objectStore('w').delete(k)}catch(e){}}
 window.dragonStore={put,get,del};
 // ---------- queue (tools push, the chat reply carries them) ----------
 const queue=[],jobs=new Map(),status=new Map(),listeners=new Map();
 const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
 window.dragonWidgetNew=(type,extra)=>Object.assign({id:uid('w_'),type},extra||{});
 window.dragonWidgetPush=w=>{queue.push(w);return w};
 window.dragonWidgetDrain=()=>queue.splice(0);
 window.dragonWidgetJob=(id,promise)=>{jobs.set(id,promise);promise.finally(()=>setTimeout(()=>jobs.delete(id),60000)).catch(()=>{})};
 window.dragonWidgetStatus=(id,text)=>{status.set(id,text);const f=listeners.get(id);if(f)f(text)};
 // ---------- widget DOM cache (keeps running 3D viewers alive when the chat re-renders) ----------
 const cache=new Map();
 function trim(){while(cache.size>8){const k=cache.keys().next().value,el=cache.get(k);cache.delete(k);try{if(el.__stop)el.__stop();el.remove()}catch(e){}}}
 const connected=async el=>{for(let i=0;i<60&&!el.isConnected;i++)await new Promise(r=>setTimeout(r,100));return el.isConnected};
 function fmt(s){s=Math.max(0,Math.ceil(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+':':'')+String(m).padStart(2,'0')+':'+String(x).padStart(2,'0')}
 // ----- timer -----
 function mkTimer(w){const el=document.createElement('div');el.className='wg wg-timer';
  el.innerHTML='<div class="wg-h">⏱ <b>'+E(w.label||'Timer')+'</b><span class="wg-sp"></span><button class="mini ghost" data-a="x">Cancel</button></div><div class="wg-big">--:--</div><div class="wg-bar"><i></i></div><div class="wg-sub"></div>';
  const big=el.querySelector('.wg-big'),bar=el.querySelector('i'),sub=el.querySelector('.wg-sub');let cancelled=false,t;
  function tick(){if(document.hidden)return;const left=(w.end-Date.now())/1000;if(cancelled){big.textContent='—';sub.textContent='Cancelled';clearInterval(t);return}
   if(left<=0){big.textContent='00:00';bar.style.width='100%';sub.textContent='✅ Time is up!';el.classList.add('done');clearInterval(t);return}
   big.textContent=fmt(left);bar.style.width=Math.min(100,Math.max(0,100-left/w.total*100))+'%';sub.textContent=fmt(w.total)+' total · rings at '+new Date(w.end).toLocaleTimeString()}
  el.querySelector('[data-a=x]').onclick=()=>{try{window.dragonTimers&&window.dragonTimers.cancel(w.timerId)}catch(e){}cancelled=true;tick()};
  tick();t=setInterval(tick,1000);document.addEventListener('visibilitychange',tick);el.__stop=()=>{clearInterval(t);document.removeEventListener('visibilitychange',tick)};return el}
 // ----- 3D -----
 function mk3d(w){const el=document.createElement('div');el.className='wg wg-3d';
  el.innerHTML='<div class="wg-h">🧊 <b>'+E(w.title||'3D model')+'</b><span class="wg-sp"></span><button class="mini ghost" data-a="spin" title="Spin on/off">⟳</button><button class="mini ghost" data-a="reset" title="Reset view">⤾</button><button class="mini ghost" data-a="full" title="Full screen">⛶</button><button class="mini ghost" data-a="png" title="Save picture">🖼</button></div><div class="wg-area"><div class="wg-wait">⏳ Starting…</div></div><div class="wg-sub">Drag to rotate · scroll to zoom</div>';
  const area=el.querySelector('.wg-area'),sub=el.querySelector('.wg-sub'),wait=()=>area.querySelector('.wg-wait');
  listeners.set(w.id,t=>{const n=wait();if(n)n.textContent='⏳ '+t});if(status.get(w.id)){const n=wait();if(n)n.textContent='⏳ '+status.get(w.id)}
  (async()=>{try{
    let rec=null;if(jobs.has(w.id))rec=await jobs.get(w.id);if(!rec)rec=await get('w3d:'+w.id);
    if(!rec)throw new Error('This model is no longer stored on this device.');
    await connected(el);await window.dragonLoadThree();const sv=await window.dragonScene3D(area);el.__sv=sv;
    area.querySelectorAll('.wg-wait').forEach(n=>n.remove());
    if(rec.spec)sv.build(rec.spec);else if(rec.glb||rec.src)await window.dragonLoadGLB(sv,rec.glb||rec.src);
    let spin=true;sv.spin(true);sv.resize&&sv.resize();sv.zoomTo&&sv.zoomTo();sub.textContent=(rec.note||'')+' Drag to rotate · scroll to zoom';
    el.querySelector('[data-a=spin]').onclick=()=>{spin=!spin;sv.spin(spin)};
    el.querySelector('[data-a=reset]').onclick=()=>sv.zoomTo();
    el.querySelector('[data-a=full]').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(area.requestFullscreen){area.requestFullscreen();setTimeout(()=>sv.resize&&sv.resize(),300)}};
    el.querySelector('[data-a=png]').onclick=()=>{try{const a=document.createElement('a');a.href=sv.pngURI();a.download=(w.title||'dragon-3d').replace(/[^\w\-]+/g,'_')+'.png';a.click()}catch(e){}};
    el.__stop=()=>{try{sv.spin(false)}catch(e){}};
   }catch(e){area.innerHTML='<div class="wg-wait">⚠️ '+E((e&&e.message)||'Could not show the 3D model')+'</div>'}finally{listeners.delete(w.id)}})();
  return el}
 // ----- file / picture result (GIF, PNG) -----
 function mkFile(w){const el=document.createElement('div');el.className='wg wg-file';el.innerHTML='<div class="wg-wait">⏳ Loading…</div>';
  (async()=>{const rec=await get('wf:'+w.id);if(!rec||!rec.blob){el.innerHTML='<div class="wg-wait">⚠️ File is no longer stored on this device.</div>';return}
   if(window.dragonShowResult)window.dragonShowResult(rec.blob,rec.name||w.name||'dragon-file',w.kind||'png',el);else{const u=URL.createObjectURL(rec.blob);el.innerHTML='<img src="'+u+'" style="max-width:100%">'}})();return el}
 // ----- plain image -----
 function mkImg(w){const el=document.createElement('div');el.className='wg wg-img';el.innerHTML='<img src="'+E(w.url)+'" alt="'+E(w.title||'image')+'" style="max-width:100%;border-radius:12px"><div class="wg-sub"><a href="'+E(w.url)+'" target="_blank" rel="noopener">Open full size</a></div>';return el}
 const MAKE={timer:mkTimer,'3d':mk3d,file:mkFile,image:mkImg};
 window.dragonMountWidgets=function(container,widgets){(widgets||[]).forEach(w=>{if(!w||!MAKE[w.type])return;let el=cache.get(w.id);
   if(!el){el=MAKE[w.type](w);cache.set(w.id,el);trim()}else{cache.delete(w.id);cache.set(w.id,el)}
   container.appendChild(el);if(el.__sv)requestAnimationFrame(()=>{try{el.__sv.resize()}catch(e){}})})};
 window.dragonMountAll=function(root,msgs){root.querySelectorAll('.wgts').forEach(d=>{const m=msgs[+d.dataset.w];if(m&&m.widgets)window.dragonMountWidgets(d,m.widgets)})};
})();
