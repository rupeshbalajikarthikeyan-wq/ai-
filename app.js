const $=id=>document.getElementById(id);
const pages=['home','chat','solver','mathoffline','study','image','planner','reminders','notes','studyNotes','imagegen','tablegen','timer','gifmaker','docs','viewer3d','settings'];
const meta={mathoffline:['Maths Solver (Offline)','Works without internet or an API key.'],home:['Home','Your personal intelligence workspace.'],chat:['Dragon Chat','Ask Dragon questions and manage your personal data.'],solver:['Math Solver','Step-by-step mathematical help.'],study:['Study Mode','Learn, practice and revise with Dragon.'],image:['Photo Solver','Understand questions from photos.'],planner:['Timetable','Plan your study and daily routine.'],reminders:['Reminders','Keep important tasks visible.'],notes:['Notes','Save ideas, lessons and plans.'],studyNotes:['Study Notes','Your saved learning material.'],gifmaker:['GIF Maker','Animated wishes and greeting GIFs.'],docs:['Documents','Create and edit PowerPoint and Word files with AI.'],viewer3d:['3D Viewer','Rotate molecules and 3D models.'],timer:['Timer','Countdown timers and a stopwatch.'],imagegen:['Images','Describe it and Dragon draws it.'],tablegen:['Tables','Make tables and export them to Excel or CSV.'],settings:['Settings','Personalize your Dragon AI.']};
function go(id){if(id==='mathoffline'){const f=document.getElementById('mathFrame');if(f&&!f.getAttribute('src'))f.src=f.dataset.src}if(id==='viewer3d'&&window.v3dOnShow)setTimeout(window.v3dOnShow,30);pages.forEach(p=>$(p)?.classList.toggle('active',p===id));document.querySelectorAll('button[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===id));window.scrollTo(0,0);if(meta[id]){$('title').textContent=meta[id][0];$('subtitle').textContent=meta[id][1]}}
document.querySelectorAll('button[data-page]').forEach(b=>b.onclick=()=>go(b.dataset.page));
const WELCOME_TXT=()=>{const n=(localStorage.getItem('dragon_name')||'').trim();return `Hello${n?' '+n:''}! I am Dragon AI, created by K. Rupesh Balaji. I can answer questions, create images (type /image a sunset), make tables, search the web (switch on 🌐 Web search), set timers, change colours, and manage your timetable, reminders, notes and study notes.`};
const welcomeMsg=()=>({role:'assistant',content:WELCOME_TXT(),welcome:true});
let chats=[];try{chats=JSON.parse(localStorage.getItem('dragon_chats')||'[]')}catch(e){chats=[]}
let curId=localStorage.getItem('dragon_cur_chat')||null;
let chat=[welcomeMsg()];
{const c=chats.find(x=>x.id===curId);if(c)chat=[welcomeMsg(),...c.messages];else curId=null}
let pendingImage=null;
function toast(t){let e=$('toast');if(!e){e=document.createElement('div');e.id='toast';document.body.appendChild(e)}e.textContent=t;e.className='show';clearTimeout(e._t);e._t=setTimeout(()=>e.className='',1600)}
async function copyText(t){try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy')}catch(_){}a.remove()}toast('Copied ✓')}
// Keep browser storage small: cap history count and total bytes (prevents quota errors and slow startups).
function saveChats(){chats=chats.slice(0,40);while(true){try{localStorage.setItem('dragon_chats',JSON.stringify(chats));return}catch(e){if(chats.length<=1){try{localStorage.removeItem('dragon_chats')}catch(_){}return}chats.pop()}}}
function persist(){const real=chat.filter(m=>!m.welcome&&m.content!=='Dragon is thinking…');if(!real.some(m=>m.role==='user'))return;let c=chats.find(x=>x.id===curId);if(!c){curId='c_'+Date.now();c={id:curId,title:'',updated:0,messages:[]};chats.unshift(c)}c.messages=real;c.updated=Date.now();if(!c.title)c.title=real.find(m=>m.role==='user').content.replace(/^🖼️\s*/,'').replace(/\s+/g,' ').slice(0,48);chats.sort((a,b)=>b.updated-a.updated);saveChats();localStorage.setItem('dragon_cur_chat',curId);renderHistory()}
function newChat(){chat=[welcomeMsg()];curId=null;localStorage.removeItem('dragon_cur_chat');clearAttach();renderChat();renderHistory();if(innerWidth<=900)$('chatWrap').classList.add('nohist')}
function clearChat(){newChat()}
function openChat(id){const c=chats.find(x=>x.id===id);if(!c)return;curId=id;chat=[welcomeMsg(),...c.messages.map(m=>({...m}))];localStorage.setItem('dragon_cur_chat',id);renderChat();renderHistory();closeHist();go('chat');if(innerWidth<=900)$('chatWrap').classList.add('nohist')}
function deleteChat(id){if(!confirm('Delete this chat?'))return;chats=chats.filter(x=>x.id!==id);saveChats();if(curId===id)newChat();else renderHistory()}
function renameChat(id){const c=chats.find(x=>x.id===id);if(!c)return;const t=prompt('Chat name',c.title);if(t&&t.trim()){c.title=t.trim().slice(0,60);saveChats();renderHistory()}}
function clearAllChats(){if(!chats.length||!confirm('Delete ALL saved chats?'))return;chats=[];saveChats();newChat()}
function openHist(){renderHistory();$('histModal').classList.add('open')}
function closeHist(){$('histModal').classList.remove('open')}
function toggleHist(){$('histModal').classList.contains('open')?closeHist():openHist()}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeHist()});
function renderHistory(){const q=($('histSearch').value||'').toLowerCase();const list=chats.filter(c=>!q||(c.title||'').toLowerCase().includes(q)||c.messages.some(m=>String(m.content).toLowerCase().includes(q)));
$('histList').innerHTML=list.length?list.map(c=>`<div class="hist-item${c.id===curId?' active':''}" onclick="openChat('${c.id}')"><div class="hist-title">${esc(c.title||'New chat')}</div><small>${new Date(c.updated).toLocaleDateString('en-IN',{day:'2-digit',month:'short'})} · ${c.messages.length} messages</small><span class="hist-btns"><button class="mini" onclick="event.stopPropagation();renameChat('${c.id}')">✏️</button><button class="mini" onclick="event.stopPropagation();deleteChat('${c.id}')">🗑</button></span></div>`).join(''):'<div class="empty">No saved chats yet.</div>'}
function imageIntent(t){let m=t.match(/^\s*\/(?:image|imagine|draw|img)\s+([\s\S]+)/i);if(m)return m[1].trim();
m=t.match(/^\s*(?:please\s+|can you\s+|could you\s+)?(?:create|generate|make|draw|paint|design)\s+(?:me\s+)?(?:an?\s+|the\s+|some\s+)?(?:image|picture|photo|illustration|drawing|painting|wallpaper|logo|poster|sketch|artwork)\s*(?:of|for|showing|with|:)?\s*([\s\S]*)/i);
return m&&m[1].trim().length>2?m[1].trim():null}
function imageMessage(p,o){const url=window.dragonImageUrl(p,o);return {role:'assistant',imgPrompt:p,content:`![${p.replace(/[\[\]]/g,'').slice(0,80)}](${url})\n\n🎨 ${p.slice(0,140)} — press 🔄 for a new version, or open **Create Image** for styles and sizes.`}}
const apiText=c=>String(c).replace(/!\[[^\]]*\]\([^)]*\)/g,'[generated image]').replace(/^🖼️\s*/,'');
function clearAttach(){pendingImage=null;const c=$('attachChip');if(c)c.style.display='none';const f=$('chatFile');if(f)f.value=''}
let autoRead = localStorage.getItem('dragon_auto_read') !== '0';
let speaking = false;
function speakDragon(text){ if(!('speechSynthesis' in window)) return; window.speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(window.dragonPlain(text)); u.lang=window.dragonLangCode('en-IN'); u.rate=0.98; u.pitch=1; speaking=true; u.onend=()=>speaking=false; window.speechSynthesis.speak(u); }
function toggleAutoRead(){autoRead=!autoRead;localStorage.setItem('dragon_auto_read',autoRead?'1':'0');$('autoReadBtn').textContent=autoRead?'🔊':'🔇';}
function readLastReply(){const m=[...chat].reverse().find(x=>x.role==='assistant'&&x.content!=='Dragon is thinking…');if(m)speakDragon(m.content)}

