// Dragon AI Mini: a small always-short chat window opened from the floating ball.
const $=id=>document.getElementById(id);
const pages=['home','chat','solver','study','image','imagegen','tablegen','timer','gifmaker','docs','viewer3d','planner','reminders','notes','studyNotes','settings'];
const FROM_BALL=/[?&]ball=1/.test(location.search);
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]))}
function toast(t){let e=$('toast');if(!e){e=document.createElement('div');e.id='toast';document.body.appendChild(e)}e.textContent=t;e.className='show';clearTimeout(e._t);e._t=setTimeout(()=>e.className='',1400)}
async function copyText(t){try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy')}catch(_){}a.remove()}toast('Copied ✓')}
// the ball watches this window's title: OPEN_MAIN = "open the full app"
function openFull(page){if(FROM_BALL){document.title='Dragon AI Mini|OPEN_MAIN:'+(page||'chat')}else{window.open('index.html#'+(page||'chat'),'dragon_main')}}
let wantPage=null;
function go(id){wantPage=id}   // tools call this; in the small chat we only offer a button

let chats=[];try{chats=JSON.parse(localStorage.getItem('dragon_chats')||'[]')}catch(e){chats=[]}
let curId=localStorage.getItem('dragon_cur_chat')||null;
const HINT={role:'assistant',welcome:true,content:''};
let chat=[HINT];
{const c=chats.find(x=>x.id===curId);if(c)chat=[HINT,...c.messages];else curId=null}
function saveChats(){while(true){try{localStorage.setItem('dragon_chats',JSON.stringify(chats));return}catch(e){if(chats.length<=1)return;chats.pop()}}}
function persist(){const real=chat.filter(m=>!m.welcome&&!m.content.startsWith('Dragon is thinking'));if(!real.some(m=>m.role==='user'))return;
 try{chats=JSON.parse(localStorage.getItem('dragon_chats')||'[]')}catch(e){}
 let c=chats.find(x=>x.id===curId);if(!c){curId='c_'+Date.now();c={id:curId,title:'',updated:0,messages:[]};chats.unshift(c)}
 c.messages=real;c.updated=Date.now();if(!c.title)c.title=real.find(m=>m.role==='user').content.replace(/^🖼️\s*/,'').replace(/\s+/g,' ').slice(0,48);
 chats.sort((a,b)=>b.updated-a.updated);saveChats();localStorage.setItem('dragon_cur_chat',curId)}
function newChat(){chat=[HINT];curId=null;localStorage.removeItem('dragon_cur_chat');render();$('chatInput').focus()}
function imageIntent(t){let m=t.match(/^\s*\/(?:image|imagine|draw|img)\s+([\s\S]+)/i);if(m)return m[1].trim();
 m=t.match(/^\s*(?:please\s+|can you\s+|could you\s+)?(?:create|generate|make|draw|paint|design)\s+(?:me\s+)?(?:an?\s+|the\s+|some\s+)?(?:image|picture|photo|illustration|drawing|painting|wallpaper|logo|poster|sketch|artwork)\s*(?:of|for|showing|with|:)?\s*([\s\S]*)/i);
 return m&&m[1].trim().length>2?m[1].trim():null}
function imageMessage(p){const url=window.dragonImageUrl(p);return {role:'assistant',imgPrompt:p,content:`![${p.replace(/[\[\]]/g,'').slice(0,80)}](${url})\n\n🎨 ${p.slice(0,120)}`}}
const apiText=c=>String(c).replace(/!\[[^\]]*\]\([^)]*\)/g,'[generated image]').replace(/^🖼️\s*/,'');
function render(){const box=$('messages');const only=chat.length===1&&chat[0].welcome;
 box.innerHTML=only?'<div class="hint">🐉 Ask a quick question.<br>Try <b>/image a sunset</b>, <b>set a 10 minute timer</b>,<br>or <b>make a table of …</b><br><small>Chats are shared with the full app.</small></div>'
 :chat.filter(m=>!m.welcome).map(m=>{const think=m.content.startsWith('Dragon is thinking');const body=m.role==='assistant'?window.dragonFormat(m.content):esc(m.content).replace(/\n/g,'<br>');
  const acts=(m.role==='assistant'&&!think)?`<div class="macts"><button class="mini" onclick="copyText(this.closest('.bubble').innerText.replace('📋','').trim())">📋</button>${m.page?` <button class="mini" onclick="openFull('${esc(m.page)}')">⤢ Open ${esc(m.page)} in full app</button>`:''}<button class="mini" onclick="rateM(${chat.indexOf(m)},1)" title="Good">${m.rated===1?'👍✓':'👍'}</button><button class="mini" onclick="rateM(${chat.indexOf(m)},-1)" title="Wrong">${m.rated===-1?'👎✓':'👎'}</button>${m.learned?`<span title="used what Dragon learned"> 🧠${m.learned}</span>`:''}</div>`:'';
  return `<div class="msg ${m.role==='user'?'user':''}"><div class="bubble${m.role==='assistant'?' md':''}">${body}${m.widgets&&m.widgets.length?`<div class="wgts" data-w="${chat.indexOf(m)}"></div>`:''}${acts}</div></div>`}).join('');
 if(window.dragonMountAll)dragonMountAll(box,chat);
 box.scrollTop=box.scrollHeight}
async function sendChat(){const input=$('chatInput');const text=input.value.trim();if(!text)return;
 const ip=imageIntent(text);chat.push({role:'user',content:text});input.value='';
 if(ip){chat.push(imageMessage(ip));render();persist();return}
 render();await runChat()}
async function runChat(){wantPage=null;chat.push({role:'assistant',content:'Dragon is thinking…'});render();const t0=Date.now(),tick=setInterval(()=>{const l=chat[chat.length-1];if(l&&l.content.startsWith('Dragon is thinking')){l.content='Dragon is thinking… '+Math.round((Date.now()-t0)/1000)+'s';render()}},1000);
 try{const msgs=chat.slice(0,-1).filter(m=>!m.welcome&&!m.content.startsWith('Dragon is thinking')).map(m=>({role:m.role,content:apiText(m.content)}));
  const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:msgs,web:$('webMode').checked,image:null})});
  const d=await r.json();chat.pop();let reply=d.content||d.error||'No response.';
  if(d.error&&/API key/i.test(d.error))reply+='\n\nOpen the **Full app** (⤢) > Settings to add your key.';
  chat.push({role:'assistant',content:reply,page:wantPage||undefined,learned:d.learned||0,widgets:d.widgets&&d.widgets.length?d.widgets:undefined})}
 catch(e){chat.pop();chat.push({role:'assistant',content:'Connection error: '+((e&&e.message)||'check your internet')+'. If this keeps happening, open the Full app > Settings and check your AI key.'})}
 clearInterval(tick);render();persist();$('chatInput').focus()}
$('chatInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendChat()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')window.close()});
render();$('chatInput').focus();

function rateM(i,s){const m=chat[i];if(!m||m.rated||!window.dragonLearn)return;let q='';for(let j=i-1;j>=0;j--)if(chat[j].role==='user'){q=chat[j].content;break}
 if(s>0){dragonLearn.good(q,m.content);m.rated=1;toast('👍 Learned')}
 else{const fix=prompt('What was wrong? Type the correct answer (or leave empty).','');if(fix===null)return;dragonLearn.bad(q,m.content,fix);m.rated=-1;toast('👎 Learned')}
 render();persist()}
