// Dragon AI — Web Edition polish: quick chat (in-browser floating ball), command palette,
// lazy intro video, storage housekeeping and backup/restore. Zero background processes.
(function(){
 const $=id=>document.getElementById(id);
 const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
 const say=t=>{try{if(typeof toast==='function')toast(t);else console.log(t)}catch(e){}};

 // ---------- 1. Quick chat drawer (replaces the old hidden PowerShell floating ball) ----------
 let quickOpen=false;
 function quickMessages(){
  const box=$('quickMessages');if(!box)return;
  const list=(typeof chat!=='undefined'&&Array.isArray(chat)?chat:[]).filter(m=>!m.welcome&&m.content!=='Dragon is thinking…').slice(-8);
  box.innerHTML=list.length?list.map(m=>`<div class="qm ${m.role==='user'?'user':''}"><b>${m.role==='user'?'You':'🐉 Dragon'}</b><div>${E(String(m.content).replace(/!\[[^\]]*\]\([^)]*\)/g,'[image]')).slice(0,320).replace(/\n/g,'<br>')}</div></div>`).join(''):'<div class="empty">Ask Dragon anything — answers appear here and in full chat.</div>';
  box.scrollTop=box.scrollHeight;
 }
 window.toggleQuickChat=function(force){
  quickOpen=typeof force==='boolean'?force:!quickOpen;
  const p=$('quickPanel'),f=$('quickFab');
  if(p)p.classList.toggle('open',quickOpen);
  if(f)f.classList.toggle('open',quickOpen);
  if(quickOpen){quickMessages();const t=$('quickText');if(t)setTimeout(()=>t.focus(),40)}
 };
 window.quickSend=function(){
  const inp=$('quickText');if(!inp)return;const text=inp.value.trim();if(!text)return;
  inp.value='';
  if(typeof go==='function')go('chat');
  const ci=$('chatInput');if(ci)ci.value=text;
  if(typeof sendChat==='function')sendChat();
  window.toggleQuickChat(false);
 };
 function hookQuick(){
  const orig=window.renderChat;
  if(typeof orig==='function')window.renderChat=function(){const r=orig.apply(this,arguments);quickMessages();return r};
  const fab=$('quickFab');if(fab)fab.addEventListener('click',()=>window.toggleQuickChat());
  document.addEventListener('keydown',e=>{
   if((e.ctrlKey||e.metaKey)&&e.shiftKey&&String(e.key).toLowerCase()==='d'){e.preventDefault();window.toggleQuickChat()}
   else if(e.key==='Escape'&&quickOpen)window.toggleQuickChat(false);
  });
 }
 hookQuick();

 // ---------- 2. Command palette (Ctrl / Cmd + K) ----------
 const ACTIONS=[
  {label:'⚡ Quick chat',hint:'Toggle the mini chat drawer',run:()=>window.toggleQuickChat()},
  {label:'＋ New chat',hint:'Start a fresh conversation',run:()=>{if(typeof newChat==='function')newChat();if(typeof go==='function')go('chat')}},
  {label:'🕘 Chat history',hint:'Search old conversations',run:()=>{if(typeof openHist==='function')openHist()}},
  {label:'▶ Replay intro',hint:'Play the Dragon entry video',run:()=>window.dragonIntroPlay&&window.dragonIntroPlay(true)},
  {label:'🔵 Dragon Mini chat',hint:'Open the small chat window',run:()=>window.openMini&&window.openMini()},
  {label:'🧹 Trim old chats & images',hint:'Free browser storage',run:()=>window.dragonStorageClean&&window.dragonStorageClean()}
 ];
 let cmdItems=[];
 function closeCmd(){const m=$('cmdModal');if(m)m.classList.remove('open')}
 function openCmd(){const m=$('cmdModal');if(!m)return;m.classList.add('open');const s=$('cmdSearch');if(s){s.value='';renderCmd();setTimeout(()=>s.focus(),30)}}
 window.openCmd=openCmd;window.closeCmd=closeCmd;
 window.renderCmd=function renderCmd(){
  const q=($('cmdSearch').value||'').toLowerCase().trim(),list=$('cmdList');if(!list)return;
  const pages=[...document.querySelectorAll('button[data-page]')].map(b=>({label:(b.querySelector('i')?.textContent||'•')+'  '+(b.querySelector('span')?.textContent||b.dataset.page),hint:'Go to page',run:()=>{if(typeof go==='function')go(b.dataset.page)}}));
  cmdItems=[...pages,...ACTIONS].filter(x=>!q||(x.label+' '+x.hint).toLowerCase().includes(q)).slice(0,12);
  list.innerHTML=cmdItems.length?cmdItems.map((x,i)=>`<button class="cmd-item" data-i="${i}"><span>${E(x.label)}</span><small>${E(x.hint)}</small></button>`).join(''):'<div class="empty">Nothing matches.</div>';
  list.querySelectorAll('.cmd-item').forEach(b=>b.onclick=()=>{const it=cmdItems[+b.dataset.i];closeCmd();if(it)it.run()});
 };
 document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&String(e.key).toLowerCase()==='k'){e.preventDefault();const m=$('cmdModal');if(m&&m.classList.contains('open'))closeCmd();else openCmd()}
  else if(e.key==='Escape')closeCmd();
  else if($('cmdModal')&&$('cmdModal').classList.contains('open')&&e.key==='Enter'&&cmdItems.length){e.preventDefault();const it=cmdItems[0];closeCmd();it.run()}
 });

 // ---------- 3. Dragon Mini chat window (browser-only, no PowerShell/VBS) ----------
 window.openMini=function(){
  const w=window.open('mini.html','dragon_mini','width=420,height=620,menubar=no,toolbar=no,location=no,status=no');
  if(!w)say('Allow pop-ups for this page to open Dragon Mini.');
 };

 // ---------- 4. Storage housekeeping & backup / restore ----------
 const dragonKeys=()=>{const out=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&(k.startsWith('dragon_')||k==='mt_key'||k==='mt_ws'))out.push(k)}}catch(e){}return out};
 function storageInfo(){
  const el=$('storageInfo');if(!el)return;
  const keys=dragonKeys();let bytes=0;keys.forEach(k=>{try{bytes+=(localStorage.getItem(k)||'').length*2}catch(e){}});
  const mb=(bytes/1048576).toFixed(2);
  el.textContent=`${keys.length} saved items · ${mb} MB of browser storage · One tab, no background service`;
 }
 window.dragonStorageInfo=storageInfo;
 window.dragonStorageClean=function(){
  if(!confirm('Trim old chats and saved images to free browser memory? Your settings, keys and notes are kept.'))return;
  try{
   const chats=JSON.parse(localStorage.getItem('dragon_chats')||'[]');
   const keep=chats.slice(0,15).map(c=>Object.assign({},c,{messages:(c.messages||[]).slice(-20)}));
   localStorage.setItem('dragon_chats',JSON.stringify(keep));
   if(typeof chats!=='undefined'){chats.length=0;chats.push(...keep)}
   const gal=JSON.parse(localStorage.getItem('dragon_gallery')||'[]');
   localStorage.setItem('dragon_gallery',JSON.stringify(gal.slice(0,10)));
   if(window.dragonStore&&window.dragonStore.del)try{indexedDB.deleteDatabase('dragon_widgets')}catch(e){}
   storageInfo();say('🧹 Old chats and images trimmed.');
  }catch(e){say('Could not trim storage: '+(e.message||e))}
 };
 window.dragonBackup=function(){
  const data={app:'Dragon AI Web Edition',version:2,date:new Date().toISOString(),storage:{}};
  dragonKeys().forEach(k=>{try{data.storage[k]=localStorage.getItem(k)}catch(e){}});
  if(window.dragonDownload)window.dragonDownload('dragon-ai-backup.json','application/json',JSON.stringify(data,null,2));
  say('⬇ Backup downloaded.');
 };
 window.dragonRestore=function(input){
  const f=input&&input.files&&input.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{
   try{
    const d=JSON.parse(r.result),s=d&&d.storage;if(!s)throw new Error('Not a Dragon AI backup file.');
    let n=0;Object.keys(s).forEach(k=>{if(k.startsWith('dragon_')||k==='mt_key'||k==='mt_ws'){localStorage.setItem(k,s[k]);n++}});
    say(`✅ Restored ${n} settings/data items. Reloading…`);setTimeout(()=>location.reload(),900);
   }catch(e){say('❌ Restore failed: '+(e.message||e))}
   input.value='';
  };
  r.readAsText(f);
 };
 document.addEventListener('DOMContentLoaded',storageInfo);

 // ---------- 5. Small polish: remove splash layer after its CSS animation, keyboard focus ----------
 document.addEventListener('DOMContentLoaded',()=>{
  setTimeout(()=>{const s=$('splash');if(s&&s.parentNode)s.parentNode.removeChild(s)},2300);
  const inp=$('chatInput');if(inp)setTimeout(()=>{if(!window.location.hash)inp.focus({preventScroll:true})},300);
 });
})();