function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]))}
function renderChat(){const last=chat.length-1;$('messages').innerHTML=chat.map((m,i)=>{const think=m.content==='Dragon is thinking…';const body=m.role==='assistant'?window.dragonFormat(m.content):esc(m.content).replace(/\n/g,'<br>');
const acts=(m.role==='assistant'&&!think)?`<div class="msg-actions"><button class="mini" onclick="copyMsg(${i})" title="Copy">📋</button><button class="mini" onclick="speakDragon(chat[${i}].content)" title="Read aloud">🔊</button>${i===last&&!m.welcome?'<button class="mini" onclick="regen()" title="Regenerate">🔄</button>':''}${m.welcome?'':`<button class="mini${m.rated===1?' on':''}" onclick="rate(${i},1)" title="Good answer - Dragon will learn from this">👍</button><button class="mini${m.rated===-1?' on':''}" onclick="rate(${i},-1)" title="Wrong - tell Dragon what is right">👎</button>`}${m.learned?`<span class="learned" title="Dragon used ${m.learned} thing(s) it learned from your earlier feedback">🧠 ${m.learned}</span>`:''}</div>`:'';
return `<div class="msg ${m.role==='user'?'user':''}"><div class="bubble${m.role==='assistant'?' md':''}${think?' thinking':''}">${body}${m.widgets&&m.widgets.length?`<div class="wgts" data-w="${i}"></div>`:''}${acts}</div></div>`}).join('');if(window.dragonMountAll)dragonMountAll($('messages'),chat);$('messages').scrollTop=$('messages').scrollHeight;$('autoReadBtn').textContent=autoRead?'🔊':'🔇';updateSuggest()}
function copyMsg(i){copyText(chat[i].content.replace(/!\[[^\]]*\]\([^)]*\)\s*/g,''))}
async function regen(){const l=chat[chat.length-1];if(!l||l.role!=='assistant'||l.welcome)return;if(l.imgPrompt){chat[chat.length-1]=imageMessage(l.imgPrompt);renderChat();persist();return}chat.pop();if(!chat.some(m=>m.role==='user')){renderChat();return}await runChat(null)}
async function refreshDashboard(){try{const r=await fetch('/api/dashboard');const d=await r.json();window.dragonData=d;renderDashboard(d);renderSchedule(d.schedule||[]);renderReminders(d.reminders||[]);renderNotes(d.notes||[]);renderStudyNotes(d.studyNotes||[])}catch(e){}}
function renderDashboard(d){
  const today=new Date().toLocaleDateString('en-US',{weekday:'long'}).toLowerCase();
  const todaySchedule=(d.schedule||[]).filter(x=>String(x.day).toLowerCase()===today || String(x.day).toLowerCase()==='today');
  const pending=(d.reminders||[]).filter(x=>!x.done);
  $('dashSchedule').innerHTML=todaySchedule.length?todaySchedule.slice(0,5).map(x=>`<div class="dash-item"><b>${esc(x.time)}</b><span>${esc(x.task)}</span></div>`).join(''):'<div class="empty">No timetable items for today.</div>';
  $('dashReminders').innerHTML=pending.length?pending.slice(0,5).map(x=>`<div class="dash-item"><b>⏰</b><span>${esc(x.text)}<small>${esc(x.when)}</small></span></div>`).join(''):'<div class="empty">No pending reminders.</div>';
  $('dashNotes').innerHTML=(d.notes||[]).length?d.notes.slice(0,3).map(x=>`<div class="dash-item"><b>📝</b><span>${esc(x.title)}<small>${esc(x.body).slice(0,90)}</small></span></div>`).join(''):'<div class="empty">No notes yet.</div>';
  $('dashStudy').innerHTML=(d.studyNotes||[]).length?d.studyNotes.slice(0,3).map(x=>`<div class="dash-item"><b>📚</b><span>${esc(x.title)}<small>${esc(x.topic)}</small></span></div>`).join(''):'<div class="empty">No study notes yet.</div>';
  $('dashCounts').textContent=`${todaySchedule.length} today · ${pending.length} pending · ${(d.notes||[]).length} notes · ${(d.studyNotes||[]).length} study notes`;
}
async function sendChat(extraImage=null){const input=$('chatInput');const text=input.value.trim();const img=extraImage||pendingImage;const fromAttach=!extraImage&&!!pendingImage;if(!text&&!img)return;
const ip=!img&&imageIntent(text);if(ip){chat.push({role:'user',content:text});input.value='';chat.push(imageMessage(ip));renderChat();persist();return}
chat.push({role:'user',content:(fromAttach?'🖼️ ':'')+(text||'Please solve/analyze this image.')});input.value='';input.style.height='';clearAttach();renderChat();await runChat(img)}
async function runChat(img){chat.push({role:'assistant',content:'Dragon is thinking…'});renderChat();
try{const msgs=chat.slice(0,-1).filter(m=>!m.welcome).map(m=>({role:m.role,content:apiText(m.content)}));const body={messages:msgs,web:$('webMode').checked,image:img};const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json();chat.pop();const reply=d.content||d.error||'No response.';chat.push({role:'assistant',content:reply,learned:d.learned||0,widgets:d.widgets&&d.widgets.length?d.widgets:undefined});if(autoRead&&!d.error)speakDragon(reply);if(d.data){window.dragonData=d.data;renderDashboard(d.data);renderSchedule(d.data.schedule||[]);renderReminders(d.data.reminders||[]);renderNotes(d.data.notes||[]);renderStudyNotes(d.data.studyNotes||[])}}catch(e){chat.pop();chat.push({role:'assistant',content:'Connection error. Make sure Dragon AI is running and you are online.'})}renderChat();persist()}
$('chatInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendChat()}});renderChat();renderHistory();if(innerWidth<=900)$('chatWrap').classList.add('nohist');
async function solveMath(){const q=$('mathInput').value.trim();if(!q){$('mathOut').textContent='Enter a problem first.';return}go('chat');$('chatInput').value=`Solve this maths problem step-by-step, verify the final answer, and explain it clearly for a student:\n${q}`;await sendChat()}
function study(prefix){go('study');$('studyTopic').focus();$('studyTopic').dataset.prefix=prefix}
async function startStudy(){const t=$('studyTopic').value.trim();if(!t)return;go('chat');$('chatInput').value=($('studyTopic').dataset.prefix||'Teach me this topic clearly: ')+t;await sendChat()}
async function solveImage(){const f=$('imageFile').files[0];if(!f)return alert('Choose an image first.');const reader=new FileReader();reader.onload=async()=>{go('chat');$('chatInput').value=$('imagePrompt').value.trim()||'Solve the question in this image and explain every important step.';await sendChat({dataUrl:reader.result})};reader.readAsDataURL(f)}
function renderSchedule(items){$('schedule').innerHTML=items.length?items.map(x=>`<div class="listitem"><div><b>${esc(x.day)} · ${esc(x.time)}</b><br><small>${esc(x.task)}</small></div><button class="ghost" onclick="deleteSchedule('${x.id}')">Delete</button></div>`).join(''):'<div class="empty">No timetable items yet. You can also tell Dragon in chat, e.g. “Add maths Monday at 5 PM”.</div>'}
async function deleteSchedule(id){await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:`Delete timetable item with id ${id}`}]})});refreshDashboard()}
function renderReminders(items){$('reminderList').innerHTML=items.length?items.map(x=>`<div class="listitem"><div><b class="${x.done?'done':''}">${esc(x.text)}</b><br><small>${esc(x.when)} ${x.done?'· Completed':''}</small></div><div style="display:flex;gap:8px">${x.done?'':`<button class="ghost" onclick="completeReminder('${x.id}')">Done</button>`}<button class="ghost" onclick="deleteReminder('${x.id}')">Delete</button></div></div>`).join(''):'<div class="empty">No reminders yet. You can also tell Dragon what to remind you about.</div>'}
async function deleteReminder(id){await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:`Delete reminder with id ${id}`}]})});refreshDashboard()}
async function completeReminder(id){await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:`Complete reminder with id ${id}`}]})});refreshDashboard()}
function renderNotes(items){$('notesList').innerHTML=items.map(n=>`<div class="listitem"><div><b>${esc(n.title)}</b><br><small>${esc(n.body)}</small></div><button class="ghost" onclick="deleteNote('${n.id}')">Delete</button></div>`).join('')||'<div class="empty">No notes yet.</div>'}
async function deleteNote(id){await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:`Delete note with id ${id}`}]})});refreshDashboard()}
function renderStudyNotes(items){$('studyNotesList').innerHTML=items.map(n=>`<div class="listitem"><div><b>${esc(n.title)}</b><br><small>${esc(n.topic)} · ${esc(n.body)}</small></div><button class="ghost" onclick="deleteStudyNote('${n.id}')">Delete</button></div>`).join('')||'<div class="empty">No study notes yet. Tell Dragon “save this as a study note”.</div>'}
async function deleteStudyNote(id){await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:`Delete study note with id ${id}`}]})});refreshDashboard()}
async function addClass(){const d=prompt('Day (e.g. Monday)');if(!d)return;const t=prompt('Time');if(!t)return;const task=prompt('Subject / task');if(!task)return;await organizer(`Add timetable item: day ${d}, time ${t}, task ${task}`)}
async function addReminder(){const t=prompt('Reminder');if(!t)return;const w=prompt('When? (e.g. today 7 PM)')||'Any time';await organizer(`Add reminder: ${t}. When: ${w}`)}
async function saveNote(){const t=$('noteTitle').value.trim(),b=$('noteBody').value.trim();if(!t&&!b)return;await organizer(`Save a note. Title: ${t||'Untitled'}. Content: ${b}`);$('noteTitle').value='';$('noteBody').value=''}
async function organizer(text){try{await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:text}]})});refreshDashboard()}catch(e){alert('Could not save. Is Dragon AI running?')}}
function saveSettings(){localStorage.setItem('dragon_name',$('userName').value);if(chat.length===1&&chat[0].welcome){chat=[welcomeMsg()];renderChat()}toast('Settings saved ✓');setGreeting()}
$('userName').value=localStorage.getItem('dragon_name')||'';
function tick(){if(document.hidden)return;const d=new Date();$('clock').textContent=d.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit'});$('dateLabel').textContent=d.toLocaleDateString('en-IN',{weekday:'long',day:'2-digit',month:'short',year:'numeric'})}setInterval(tick,1000);tick();document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
refreshDashboard();
window.dragonSetStatus=function(s){const ok=!!s.configured;$('backendStatus').textContent=ok?'Dragon Core ready · Web':'Add an AI key in Settings';$('settingsStatus').textContent=ok?`Connected · ${s.model}`:'Paste your API key in Settings below';const n=$('setupNote');if(n)n.style.display=ok?'none':'flex'};
fetch('/api/status').then(r=>r.json()).then(window.dragonSetStatus).catch(()=>{$('backendStatus').textContent='Offline';$('settingsStatus').textContent='Offline'});
window.startDragonVoice=function(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return alert('Voice input is not supported by this browser. Try Google Chrome or Microsoft Edge.');const r=new SR();r.lang=window.dragonLangCode('en-IN');r.interimResults=false;r.maxAlternatives=1;const btn=$('voiceBtn');btn.textContent='🔴';r.onresult=e=>{$('chatInput').value=e.results[0][0].transcript;sendChat()};r.onerror=()=>{btn.textContent='🎙'};r.onend=()=>{btn.textContent='🎙'};btn.textContent='🔴';r.start()};
$('autoReadBtn').textContent=autoRead?'🔊':'🔇';
$('imageFile').addEventListener('change',()=>{const f=$('imageFile').files[0];if(!f)return;const box=$('imagePreview');const img=box.querySelector('img');if(img)URL.revokeObjectURL(img.src);box.innerHTML=`<img src="${URL.createObjectURL(f)}" alt="Selected question">`});

$('chatFile').addEventListener('change',()=>{const f=$('chatFile').files[0];if(!f)return;const r=new FileReader();r.onload=()=>{pendingImage={dataUrl:r.result};const c=$('attachChip');c.innerHTML=`🖼️ ${esc(f.name)} attached <button class="mini" onclick="clearAttach()">✕</button>`;c.style.display='flex'};r.readAsDataURL(f)});

{const h=location.hash.replace('#','');if(h&&pages.includes(h))go(h)}

// ---- home + chat helpers (v3 interface) ----
function updateSuggest(){const s=$('chatSuggest');if(s)s.style.display=(chat.length===1&&chat[0].welcome)?'flex':'none'}
function chatSuggest(t){go('chat');$('chatInput').value=t;$('chatInput').focus();sendChat()}
function homeAsk(t){const inp=$('homeAsk');const q=(typeof t==='string'?t:inp.value).trim();if(!q)return;inp.value='';go('chat');$('chatInput').value=q;sendChat()}
function setGreeting(){const h=new Date().getHours(),n=(localStorage.getItem('dragon_name')||'').trim();const g=h<5?'Good night':h<12?'Good morning':h<17?'Good afternoon':h<21?'Good evening':'Good night';const e=$('greet');if(e)e.textContent=g+(n?', '+n:'')+' 👋'}
setGreeting();setInterval(()=>{if(!document.hidden)setGreeting()},60000);updateSuggest();
{const ci=$('chatInput');if(ci)ci.addEventListener('input',()=>{ci.style.height='auto';ci.style.height=Math.min(ci.scrollHeight,150)+'px'})}

// ---------- language setting ----------
(function(){
const CODES={english:'en-IN',tamil:'ta-IN',hindi:'hi-IN',french:'fr-FR',spanish:'es-ES',german:'de-DE',telugu:'te-IN',malayalam:'ml-IN',kannada:'kn-IN',marathi:'mr-IN',bengali:'bn-IN',gujarati:'gu-IN',punjabi:'pa-IN',urdu:'ur-PK',arabic:'ar-SA',chinese:'zh-CN',japanese:'ja-JP',korean:'ko-KR',russian:'ru-RU',portuguese:'pt-PT',italian:'it-IT',indonesian:'id-ID',turkish:'tr-TR'};
const CHIPS=['English','Tamil (தமிழ்)','Hindi (हिन्दी)','French (Français)','Spanish (Español)','German (Deutsch)'];
window.dragonLang=()=>(localStorage.getItem('dragon_lang')||'').trim();
window.dragonLangCode=def=>{const k=window.dragonLang().toLowerCase().split(/[ (]/)[0];return CODES[k]||(/^[a-z]{2}(-[A-Za-z]{2})?$/.test(k)?k:def)};
function show(){const v=window.dragonLang(),i=document.getElementById('langInput'),m=document.getElementById('langMsg'),c=document.getElementById('langChips');
 if(i&&document.activeElement!==i)i.value=v;
 if(c)c.innerHTML=CHIPS.map(x=>`<button class="ghost" onclick="dragonSetLang('${x}',1)">${x}</button>`).join('')+`<button class="ghost" onclick="dragonSetLang('',1)">Auto</button>`;
 if(m)m.textContent=v?'✅ Dragon will answer in: '+v+'. Voice and read-aloud use it too when your browser supports it.':'Auto: Dragon answers in the language you write in.'}
window.dragonSetLang=(v,fill)=>{v=String(v||'').trim().slice(0,40);if(v)localStorage.setItem('dragon_lang',v);else localStorage.removeItem('dragon_lang');
 if(fill){const i=document.getElementById('langInput');if(i)i.value=v}show()};
document.addEventListener('DOMContentLoaded',show);show();
})();

// ---------- Maths Solver API slot (Settings) ----------
window.mtSaveKeys=function(){try{const k=document.getElementById('mtKey').value.trim(),w=document.getElementById('mtWs').value.trim();
 k?localStorage.setItem('mt_key',k):localStorage.removeItem('mt_key');w?localStorage.setItem('mt_ws',w):localStorage.removeItem('mt_ws')}catch(e){}};
(function(){const fill=()=>{try{const a=document.getElementById('mtKey'),b=document.getElementById('mtWs');if(a)a.value=localStorage.getItem('mt_key')||'';if(b)b.value=localStorage.getItem('mt_ws')||''}catch(e){}};
 document.addEventListener('DOMContentLoaded',fill);fill()})();

// ---------- Dragon learning (👍 / 👎, Settings panel) ----------
window.rate=function(i,s){const m=chat[i];if(!m||m.rated||!window.dragonLearn)return;let q='';for(let j=i-1;j>=0;j--)if(chat[j].role==='user'){q=chat[j].content;break}
 if(s>0){dragonLearn.good(q,m.content);m.rated=1;toast('👍 Dragon will remember this style')}
 else{const fix=prompt('What was wrong? Type the correct answer or what Dragon should do (you can leave this empty).','');if(fix===null)return;dragonLearn.bad(q,m.content,fix);m.rated=-1;toast('👎 Learned - Dragon will avoid this mistake')}
 renderChat();persist();learnRefresh()};
window.learnRefresh=function(){if(!window.dragonLearn)return;const st=dragonLearn.stats(),e=document.getElementById('learnStat'),c=document.getElementById('learnOn');
 if(c)c.checked=dragonLearn.on();const cc=document.getElementById('learnCheck');if(cc)cc.checked=localStorage.getItem('dragon_learn_check')!=='0';if(e)e.textContent='Saved on this PC: '+st.lessons+' lesson(s) ('+st.rules+' rule(s)) and '+st.good+' liked answer(s). Cross-checked corrections: '+st.confirmed+' confirmed, '+st.rejected+' rejected, '+st.unsure+' unverified. Automatic rewards: '+st.auto+'. Tip: type "remember that …" in chat to teach a rule.'};
window.learnShow=function(){const box=document.getElementById('learnList');if(!box)return;const L=dragonLearn.list();
 box.innerHTML=L.length?L.map(l=>`<div class="learnrow"><div><b>${l.rule?'📌 Rule':l.type==='tool'?'⚙️ Action failed':'❌ Mistake'}${l.verified?' ✔ verified':l.unverified?' ❓ unverified':''}</b> ${l.q?'· <i>'+esc(l.q.slice(0,90))+'</i>':''}<br>${l.bad&&!l.rule?'<small>Wrong: '+esc(l.bad.slice(0,120))+'</small><br>':''}<small>${l.rule?'':'Fix: '}${esc(l.fix||'(marked wrong)')}</small><br><small>used ${l.used||0}× · 👍${l.win||0} 👎${l.loss||0}</small></div><button class="mini ghost" onclick="dragonLearn.del('${l.id}');learnShow();learnRefresh()">✕</button></div>`).join(''):'<small>Nothing learned yet. Press 👎 on a wrong answer, or say "remember that …".</small>'};
window.learnClear=function(){if(confirm('Delete everything Dragon has learned from your feedback?')){dragonLearn.clear();learnShow();learnRefresh()}};
window.learnExport=function(){dragonDownload('dragon-learning.json','application/json',dragonLearn.exportJSON())};
document.addEventListener('DOMContentLoaded',learnRefresh);learnRefresh();

// ---------- App Lock (Settings page) ----------
window.lockRefresh=function(){if(!window.dragonLockEnabled)return;const c=document.getElementById('lockOn'),p=document.getElementById('lockPassSet'),m=document.getElementById('lockMsgSettings');
 if(c)c.checked=dragonLockEnabled();if(p&&!p.value)p.value=dragonLockGet();
 if(m)m.textContent=dragonLockEnabled()?'Dragon will ask for this password the next time it starts.':'Dragon will not ask for a password.'};
document.addEventListener('DOMContentLoaded',lockRefresh);lockRefresh();

// Web Edition: all learning data stays in this browser's storage (no Electron file API).
