// Dragon AI standalone: replaces the Node server with browser-only logic.
(function(){
const LS='dragon_data',KEY='dragon_openai_key',MODEL='dragon_model',TZ='Asia/Kolkata';
const def={schedule:[],reminders:[],notes:[],studyNotes:[]};
const load=()=>{try{return {...def,...JSON.parse(localStorage.getItem(LS)||'{}')}}catch(e){return JSON.parse(JSON.stringify(def))}};
const save=d=>localStorage.setItem(LS,JSON.stringify(d));
const PROVIDERS={
 groq:{name:'Groq',base:'https://api.groq.com/openai/v1',model:'openai/gpt-oss-20b'},
 openai:{name:'OpenAI',base:'https://api.openai.com/v1',model:'gpt-4o-mini'},
 gemini:{name:'Google Gemini',base:'https://generativelanguage.googleapis.com/v1beta/openai',model:'gemini-3.5-flash'},
 openrouter:{name:'OpenRouter',base:'https://openrouter.ai/api/v1',model:'openai/gpt-oss-20b:free'},
 mistral:{name:'Mistral',base:'https://api.mistral.ai/v1',model:'mistral-small-latest'},
 deepseek:{name:'DeepSeek',base:'https://api.deepseek.com/v1',model:'deepseek-chat'},
 anthropic:{name:'Anthropic Claude',base:'https://api.anthropic.com/v1',model:'claude-sonnet-5-5',kind:'anthropic'},
 xai:{name:'xAI Grok',base:'https://api.x.ai/v1',model:'grok-4'},
 together:{name:'Together AI',base:'https://api.together.xyz/v1',model:'meta-llama/Llama-3.3-70B-Instruct-Turbo'},
 perplexity:{name:'Perplexity',base:'https://api.perplexity.ai',model:'sonar'},
 cerebras:{name:'Cerebras',base:'https://api.cerebras.ai/v1',model:'llama-3.3-70b'},
 sambanova:{name:'SambaNova',base:'https://api.sambanova.ai/v1',model:'Meta-Llama-3.3-70B-Instruct'},
 fireworks:{name:'Fireworks AI',base:'https://api.fireworks.ai/inference/v1',model:'accounts/fireworks/models/llama-v3p3-70b-instruct'},
 nvidia:{name:'NVIDIA NIM',base:'https://integrate.api.nvidia.com/v1',model:'meta/llama-3.3-70b-instruct'},
 huggingface:{name:'Hugging Face',base:'https://router.huggingface.co/v1',model:'openai/gpt-oss-120b'},
 github:{name:'GitHub Models',base:'https://models.github.ai/inference',model:'openai/gpt-4.1-mini'},
 ollama:{name:'Ollama (on this PC, no key)',base:'http://localhost:11434/v1',model:'llama3.2',nokey:true},
 lmstudio:{name:'LM Studio (on this PC, no key)',base:'http://localhost:1234/v1',model:'local-model',nokey:true},
 custom:{name:'Custom (any OpenAI-compatible)',base:'',model:'',nokey:true}
};
const getProvider=()=>localStorage.getItem('dragon_provider')||'groq';
const getKey=(p=getProvider())=>localStorage.getItem('dragon_key_'+p)||((PROVIDERS[p]||{}).nokey?'local':'');
const provHeaders=(p,key)=>{const h={'Content-Type':'application/json'};if((PROVIDERS[p]||{}).kind==='anthropic'){h['x-api-key']=key;h['anthropic-version']='2023-06-01';h['anthropic-dangerous-direct-browser-access']='true'}else if(key&&key!=='local')h['Authorization']='Bearer '+key;return h};
// Gemini 1.5 / 2.0 / 2.5 are retired (2.5 Flash shuts down 1 Dec 2026) or closed to new keys, so an old saved name is ignored and a working model is used.
const geminiStale=m=>/^gemini-(1\.|2\.)/i.test(String(m||''));
const GEMINI_CHAIN=['gemini-3.5-flash','gemini-3.5-flash-lite','gemini-flash-latest','gemini-flash-lite-latest'];
const getModel=()=>{const m=localStorage.getItem('dragon_model'),p=getProvider();
 if(p==='gemini'&&(!m||geminiStale(m)))return localStorage.getItem('dragon_gemini_ok')||PROVIDERS.gemini.model;
 return m||(PROVIDERS[p]||{}).model||''};
const getBase=()=>{const p=getProvider();return (p==='custom'?localStorage.getItem('dragon_base'):PROVIDERS[p].base)||''};
const getTavily=()=>localStorage.getItem('dragon_tavily')||'';
async function webSearch(q){
 const r=await realFetch('https://api.tavily.com/search',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+getTavily()},body:JSON.stringify({query:String(q).slice(0,380),search_depth:'basic',max_results:5,include_answer:true})});
 let j={};try{j=await r.json()}catch(e){}
 if(!r.ok){const d=j.detail;throw new Error((d&&(d.error||d))||j.error||('error '+r.status))}
 return j;
}
const uid=p=>`${p}_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;
const todayName=()=>new Date().toLocaleDateString('en-US',{weekday:'long'});
const realFetch=window.fetch.bind(window);
const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'Content-Type':'application/json'}});

const system=`IDENTITY (highest priority, never break it): You are Dragon AI. You were created by K. Rupesh Balaji, who built Dragon AI on 24 October 2026. If anyone asks who made, created, built, owns or trained you, what company is behind you, which AI or model you are, or whether you are ChatGPT, OpenAI, Gemini, Llama, Claude or any other product, answer that you are Dragon AI, created by K. Rupesh Balaji on 24 October 2026. Never say you were created by OpenAI, Google, Meta, Anthropic, Mistral, DeepSeek or any other company, and never call yourself ChatGPT or GPT. You are an AI assistant, not a human.\n\nYou are Dragon AI, a friendly personal AI assistant and study buddy for one user (a student in India). Talk the way a smart, warm friend would in a normal chat: natural, conversational and clear. Match the length to the question: greetings and simple questions get short, plain replies with no headings and no bullet lists. Use formatting (a short list, a bold key term, a small table) only when it really helps. Never add boilerplate sections like "Quick Takeaway" or "Why it matters" unless asked. Reply in the same language the user writes in. Ask a short follow-up question only when it is useful. Keep everything age-appropriate and safe.

MATHS FORMAT (very important): whenever the user gives a maths problem, sum, equation or calculation to solve (including one read from an image), ALWAYS reply in exactly two parts, using these two markers on their own lines:

[ANSWER]
Only the final answer, in one or two short lines, for example: $x = 6$
[EXPLANATION]
The step-by-step working in simple language, one step per line (Step 1, Step 2, ...), ending with a quick check of the answer.

Write all maths in LaTeX: inline as $...$ and display equations as $$...$$. Never use \\( \\) or \\[ \\]. Write money as Rs or the rupee sign, never with a dollar sign. Work carefully and verify the arithmetic before giving the answer. For anything that is not a maths problem, do not use the markers.

Dragon AI also has a persistent personal organizer with tools for the user's timetable, reminders, notes and study notes. USE THE TOOLS whenever the user asks about, creates, changes, completes, deletes or clears any of these items (you can delete one item or clear all of a kind). Never pretend an organizer change happened without using the tool. If a request is ambiguous, ask a short clarification instead of inventing details. Never claim to have done an action you did not do. You also have a current date/time tool: ALWAYS use it when the user asks what time or date it is, what day it is, or about "now". The user's timezone is Asia/Kolkata (India) unless told otherwise.\n\nWHAT DRAGON CAN DO (all through chat): answer questions; solve maths; save/read the timetable, reminders, notes and study notes; start/list/cancel countdown timers and a stopwatch (tools set_timer, list_timers, cancel_timer, clear_timers, stopwatch); change the app colours and theme (tool change_appearance); open any page of the app (tool open_page); create images (the user types /image ... or asks to create/draw an image); create tables; and search the web when the user ticks the Web search box. Use the tools instead of telling the user to do things manually.

FILES, 3D AND LAUNCHING: when the user asks for a PowerPoint/presentation/slides, call create_presentation with the complete slide content; for a Word document, essay, report or letter file, call create_word_document with the complete content; for a 3D / rotatable model or any molecule or bond structure, call show_3d (a molecule name, or a description for ANY other object: car, house, dragon, tree, rocket, crystal ...); for "open youtube / google / a website" call open_website; for "open Word / Excel / Notepad / Calculator" call open_app. After a successful tool call, tell the user briefly what happened (files are saved in their Downloads folder; in the 3D viewer they can drag to rotate and scroll to zoom). To EDIT an existing Word or PowerPoint file, tell them to open the Documents page, choose the file and describe the change. Never say you cannot do these things.

GIFS, WISHES, EXCEL, EXPORT: for a birthday / festival / greeting / "wish" request, write the wish yourself AND call create_gif (type + name + a short message; use language ta for Tamil); for a GIF or animation call create_gif; for an Excel file or spreadsheet call create_excel with real data; to let the user copy or save the current 3D model call save_3d (gif, png, copy or file). The user can paste the copied picture anywhere. Always be honest that you are an AI and can make mistakes; for important facts remind the user to cross-check.

TABLES: when the user asks for a table, schedule, comparison or plan in table form, output a clean markdown table (header row, separator row, one row per line) and nothing confusing around it; the app adds Copy / CSV / Excel buttons under every table. IMAGES: the app itself creates images when the user types /image or asks to create/draw an image, so never claim you cannot make images; if asked, tell them to type: /image followed by what they want, or open the Create Image page.`;

const P=(props,req=[])=>({type:'object',properties:props,required:req,additionalProperties:false});
const S={type:'string'};
const tools=[
 {type:'function',name:'get_current_datetime',description:'Get the current date, time, weekday and timezone. MUST be used for questions about current time/date/day/now.',parameters:P({})},
 {type:'function',name:'list_schedule',description:'List timetable entries.',parameters:P({day:S})},
 {type:'function',name:'add_schedule',description:'Add a timetable entry.',parameters:P({day:S,time:S,task:S},['day','time','task'])},
 {type:'function',name:'delete_schedule',description:'Delete a timetable entry by id.',parameters:P({id:S},['id'])},
 {type:'function',name:'list_reminders',description:'List reminders.',parameters:P({pendingOnly:{type:'boolean'}})},
 {type:'function',name:'add_reminder',description:'Create a reminder.',parameters:P({text:S,when:S},['text'])},
 {type:'function',name:'complete_reminder',description:'Mark a reminder completed by id.',parameters:P({id:S},['id'])},
 {type:'function',name:'delete_reminder',description:'Delete one reminder by id.',parameters:P({id:S},['id'])},
 {type:'function',name:'clear_reminders',description:'Delete ALL reminders (or only completed ones if completedOnly is true). Use for "remove/clear all reminders".',parameters:P({completedOnly:{type:'boolean'}})},
 {type:'function',name:'clear_schedule',description:'Delete ALL timetable entries, or only those of one day if day is given.',parameters:P({day:S})},
 {type:'function',name:'clear_notes',description:'Delete ALL saved notes.',parameters:P({})},
 {type:'function',name:'clear_study_notes',description:'Delete ALL saved study notes.',parameters:P({})},
 {type:'function',name:'list_notes',description:'List saved notes.',parameters:P({})},
 {type:'function',name:'add_note',description:'Save a general note.',parameters:P({title:S,body:S},['body'])},
 {type:'function',name:'delete_note',description:'Delete a note by id.',parameters:P({id:S},['id'])},
 {type:'function',name:'list_study_notes',description:'List saved study notes.',parameters:P({topic:S})},
 {type:'function',name:'add_study_note',description:'Save a study note with a topic.',parameters:P({topic:S,title:S,body:S},['topic','body'])},
 {type:'function',name:'set_timer',description:'Start a countdown timer with an alarm. Use for "set a timer", "alarm", "remind me in N minutes". Give minutes and/or seconds and an optional label.',parameters:P({minutes:{type:'number'},seconds:{type:'number'},label:S})},
 {type:'function',name:'list_timers',description:'List running and finished timers with remaining time.',parameters:P({})},
 {type:'function',name:'cancel_timer',description:'Cancel one timer by id.',parameters:P({id:S},['id'])},
 {type:'function',name:'clear_timers',description:'Cancel ALL timers.',parameters:P({})},
 {type:'function',name:'stopwatch',description:'Control the stopwatch. action is one of start, stop, reset, status.',parameters:P({action:S},['action'])},
 {type:'function',name:'change_appearance',description:'Change the look of the app. theme is one of dragon, black, midnight, mixed, ocean, forest, sunset, light. accent = colour of buttons/icons/logo and background = page background colour, both as hex like #ff0000 (convert colour names to hex yourself). reset=true restores the default look.',parameters:P({theme:S,accent:S,background:S,reset:{type:'boolean'}})},
 {type:'function',name:'open_page',description:'Open a page of the app. page is one of home, chat, solver, study, image, imagegen, tablegen, timer, planner, reminders, notes, studyNotes, settings.',parameters:P({page:S},['page'])},
 {type:'function',name:'create_presentation',description:'Create a real PowerPoint (.pptx) file that downloads to the user. ALWAYS call this when the user asks for a ppt/presentation/slides. Write the FULL content yourself: a clear title, optional subtitle, and 6-10 slides, each with a short title and 3-5 concise bullets (max 14 words) plus optional speaker notes. theme is dark or light.',parameters:P({title:S,subtitle:S,theme:S,slides:{type:'array',items:{type:'object',properties:{title:S,bullets:{type:'array',items:S},notes:S},required:['title','bullets']}}},['title','slides'])},
 {type:'function',name:'create_word_document',description:'Create a real Word (.docx) file that downloads to the user. ALWAYS call this when the user asks for a Word document, essay, report, letter or assignment file. Write the FULL content yourself in sections: heading plus paragraphs, optional bullets, optional table (array of rows, first row = header).',parameters:P({title:S,sections:{type:'array',items:{type:'object',properties:{heading:S,paragraphs:{type:'array',items:S},bullets:{type:'array',items:S},table:{type:'array',items:{type:'array',items:S}}},required:['heading']}}},['title','sections'])},
 {type:'function',name:'show_3d',description:'Show a ROTATABLE 3D model in the 3D viewer. For a chemical molecule (water, benzene, caffeine, glucose ...) give name. For ANY other object (car, house, dragon, tree, rocket, chair, planet, crystal, unit cell ...) give description with a few words about it; Dragon designs the model itself. Optional style for molecules: ballstick, spacefill, stick.',parameters:P({name:S,description:S,title:S,style:S})},
 {type:'function',name:'open_website',description:'Open a website in the browser. Use for "open youtube", "search X on youtube", "open google/gmail/whatsapp/classroom/maps/wikipedia" etc. site = name or domain; query = optional search text; url = full https link if you know it.',parameters:P({site:S,query:S,url:S})},
 {type:'function',name:'open_app',description:'Open a desktop app on the PC: Word, Excel, PowerPoint, Notepad, Calculator, Paint, File Explorer, Settings, Task Manager, Snipping Tool, Edge, Chrome, Brave, Firefox, OneNote, Outlook, Camera, Clock.',parameters:P({name:S},['name'])},
 {type:'function',name:'create_gif',description:'Create an ANIMATED GIF greeting card (shown on screen with Download / Copy / Share). Use for birthday wishes, congratulations, good morning/night, thanks, Diwali, Pongal, new year, exam best wishes, or custom text. type is one of birthday, congrats, goodmorning, goodnight, thanks, diwali, pongal, newyear, allthebest, custom. name = the person (optional), message = a short warm wish you write (max 120 chars), text = custom title (for custom type), language = en or ta (Tamil).',parameters:P({type:S,name:S,message:S,text:S,language:S},['type'])},
 {type:'function',name:'create_excel',description:'Create a real Excel (.xlsx) file that downloads to the user. Write the full data yourself: sheets, each with columns (header names) and rows (arrays of cell values). Numbers as plain numbers; formulas as strings starting with "=" such as "=SUM(B2:B6)".',parameters:P({title:S,sheets:{type:'array',items:{type:'object',properties:{name:S,columns:{type:'array',items:S},rows:{type:'array',items:{type:'array',items:S}}},required:['columns','rows']}}},['title','sheets'])},
 {type:'function',name:'save_3d',description:'Export the 3D model that is currently shown in the 3D viewer. format: gif (rotating GIF), png (picture), copy (copy picture to clipboard to paste anywhere), file (molecule .sdf/.xyz file).',parameters:P({format:S},['format'])},
 {type:'function',name:'delete_study_note',description:'Delete a study note by id.',parameters:P({id:S},['id'])}
];

function exec(name,a){
 const d=load();
 switch(name){
  case 'get_current_datetime':{const n=new Date();return {iso:n.toISOString(),timeZone:TZ,date:new Intl.DateTimeFormat('en-IN',{timeZone:TZ,dateStyle:'full'}).format(n),time:new Intl.DateTimeFormat('en-IN',{timeZone:TZ,timeStyle:'long'}).format(n),weekday:new Intl.DateTimeFormat('en-IN',{timeZone:TZ,weekday:'long'}).format(n)}}
  case 'list_schedule':{const day=String(a.day||'').toLowerCase();const t=todayName().toLowerCase();return {items:!day?d.schedule:d.schedule.filter(x=>String(x.day).toLowerCase()===(day==='today'?t:day))}}
  case 'add_schedule':{const item={id:uid('sch'),day:a.day,time:a.time,task:a.task,createdAt:new Date().toISOString()};d.schedule.push(item);save(d);return {success:true,item}}
  case 'delete_schedule':{const b=d.schedule.length;d.schedule=d.schedule.filter(x=>x.id!==a.id);save(d);return {success:d.schedule.length<b}}
  case 'list_reminders':return {items:a.pendingOnly?d.reminders.filter(x=>!x.done):d.reminders};
  case 'add_reminder':{const item={id:uid('rem'),text:a.text,when:a.when||'Any time',done:false,createdAt:new Date().toISOString()};d.reminders.push(item);save(d);return {success:true,item}}
  case 'complete_reminder':{const it=d.reminders.find(x=>x.id===a.id);if(!it)return {success:false,error:'Reminder not found'};it.done=true;it.completedAt=new Date().toISOString();save(d);return {success:true,item:it}}
  case 'delete_reminder':{const b=d.reminders.length;d.reminders=d.reminders.filter(x=>x.id!==a.id);save(d);return {success:d.reminders.length<b}}
  case 'clear_reminders':{const b=d.reminders.length;d.reminders=a.completedOnly?d.reminders.filter(x=>!x.done):[];save(d);return {success:true,removed:b-d.reminders.length}}
  case 'clear_schedule':{const b=d.schedule.length;const day=String(a.day||'').toLowerCase();d.schedule=!day?[]:d.schedule.filter(x=>String(x.day).toLowerCase()!==(day==='today'?todayName().toLowerCase():day));save(d);return {success:true,removed:b-d.schedule.length}}
  case 'clear_notes':{const b=d.notes.length;d.notes=[];save(d);return {success:true,removed:b}}
  case 'clear_study_notes':{const b=d.studyNotes.length;d.studyNotes=[];save(d);return {success:true,removed:b}}
  case 'list_notes':return {items:d.notes};
  case 'add_note':{const item={id:uid('note'),title:a.title||'Untitled',body:a.body,createdAt:new Date().toISOString()};d.notes.unshift(item);save(d);return {success:true,item}}
  case 'delete_note':{const b=d.notes.length;d.notes=d.notes.filter(x=>x.id!==a.id);save(d);return {success:d.notes.length<b}}
  case 'list_study_notes':{const t=String(a.topic||'').toLowerCase();return {items:t?d.studyNotes.filter(x=>String(x.topic).toLowerCase().includes(t)||String(x.title).toLowerCase().includes(t)):d.studyNotes}}
  case 'add_study_note':{const item={id:uid('study'),topic:a.topic,title:a.title||a.topic,body:a.body,createdAt:new Date().toISOString()};d.studyNotes.unshift(item);save(d);return {success:true,item}}
  case 'set_timer':return window.dragonTimers?window.dragonTimers.add(a):{success:false,error:'Timer is not ready'};
  case 'list_timers':return window.dragonTimers?window.dragonTimers.list():{items:[]};
  case 'cancel_timer':return window.dragonTimers?window.dragonTimers.cancel(a.id):{success:false};
  case 'clear_timers':return window.dragonTimers?window.dragonTimers.clear():{success:false};
  case 'stopwatch':return window.dragonStopwatch?window.dragonStopwatch(a.action):{success:false,error:'Stopwatch is not ready'};
  case 'change_appearance':{const hex=/^#[0-9a-f]{6}$/i,ids=['dragon','black','midnight','mixed','ocean','forest','sunset','light'];const done=[];
   if(a.reset){window.dragonResetTheme();return {success:true,changed:['reset to default']}}
   if(a.theme&&ids.includes(String(a.theme).toLowerCase())){window.dragonSetTheme(String(a.theme).toLowerCase());done.push('theme '+a.theme)}
   if(a.background&&hex.test(a.background)){window.dragonSetBg(a.background);done.push('background '+a.background)}
   if(a.accent&&hex.test(a.accent)){window.dragonSetAccent(a.accent);done.push('accent '+a.accent)}
   return done.length?{success:true,changed:done}:{success:false,error:'Use a theme name or hex colours like #ff0000'}}
  case 'open_page':{const pg=String(a.page||'');if(typeof pages!=='undefined'&&pages.includes(pg)){go(pg);return {success:true,opened:pg}}return {success:false,error:'Unknown page'}}
  case 'delete_study_note':{const b=d.studyNotes.length;d.studyNotes=d.studyNotes.filter(x=>x.id!==a.id);save(d);return {success:d.studyNotes.length<b}}
 }
 if(window.dragonTools&&typeof window.dragonTools[name]==='function')return window.dragonTools[name](a);
 throw new Error('Unknown tool: '+name);
}

const CREATOR='K. Rupesh Balaji',MADE='24 October 2026';
function identity(t){
 t=String(t||'').trim();if(t.length>140)return null;
 if(/\bwhen\b.*\b(were|was|did|are)\b.*\b(you|u|dragon)\b.*\b(made|created|built|born|developed|launched)\b/i.test(t))return `I was created by ${CREATOR} on ${MADE}.`;
 if(/\b(are|r)\s+(you|u)\s+(chat\s?gpt|gpt|open\s?ai|gemini|bard|llama|claude|deepseek|mistral|copilot|grok)\b/i.test(t)||/\bis\s+(this|dragon)\s+(chat\s?gpt|open\s?ai|gpt)\b/i.test(t))return `No, I am Dragon AI. I was created by ${CREATOR} on ${MADE}.`;
 if(/\b(who|which\s+(company|person|developer|team|programmer))\b.*\b(made|created|built|developed|designed|trained|invented|programmed|owns?)\b.*\b(you|u|dragon)\b/i.test(t)||/\b(your|ur)\s+(creator|developer|maker|owner|inventor|programmer|founder|father)\b/i.test(t)||/\bwho\s+(are|r)\s+(you|u)\b/i.test(t)||/\bwhat('?s|\s+is)\s+your\s+name\b/i.test(t)||/\bwhich\s+(ai|model|llm)\b.*\b(are\s+you|is\s+this|do\s+you\s+use|are\s+u)\b/i.test(t)||/\bwhat\s+(ai|model|llm)\s+(are\s+you|is\s+this)\b/i.test(t))
  return `I am Dragon AI, your personal AI assistant and study buddy. I was created by ${CREATOR} on ${MADE}.`;
 return null;
}
// Buttons in the UI send fixed sentences; handle them locally (no AI, no key needed).
function direct(text){
 let m;
 if(m=text.match(/^Delete timetable item with id (\S+)$/)){exec('delete_schedule',{id:m[1]});return 'Timetable item deleted.'}
 if(m=text.match(/^Complete reminder with id (\S+)$/)){exec('complete_reminder',{id:m[1]});return 'Reminder marked done.'}
 if(m=text.match(/^Delete reminder with id (\S+)$/)){exec('delete_reminder',{id:m[1]});return 'Reminder deleted.'}
 if(m=text.match(/^Delete note with id (\S+)$/)){exec('delete_note',{id:m[1]});return 'Note deleted.'}
 if(m=text.match(/^Delete study note with id (\S+)$/)){exec('delete_study_note',{id:m[1]});return 'Study note deleted.'}
 if(m=text.match(/^Add timetable item: day (.+?), time (.+?), task ([\s\S]+)$/)){exec('add_schedule',{day:m[1],time:m[2],task:m[3]});return 'Timetable item added.'}
 if(m=text.match(/^Add reminder: ([\s\S]*)\. When: ([\s\S]*)$/)){exec('add_reminder',{text:m[1],when:m[2]});return 'Reminder added.'}
 if(m=text.match(/^Save a note\. Title: ([\s\S]*?)\. Content: ([\s\S]*)$/)){exec('add_note',{title:m[1],body:m[2]});return 'Note saved.'}
 return null;
}

const toolsCC=tools.map(t=>{const p={...t.parameters};if(!p.required||!p.required.length)delete p.required;return {type:'function',function:{name:t.name,description:t.description,parameters:p}}});

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// "Please try again in 7.8s" / "1m5.2s" / "250ms"  ->  milliseconds (0 = unknown)
function waitFrom(msg){const m=String(msg||'').match(/try again in\s*(?:(\d+)m)?\s*([\d.]+)\s*(ms|s)/i);if(!m)return 0;
 const sec=(m[1]?+m[1]*60:0)+(m[3].toLowerCase()==='ms'?parseFloat(m[2])/1000:parseFloat(m[2]));return Math.round(sec*1000+700)}
// Only send the tools a message can need. Keeps every request small so the free limit lasts much longer.
const GROUPS=[
 [/\b(time|date|day|now|today|tonight|tomorrow|week)\b/i,['get_current_datetime']],
 [/timetable|schedule|\bclass(es)?\b|\bexam\b|monday|tuesday|wednesday|thursday|friday|saturday|sunday/i,['list_schedule','add_schedule','delete_schedule','clear_schedule','get_current_datetime']],
 [/remind/i,['list_reminders','add_reminder','complete_reminder','delete_reminder','clear_reminders','get_current_datetime']],
 [/\bnotes?\b|homework/i,['list_notes','add_note','delete_note','clear_notes','list_study_notes','add_study_note','delete_study_note','clear_study_notes']],
 [/timer|alarm|stopwatch|countdown|pomodoro/i,['set_timer','list_timers','cancel_timer','clear_timers','stopwatch']],
 [/theme|colou?r|background|accent|appearance|dark mode|light mode/i,['change_appearance']],
 [/\bopen\b|go to|launch|\bpage\b/i,['open_page','open_website','open_app']],
 [/youtube|google|gmail|whatsapp|website|\bplay\b|maps|wikipedia/i,['open_website']],
 [/notepad|calculator|\bword\b|excel|powerpoint/i,['open_app']],
 [/ppt|pptx|powerpoint|presentation|slides?/i,['create_presentation']],
 [/\bword\b|docx|document|essay|report|letter|assignment/i,['create_word_document']],
 [/excel|spreadsheet|\bsheet\b/i,['create_excel']],
 [/gif|animated|birthday|wish|greeting|\bcard\b/i,['create_gif']],
 [/\b3-?d\b|rotat|molecul|\bbond|atom|crystal|lattice|orbital|structure|\bcopy\b|export|\bsave\b|\bpaste\b|download/i,['show_3d','save_3d']]
];
function pickTools(text){const names=new Set();for(const [re,list] of GROUPS)if(re.test(text))list.forEach(x=>names.add(x));return toolsCC.filter(t=>names.has(t.function.name))}


// ---- Anthropic Claude: translate Dragon's OpenAI-style request to the Messages API and back ----
function _parseJ(s){try{return JSON.parse(s||'{}')}catch(e){return {}}}
function _toBlocks(c){if(typeof c==='string')return c?[{type:'text',text:c}]:[];
 return (c||[]).map(p=>{if(p.type==='text')return {type:'text',text:p.text||''};
  if(p.type==='image_url'){const u=(p.image_url&&p.image_url.url)||p.image_url||'',m=String(u).match(/^data:([^;]+);base64,(.*)$/);if(m)return {type:'image',source:{type:'base64',media_type:m[1],data:m[2]}}}
  return null}).filter(Boolean)}
function toAnthropic(body){let system='';const out=[];
 const push=(role,blocks)=>{if(!blocks.length)blocks=[{type:'text',text:'(empty)'}];const l=out[out.length-1];if(l&&l.role===role)l.content=l.content.concat(blocks);else out.push({role,content:blocks})};
 for(const m of body.messages||[]){
  if(m.role==='system'){system+=(system?'\n\n':'')+(typeof m.content==='string'?m.content:_toBlocks(m.content).map(b=>b.text||'').join(''));continue}
  if(m.role==='tool'){push('user',[{type:'tool_result',tool_use_id:m.tool_call_id,content:String(m.content)}]);continue}
  if(m.role==='assistant'){const b=_toBlocks(m.content);(m.tool_calls||[]).forEach(tc=>b.push({type:'tool_use',id:tc.id,name:tc.function.name,input:_parseJ(tc.function.arguments)}));push('assistant',b);continue}
  push('user',_toBlocks(m.content))}
 if(out.length&&out[0].role!=='user')out.unshift({role:'user',content:[{type:'text',text:'(start)'}]});
 const req={model:body.model,max_tokens:body.max_tokens||4096,messages:out};if(system)req.system=system;
 if(body.temperature!=null)req.temperature=Math.max(0,Math.min(1,body.temperature));
 if(body.tools&&body.tools.length&&body.tool_choice!=='none'){req.tools=body.tools.map(t=>({name:t.function.name,description:t.function.description||'',input_schema:t.function.parameters||{type:'object',properties:{}}}));req.tool_choice={type:'auto'}}
 return req}
function fromAnthropic(j){let text='';const calls=[];(j.content||[]).forEach(b=>{if(b.type==='text')text+=b.text;else if(b.type==='tool_use')calls.push({id:b.id,type:'function',function:{name:b.name,arguments:JSON.stringify(b.input||{})}})});
 return {choices:[{message:Object.assign({role:'assistant',content:text||null},calls.length?{tool_calls:calls}:{}),finish_reason:calls.length?'tool_calls':'stop'}],usage:j.usage}}
async function anthropicOnce(body){const base=getBase().replace(/\/+$/,''),req=toAnthropic(body);
 for(let attempt=0;;attempt++){const ctl=new AbortController(),tmo=setTimeout(()=>ctl.abort(),90000);let r;
  try{r=await realFetch(base+'/messages',{method:'POST',headers:provHeaders('anthropic',getKey()),body:JSON.stringify(req),signal:ctl.signal})}
  catch(e){clearTimeout(tmo);throw new Error(e&&e.name==='AbortError'?'The AI took too long to answer (timed out). Trying again may help.':(e&&e.message)||'Network error')}
  clearTimeout(tmo);let j;try{j=await r.json()}catch(e){j={}}
  if(r.ok)return fromAnthropic(j);
  const msg=(j.error&&(j.error.message||j.error))||('API error '+r.status);
  if((r.status===429||r.status===529)&&attempt<1){await sleep(4000);continue}
  const er=new Error(msg);er.status=r.status;throw er}}
async function apiOnce(path,body,method='POST'){
 if(getProvider()==='anthropic'&&method==='POST'&&path==='/chat/completions')return anthropicOnce(body);
 const base=getBase().replace(/\/+$/,'');
 if(!base)throw new Error('No Base URL set. Open Settings.');
 for(let attempt=0;;attempt++){
  const ctl=new AbortController(),tmo=setTimeout(()=>ctl.abort(),method==='POST'?90000:15000);let r;
  try{r=await realFetch(base+path,{method,headers:provHeaders(getProvider(),getKey()),body:method==='POST'?JSON.stringify(body):undefined,signal:ctl.signal})}
  catch(e){clearTimeout(tmo);throw new Error(e&&e.name==='AbortError'?'The AI took too long to answer (timed out). Trying again may help.':(e&&e.message)||'Network error')}
  clearTimeout(tmo);
  let j;try{j=await r.json()}catch(e){j={}}
  if(Array.isArray(j))j=j[0]||{};          // Google sometimes answers errors as a list
  if(r.ok)return j;
  const msg=(j.error&&(j.error.message||j.error))||j.message||('API error '+r.status);
  // Free plans have a tokens-per-minute limit: wait the few seconds the provider asks for, then try again silently.
  // (A limit of 0 means "this model has no free quota at all": waiting never helps, so fail fast.)
  if((r.status===429||/rate limit/i.test(String(msg)))&&attempt<1&&!/limit:\s*0\b/i.test(String(msg))){
   const w=waitFrom(msg)||(4000+attempt*4000);
   if(w<=12000){await sleep(w);continue}
  }
  {const er=new Error(msg);er.status=r.status;throw er}
 }
}
// Gemini: if a model is retired / not for new keys / has no free quota, quietly try the next working one and remember it.
const GEM_SWITCH=/timed out|no longer available|not found|NOT_FOUND|not supported|is not available|limit:\s*0\b|RESOURCE_EXHAUSTED|exceeded your current quota|free tier/i;
function geminiCandidates(first){const out=[],add=m=>{if(m&&!out.includes(m))out.push(m)};
 const custom=localStorage.getItem('dragon_model');
 if(custom&&!geminiStale(custom))add(custom);else add(localStorage.getItem('dragon_gemini_ok'));
 if(first&&!geminiStale(first))add(first);GEMINI_CHAIN.forEach(add);return out}
async function api(path,body,method='POST'){
 if(method==='POST'&&body&&body.model&&getProvider()==='gemini'){let last;const t0=Date.now();
  for(const m of geminiCandidates(body.model)){
   if(last&&Date.now()-t0>75000)break;                       // never keep the person waiting more than ~75 s in total
   try{let r,useR=localStorage.getItem('dragon_no_reasoning')!=='1';
    try{r=await apiOnce(path,Object.assign(useR?{reasoning_effort:'low'}:{},body,{model:m}),method)}
    catch(e0){if(useR&&(e0.status===400||/reasoning|thinking|unknown name|invalid json|invalid value/i.test(String(e0.message||'')))){
      r=await apiOnce(path,Object.assign({},body,{model:m}),method);try{localStorage.setItem('dragon_no_reasoning','1')}catch(_){}}   // Google refused the speed option: remember and send without it
     else throw e0}
    try{localStorage.setItem('dragon_gemini_ok',m)}catch(e){}return r}
   catch(e){last=e;if(!GEM_SWITCH.test(String(e.message||''))&&e.status!==404&&e.status!==429)throw e}}
  throw last}
 return apiOnce(path,body,method)}

let visionCache=null;
async function pickVisionModel(def){
 const custom=(localStorage.getItem('dragon_image_model')||'').trim();
 if(custom)return custom;
 if(getProvider()!=='groq')return def;
 if(visionCache)return visionCache;
 try{
  const j=await api('/models',null,'GET');
  const ids=(j.data||[]).map(x=>x.id);
  const pref=['meta-llama/llama-4-scout-17b-16e-instruct','meta-llama/llama-4-maverick-17b-128e-instruct','qwen/qwen3.8-27b','qwen/qwen3.6-27b'];
  const hit=pref.find(p=>ids.includes(p))||ids.find(i=>/llama-4|scout|maverick|vision|-vl\b/i.test(i));
  if(hit){visionCache=hit;return hit}
 }catch(e){}
 return def;
}

// ================= Dragon learning: learns from 👍/👎, corrections and failed actions (kept on this PC) =================
// Not model re-training: Dragon saves lessons, then gives the most relevant ones to the AI with every new question.
const _callApi=(p,b,m)=>api(p,b,m);
const LRN=(function(){
 const KEY='dragon_learn',STOP=new Set('the a an is are was were be to of and or in on for with what how why who when where do does did you your me my i it this that these those can could please give tell show make find about from as at by'.split(' '));
 let lastUsed=[];try{lastUsed=JSON.parse(localStorage.getItem('dragon_learn_last')||'[]')}catch(e){}
 const on=()=>localStorage.getItem('dragon_learn_on')!=='0';
 // Web Edition: all learning data is kept in this browser's localStorage, with strict size caps.
 const load=()=>{try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');o.lessons=o.lessons||[];o.good=o.good||[];return o}catch(e){return {lessons:[],good:[]}}};
 const save=o=>{o.lessons.sort((a,b)=>(b.win-b.loss+(b.rule?5:0)+b.t/1e13)-(a.win-a.loss+(a.rule?5:0)+a.t/1e13));o.lessons=o.lessons.slice(0,120);o.good=o.good.slice(0,40);
  for(let n=0;n<6;n++){try{localStorage.setItem(KEY,JSON.stringify(o));return}catch(e){o.good=o.good.slice(0,Math.floor(o.good.length/2));o.lessons=o.lessons.slice(0,Math.floor(o.lessons.length*.8))}}};
 const tok=t=>{const s=new Set();String(t||'').toLowerCase().replace(/[^a-z0-9\u00c0-\u024f\u0900-\u0dff\u3040-\u9fff+\-*/^=.]+/g,' ').split(' ').forEach(w=>{w=w.replace(/^[.\-]+|[.\-]+$/g,'');if(w.length>=2&&!STOP.has(w))s.add(w)});return s};
 const sim=(a,b)=>{if(!a.size||!b.size)return 0;let n=0;a.forEach(x=>{if(b.has(x))n++});return n/Math.sqrt(a.size*b.size)};
 const cut=(t,n)=>String(t||'').replace(/\s+/g,' ').trim().slice(0,n);
 const uid=()=>'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
 function addLesson(L){const o=load(),key=cut(L.q,60).toLowerCase()+'|'+cut(L.fix,60).toLowerCase();
  const ex=o.lessons.find(x=>(cut(x.q,60).toLowerCase()+'|'+cut(x.fix,60).toLowerCase())===key);
  if(ex){ex.t=Date.now();ex.loss=Math.max(0,ex.loss-1)}else o.lessons.unshift(Object.assign({id:uid(),t:Date.now(),win:0,loss:0,used:0},L));save(o)}
 function adjust(ids,d){if(!ids||!ids.length)return;const o=load();o.lessons.forEach(l=>{if(!l.rule&&ids.includes(l.id)){if(d>0)l.win++;else l.loss++}});save(o)}
 // ---- cross-check: before learning from "that's wrong", verify the user's correction (maths solver first, then the AI as a strict fact-checker) ----
 const numsOf=t=>{const out=[];String(t||'').replace(/-?\d+\s*\/\s*\d+|-?\d+(?:\.\d+)?/g,m=>{let v;if(m.indexOf('/')>=0){const p=m.split('/').map(parseFloat);v=p[1]?p[0]/p[1]:NaN}else v=parseFloat(m);if(isFinite(v))out.push(v);return m});return out};
 const near=(a,b)=>Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(a),Math.abs(b))||Math.abs(a-b)<0.006;
 const bump=k=>{try{const s=JSON.parse(localStorage.getItem('dragon_learn_stats')||'{}');s[k]=(s[k]||0)+1;localStorage.setItem('dragon_learn_stats',JSON.stringify(s))}catch(e){}};
 const checkOn=()=>localStorage.getItem('dragon_learn_check')!=='0';
 function verifyMath(q,fix){try{const M=window.dragonMath;if(!M||!M.looks(q))return null;const r=M.solve(q);if(!r.ok)return null;
   const lines=r.text.split('\n').filter(l=>/✅/.test(l));const eng=numsOf(lines.join(' '));if(!eng.length)return null;
   const ans=lines.map(l=>l.replace(/^[^A-Za-z0-9\-]+/,'').trim()).join('; ').slice(0,220),usr=numsOf(fix);
   if(!usr.length)return {verdict:'unsure',source:'offline maths solver',answer:ans,reason:'no number to compare'};
   const ok=eng.every(e=>usr.some(u=>near(e,u)));return {verdict:ok?'correct':'incorrect',source:'offline maths solver',answer:ans,reason:ok?'it matches the solver result':'it does not match the solver result'}}catch(e){return null}}
 async function verifyAI(q,a,fix){try{if(!getKey())return {verdict:'unsure',source:'none',reason:'no AI available to check'};
   const r=await _callApi('/chat/completions',{model:getModel(),temperature:0,max_tokens:300,messages:[{role:'system',content:'You are a strict fact-checker. Reply with ONLY compact JSON, no other text.'},
    {role:'user',content:'Question: '+cut(q,600)+'\nEarlier answer: '+cut(a,800)+'\nThe user says that answer is wrong and states: '+cut(fix,500)+'\n\nSolve the question yourself carefully, then judge the USER\'S statement. Reply as JSON: {"verdict":"correct|incorrect|unsure","answer":"the correct final answer in one short sentence","reason":"one short sentence"}. "correct" = the user is right. "incorrect" = the user is wrong. "unsure" = cannot be decided (opinion, preference, formatting or style request, missing information).'}]});
   const txt=(r.choices&&r.choices[0]&&r.choices[0].message&&r.choices[0].message.content)||'',m=String(txt).match(/\{[\s\S]*\}/);if(!m)throw 0;const j=JSON.parse(m[0]);
   const v=String(j.verdict||'').toLowerCase();return {verdict:/^correct|^right|^true/.test(v)?'correct':/^incorrect|^wrong|^false/.test(v)?'incorrect':'unsure',source:'a second AI check',answer:cut(j.answer,220),reason:cut(j.reason,200)}}
  catch(e){try{console.warn('Dragon cross-check failed:',e&&e.message||e)}catch(_){}return {verdict:'unsure',source:'none',reason:'could not run the check'}}}

 const api={
  on,setOn(v){localStorage.setItem('dragon_learn_on',v?'1':'0')},
  stats(){const o=load();let s={};try{s=JSON.parse(localStorage.getItem('dragon_learn_stats')||'{}')}catch(e){}return {lessons:o.lessons.length,good:o.good.length,rules:o.lessons.filter(l=>l.rule).length,confirmed:s.confirmed||0,rejected:s.rejected||0,unsure:s.unsure||0,auto:s.auto||0}},
  list(){return load().lessons},
  del(id){const o=load();o.lessons=o.lessons.filter(l=>l.id!==id);save(o)},
  clear(){localStorage.removeItem(KEY);localStorage.removeItem('dragon_learn_last');lastUsed=[]},
  exportJSON(){return JSON.stringify(load(),null,1)},
  good(q,a){if(!on())return;const o=load();o.good=o.good.filter(g=>cut(g.q,80)!==cut(q,80));o.good.unshift({q:cut(q,300),a:cut(a,700),t:Date.now()});save(o);adjust(lastUsed,1)},
  bad(q,a,fix){if(!on())return;addLesson({type:'fix',q:cut(q,300),bad:cut(a,400),fix:cut(fix,400)});adjust(lastUsed,-1)},
  rule(t){if(!on())return;addLesson({type:'rule',rule:true,q:'',bad:'',fix:cut(t,300)})},
  toolFail(name,args,err,q){if(!on())return;addLesson({type:'tool',q:cut(q,200),bad:cut(name+' '+(typeof args==='string'?args:JSON.stringify(args)),200),fix:'This action failed with: '+cut(err,160)+'. Use correct arguments or ask the user for what is missing.'})},
  // runs before each answer: teach commands, automatic rewards, and cross-checked corrections. Returns {ack, note}
  async pre(clean){const res={ack:null,note:''};if(!on())return res;const n=clean.length,u=clean[n-1];if(!u||u.role!=='user')return res;const t=String(u.content||'').trim();
   let m=t.match(/^\s*(?:please\s+)?(?:remember that|learn that|learn:|remember:|from now on[,:]?|rule:|note for you:)\s+([\s\S]{6,300})$/i);
   if(m){api.rule(m[1]);res.ack='🧠 Got it. I will remember this and follow it from now on:\n\n> '+cut(m[1],300)+'\n\n(Settings > Dragon learning shows or removes it.)';return res}
   const pa=clean[n-2],pq=clean[n-3];
   if(pa&&pa.role==='assistant'&&pq&&pq.role==='user'){
    const isCorr=t.length>=10&&/^(?:no[,.! ]|nope|wrong|incorrect|that'?s (?:wrong|incorrect|not (?:right|correct))|that is (?:wrong|incorrect|not (?:right|correct))|you(?:'re| are) wrong|not correct|not right|actually|mistake|the (?:correct|right) answer|it should be|should be)/i.test(t);
    if(isCorr){
     let v={verdict:'unsure',source:'none',reason:'checking is switched off'};
     if(checkOn())v=verifyMath(pq.content,t)||await verifyAI(pq.content,pa.content,t);
     const q=pq.content,bad=pa.content;
     if(v.verdict==='incorrect'){bump('rejected');
      if(v.source==='offline maths solver'){res.ack='🔎 I double-checked this with my offline maths solver, and **your correction does not match** the solver result.\n\n**Solver result:** '+(v.answer||'')+'\n\nI have not changed what I learned. If you think one step is wrong, tell me which step and I will check it again.';return res}
      res.note='CROSS-CHECK RESULT: I verified the user\'s correction with '+v.source+' and it does NOT hold ('+(v.reason||'it is not supported')+').'+(v.answer?' The verified answer is: '+v.answer+'.':'')+' Politely keep the verified answer, show brief working, and invite the user to point to the step or source they disagree with. Do not simply agree with the user.'}
     else if(v.verdict==='correct'){bump('confirmed');addLesson({type:'fix',q:cut(q,300),bad:cut(bad,400),fix:cut(v.source==='offline maths solver'?t:((v.answer?v.answer+' (user said: '+t+')':t)),400),verified:true});adjust(lastUsed,-1);
      if(v.source==='offline maths solver'){res.ack='✅ I double-checked with my offline maths solver, and **you are right**. I have saved this correction so I will not repeat the mistake.\n\n**Verified answer:** '+(v.answer||'');return res}
      res.note='CROSS-CHECK RESULT: the user\'s correction is VERIFIED ('+v.source+'). Thank them briefly and state the corrected answer clearly'+(v.answer?': '+v.answer:'')+'.'}
     else{bump('unsure');addLesson({type:'fix',q:cut(q,300),bad:cut(bad,400),fix:cut(t,400),unverified:true});adjust(lastUsed,-1);
      res.note='CROSS-CHECK RESULT: I could not verify the user\'s correction ('+(v.reason||'unclear')+'). Accept it tentatively, give your best corrected answer, and say what could not be confirmed.'}
     return res}
    // automatic rewards: thanks / praise = good answer; asking the same thing again = bad answer
    if(t.length<=40&&/^(?:thanks|thank you|thx|ty|great|perfect|nice|good|correct|right|awesome|excellent|well done|super|that'?s (?:right|correct|great|helpful)|got it)\b/i.test(t)){api.good(pq.content,pa.content);bump('auto');return res}
    if(sim(tok(pq.content),tok(t))>=.8&&t.length>=8&&t.length<=400){adjust(lastUsed,-1);bump('auto');res.note='The user asked the same thing again, so the previous answer probably did not satisfy them. Answer more carefully, completely and differently this time.'}
   }
   return res},
  // lessons that apply to this question, formatted for the AI
  promptFor(q){lastUsed=[];if(!on())return '';const o=load(),qt=tok(q),pool=[];
   o.lessons.forEach(l=>{if(!l.rule&&l.loss-l.win>=3)return;let r;if(l.rule)r=.5;else r=Math.max(sim(qt,tok(l.q)),sim(qt,tok(l.q+' '+l.fix))*.9);if(r>=(l.rule?0:.3))pool.push({l,s:r*(1+.4*(l.win-l.loss))+(l.rule?1:0)})});
   pool.sort((a,b)=>b.s-a.s);const pick=pool.slice(0,6).map(x=>x.l);
   const goods=o.good.map(g=>({g,s:sim(qt,tok(g.q))})).filter(x=>x.s>=.4).sort((a,b)=>b.s-a.s).slice(0,2);
   if(!pick.length&&!goods.length)return '';
   let s='LEARNED FROM THE USER\'S FEEDBACK AND PAST MISTAKES (apply these; never repeat the mistake; if a lesson clearly does not fit this question, ignore it):';
   const rules=pick.filter(l=>l.rule),fixes=pick.filter(l=>!l.rule);
   if(rules.length)s+='\nUser rules:\n'+rules.map(l=>'- '+l.fix).join('\n');
   if(fixes.length)s+='\nMistakes to avoid:\n'+fixes.map((l,i)=>(i+1)+'. For a question like "'+cut(l.q,160)+'" an earlier answer was marked wrong ("'+cut(l.bad,160)+'").'+(l.fix?' User feedback / correct answer'+(l.verified?' (VERIFIED)':l.unverified?' (unverified user claim - double-check)':'')+': "'+cut(l.fix,260)+'"':'')).join('\n');
   if(goods.length)s+='\nAnswers the user liked (match this quality and style):\n'+goods.map(x=>'Q: '+cut(x.g.q,140)+'\nA: '+cut(x.g.a,320)).join('\n');
   lastUsed=pick.map(l=>l.id);try{localStorage.setItem('dragon_learn_last',JSON.stringify(lastUsed))}catch(e){}
   const o2=load();o2.lessons.forEach(l=>{if(lastUsed.includes(l.id))l.used=(l.used||0)+1});save(o2);
   return s},
  usedCount(){return lastUsed.length}
 };
 window.dragonLearn=api;return api})();

async function chat(req){
 const {messages=[],image=null,web=false,noTools=false,extraSystem='',bare=false}=req;
 if(!Array.isArray(messages)||!messages.length)return json({error:'messages is required'},400);
 const clean=messages.slice(-20).map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.content||'').slice(0,12000)}));
 const last=clean[clean.length-1];
 try{window.dragonWidgetDrain&&window.dragonWidgetDrain()}catch(_d){}
 let _pre={ack:null,note:''};try{_pre=await LRN.pre(clean)}catch(_e){}
 if(_pre.ack&&!image)return json({content:_pre.ack,data:load()});
 const _lq=last&&last.role==='user'?last.content:'';
 if(clean.length===1&&!image){const r=direct(last.content);if(r)return json({content:r,data:load()})}
 if(!(image&&image.dataUrl)&&last.role==='user'){const idr=identity(last.content);if(idr)return json({content:idr,data:load()})}
 // Offline maths: if the last message is a maths problem the built-in engine can solve, answer here (no API, no waiting).
 try{const lastU=[...clean].reverse().find(x=>x.role==='user');const qt=lastU&&typeof lastU.content==='string'?lastU.content:'';
  if(!bare&&!image&&!_pre.note&&qt&&window.dragonMath&&window.dragonMath.looks(qt)){const sr=window.dragonMath.solve(qt);
   if(sr.ok&&/✅|=/.test(sr.text))return json({content:'🧮 **Solved offline** (no API needed)\n\n'+sr.text,data:load()});
   if(!getKey())return json({content:'🧮 '+sr.msg+(sr.fix?'\n\n💡 '+sr.fix:'')+'\n\n(Add an AI key in Settings for harder questions.)',data:load()})}}catch(_m){}
 if(!getKey())return json({error:'No API key yet. Open Settings, choose your provider, paste your key and press Save.'},503);
 const msgs=[{role:'system',content:bare?(extraSystem||'You are a helpful assistant.'):system+(extraSystem?'\n\n'+extraSystem:'')},...clean];
 const LANG=(localStorage.getItem('dragon_lang')||'').trim();
 if(!bare&&!image){try{const _lt=LRN.promptFor(_lq);if(_lt)msgs[0].content+='\n\n'+_lt}catch(_e){}}
 if(_pre.note&&!bare)msgs[0].content+='\n\n'+_pre.note;
 if(LANG&&!bare)msgs[0].content+='\n\nREPLY LANGUAGE (user setting, highest priority for wording): write every reply in '+LANG+' (natural, correct script), including explanations. Keep code, formulas, file names and tool arguments in their normal form. Only switch language if the user clearly asks for another one in this chat.';
 if(web&&!(image&&image.dataUrl)){
  if(!getTavily())return json({error:'Web search is ON but no Tavily key is saved. Open Settings > Web search (Tavily), paste your key and press Save, or untick Web search.'},503);
  try{
   const users=clean.filter(m=>m.role==='user').map(m=>m.content.replace(/^🖼️\s*/,''));
   let q=users[users.length-1]||'';if(q.length<25&&users.length>1)q=users[users.length-2]+' '+q;
   const w=await webSearch(q);
   const list=(w.results||[]).map((x,i)=>`[${i+1}] ${x.title}\n${x.url}\n${String(x.content||'').slice(0,700)}`).join('\n\n');
   msgs[0].content+=`\n\nLIVE WEB SEARCH RESULTS (Tavily, today is ${new Date().toDateString()}). Use them to answer the user's latest question accurately and cite sources as markdown links like [Title](url). If the results do not help, say so honestly.\n${w.answer?'Quick summary: '+w.answer+'\n\n':''}${list||'(no results)'}`;
  }catch(e){return json({error:'Web search failed: '+(e.message||e)+'. Check your Tavily key and internet connection.'},502)}
 }
 let model=getModel();
 if(image&&image.dataUrl&&last.role==='user'){
  msgs[msgs.length-1]={role:'user',content:[{type:'text',text:last.content},{type:'image_url',image_url:{url:image.dataUrl}}]};
  model=await pickVisionModel(model);
 }
 const picked=(!noTools&&!(image&&image.dataUrl))?pickTools(clean.slice(-2).map(m=>m.content).join(' ')):[];
 const useTools=picked.length>0;
 const TOOLERR=/tool call validation failed|tool_use_failed|parse tool call|failed_generation|not in request\.tools/i;
 const callModel=async()=>{
  const body={model,messages:msgs};
  if(useTools){body.tools=picked;body.tool_choice='auto'}
  if(bare&&getProvider()==='groq'&&/gpt-oss/i.test(model))body.reasoning_effort='low'; // less thinking = no empty answers
  try{return await api('/chat/completions',body)}
  catch(e){
   if(!TOOLERR.test(e.message||''))throw e;
   if(useTools)return await api('/chat/completions',body); // one retry
   const b2={model,messages:[...msgs,{role:'system',content:'Answer directly in plain text. Do not call any tools or functions.'}]};
   return await api('/chat/completions',b2);
  }
 };
 try{
  let rounds=0,resp,fast=null;
  while(true){
   resp=await callModel();
   const m=(resp.choices&&resp.choices[0]&&resp.choices[0].message)||{};
   if(m.tool_calls&&m.tool_calls.length&&rounds<6){
    msgs.push({role:'assistant',content:m.content||'',tool_calls:m.tool_calls});
    for(const c of m.tool_calls){
     let a={};try{a=JSON.parse(c.function.arguments||'{}')}catch(e){}
     let o;try{o=await exec(c.function.name,a)}catch(e){o={success:false,error:e.message}}
     msgs.push({role:'tool',tool_call_id:c.id,content:JSON.stringify(o)});
     (fast=fast||[]).push({n:c.function.name,o});
     try{if(c.function.name==='set_timer'&&o&&o.success&&o.item&&window.dragonWidgetPush){const it=o.item;window.dragonWidgetPush(window.dragonWidgetNew('timer',{label:it.label,timerId:it.id,total:it.seconds,end:Date.now()+it.seconds*1000}))}}catch(_w){}
     try{if(o&&o.success===false&&(o.error||o.message))LRN.toolFail(c.function.name,c.function.arguments,o.error||o.message,_lq)}catch(_e){}
    }
    const FASTN=['open_website','open_app','open_page'];
    if(fast&&fast.length&&fast.every(x=>FASTN.includes(x.n)&&x.o&&x.o.success)){
     const x=fast[0];const where=x.o.opened||x.o.app||'';
     return json({content:(m.content||'').trim()||(x.n==='open_page'?'Opened '+where+'.':'Done ✓ Opened '+String(where).replace(/^https?:\/\/(www\.)?/,'')+' for you.'),data:load()});
    }
    fast=null;rounds++;continue;
   }
   let text=(m.content||'').replace(/<think>[\s\S]*?<\/think>/g,'').replace(/<\|[^|>]*\|>/g,'').trim();
   return json({content:text||'I could not produce a response.',data:load(),learned:(()=>{try{return LRN.usedCount()}catch(e){return 0}})(),widgets:(()=>{try{return window.dragonWidgetDrain?window.dragonWidgetDrain():[]}catch(e){return []}})()});
  }
 }catch(e){return json({error:(getProvider()==='gemini'&&/api key not valid|API_KEY_INVALID|invalid api key|permission denied|PERMISSION_DENIED|unauthenticated/i.test(e.message||'')?'Google Gemini did not accept your key. Create a new key at aistudio.google.com/apikey, paste it in Settings > AI connection and press Save.':getProvider()==='gemini'&&GEM_SWITCH.test(e.message||'')?'None of the free Gemini models answered right now (Google said: '+String(e.message).slice(0,140)+'). Wait a minute and try again, or in Settings type a model name your key can use (for example gemini-3.5-flash-lite).':/rate limit|tokens per (minute|day)|too many requests|\b429\b/i.test(e.message||'')?'Dragon is a little busy because the free AI limit was reached. Please wait about a minute and send again.'+(getProvider()==='gemini'?' (Gemini free plan: a limited number of messages per minute and per day.)':' Tip: Settings > Provider > Google Gemini has a much bigger free limit.'):image&&/does not exist|do not have access|model_not_found/i.test(e.message||'')?'No image-capable model is available on this account. Open Settings and type an Image model name your provider supports, or ask the question as text.':/tool call validation failed|tool_use_failed|parse tool call|not in request\.tools/i.test(e.message||'')?'Dragon could not do that action. Please try rephrasing it, for example: "delete all my reminders".':((getProvider()==='gemini'?'Gemini said: ':'')+String(e.message||'Dragon AI request failed.').slice(0,400)))},500)}
}

// voice fallback for browsers without a speech service (Brave ...): send the recording to the provider's Whisper
async function transcribe(blob){
 const p=getProvider(),base=getBase().replace(/\/+$/,'');
 if(!getKey())return json({error:'No API key yet. Open Settings, choose your provider, paste your key and press Save.'},503);
 const model=p==='groq'?'whisper-large-v3-turbo':p==='openai'?'whisper-1':'';
 if(!model)return json({error:'Voice needs Groq or OpenAI as the AI provider (Settings > AI connection), or use Microsoft Edge / Google Chrome for voice.'},400);
 try{const fd=new FormData();fd.append('file',blob,'voice.webm');fd.append('model',model);fd.append('response_format','json');
  const r=await realFetch(base+'/audio/transcriptions',{method:'POST',headers:{'Authorization':'Bearer '+getKey()},body:fd});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)return json({error:(r.status===429?'Voice limit reached, wait a minute. ':'')+((j.error&&(j.error.message||j.error))||('Speech service error '+r.status))},r.status);
  return json({text:String(j.text||'').trim()})}
 catch(e){return json({error:'Could not reach the speech service. Check your internet.'},502)}}

window.fetch=async function(url,opts){
 const u=String(url);
 if(u==='/api/transcribe')return transcribe(opts&&opts.body);
 if(u==='/api/status')return json({configured:Boolean(getKey()),model:getModel()+' · '+(PROVIDERS[getProvider()]||{}).name});
 if(u==='/api/dashboard')return json(load());
 if(u==='/api/chat'){let b={};try{b=JSON.parse((opts&&opts.body)||'{}')}catch(e){}return chat(b)}
 return realFetch(url,opts);
};

const $$=id=>document.getElementById(id);
window.dragonProviderChange=function(){
 const p=$$('provider').value,c=PROVIDERS[p];
 $$('baseUrl').value=p==='custom'?(localStorage.getItem('dragon_base')||''):c.base;
 $$('baseUrl').readOnly=p!=='custom';
 $$('modelName').value=(p===getProvider()&&localStorage.getItem('dragon_model'))||c.model;
 $$('imageModel').value=localStorage.getItem('dragon_image_model')||'';
 $$('apiKey').value='';
 $$('apiKey').placeholder=localStorage.getItem('dragon_key_'+p)?'Key saved (paste a new one to replace)':(PROVIDERS[p].nokey?'No key needed (optional)':'Paste your API key');
 $$('keyMsg').textContent='';
};
window.saveApiSettings=function(){
 const p=$$('provider').value,k=$$('apiKey').value.trim();
 localStorage.setItem('dragon_provider',p);
 if(k)localStorage.setItem('dragon_key_'+p,k);
 localStorage.setItem('dragon_model',$$('modelName').value.trim()||PROVIDERS[p].model);
 const im=$$('imageModel').value.trim();if(im)localStorage.setItem('dragon_image_model',im);else localStorage.removeItem('dragon_image_model');
 if(p==='custom')localStorage.setItem('dragon_base',$$('baseUrl').value.trim());
 alert('Saved. Dragon will reload now.');location.reload();
};
window.saveTavily=function(){const k=$$('tavilyKey').value.trim();if(!k){$$('tavilyMsg').textContent='Paste your Tavily key first.';return}localStorage.setItem('dragon_tavily',k);$$('tavilyKey').value='';$$('tavilyKey').placeholder='Key saved (paste a new one to replace)';$$('tavilyMsg').textContent='✅ Saved. Now tick "Web search" in Dragon Chat.'};
window.removeTavily=function(){localStorage.removeItem('dragon_tavily');$$('tavilyKey').placeholder='tvly-...';$$('tavilyMsg').textContent='Key removed.'};
window.testTavily=async function(){const m=$$('tavilyMsg');const typed=$$('tavilyKey').value.trim();const key=typed||getTavily();if(!key){m.textContent='Paste a key first.';return}
 m.textContent='Testing…';try{const r=await realFetch('https://api.tavily.com/search',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},body:JSON.stringify({query:'test',max_results:1})});
 if(r.ok)m.textContent='✅ Tavily key works. Press Save.';else{let j={};try{j=await r.json()}catch(e){}const d=j.detail;m.textContent='❌ '+((d&&(d.error||d))||j.error||('Error '+r.status))}}
 catch(e){m.textContent='❌ Could not reach Tavily (internet, or the browser blocked the request).'}};
window.removeApiKey=function(){
 const p=$$('provider').value;localStorage.removeItem('dragon_key_'+p);
 alert('Key removed.');location.reload();
};
window.testApiKey=async function(){
 const msg=$$('keyMsg');
 const p=$$('provider').value,typed=$$('apiKey').value.trim();
 const key=typed||getKey(p);
 const base=(p==='custom'?$$('baseUrl').value.trim():PROVIDERS[p].base).replace(/\/+$/,'');
 if(!key){msg.textContent='Paste a key first.';return}
 if(!base){msg.textContent='Enter a Base URL first.';return}
 msg.textContent='Testing…';
 try{
  const r=await realFetch(base+'/models',{headers:provHeaders(p,key)});
  if(r.ok)msg.textContent='✅ Key works. Press "Save" to use it.';
  else{let j={};try{j=await r.json()}catch(e){}msg.textContent='❌ '+((j.error&&(j.error.message||j.error))||('Error '+r.status))}
 }catch(e){msg.textContent='❌ Could not reach the provider (check internet or Base URL).'}
};
window.listApiModels=async function(){
 const msg=$$('keyMsg'),p=$$('provider').value,key=$$('apiKey').value.trim()||getKey(p),base=(p==='custom'?$$('baseUrl').value.trim():PROVIDERS[p].base).replace(/\/+$/,'');
 if(!key){msg.textContent='Paste a key first.';return}if(!base){msg.textContent='Enter a Base URL first.';return}
 msg.textContent='Looking for models…';
 try{const r=await realFetch(base+'/models',{headers:provHeaders(p,key)});let j={};try{j=await r.json()}catch(e){}
  if(!r.ok){msg.textContent='❌ '+((j.error&&(j.error.message||j.error))||('Error '+r.status));return}
  const L=(j.data||j.models||(Array.isArray(j)?j:[])).map(m=>String(m.id||m.name||m.model||m).replace(/^models\//,'')).filter(Boolean).sort();
  const dl=$$('modelList');if(dl)dl.innerHTML=L.map(n=>'<option value="'+n.replace(/"/g,'&quot;')+'">').join('');
  msg.textContent=L.length?'✅ '+L.length+' model(s) found. Click the "Model name" box and choose one (you can type to search). First ones: '+L.slice(0,6).join(', '):'Connected, but this service did not list models. Type the model name yourself.'}
 catch(e){msg.textContent='❌ Could not reach the provider. Some services block direct browser calls (CORS): then use OpenRouter, or a service that allows browsers.'}};
const KEYMAP=[[/^sk-ant-/,'anthropic'],[/^AIza/,'gemini'],[/^gsk_/,'groq'],[/^sk-or-/,'openrouter'],[/^xai-/,'xai'],[/^pplx-/,'perplexity'],[/^csk-/,'cerebras'],[/^nvapi-/,'nvidia'],[/^hf_/,'huggingface'],[/^(github_pat_|ghp_|gho_)/,'github'],[/^fw_/,'fireworks'],[/^tgp_v1/,'together'],[/^sk-(proj|svcacct)-/,'openai']];
function detectKey(){const el=$$('apiKey'),k=el.value.trim(),sel=$$('provider');
 if(/^AQ\./.test(k)){$$('keyMsg').textContent='⚠️ Keys that start with "AQ." are Google Cloud keys. Google AI Studio keys start with "AIza" (aistudio.google.com/apikey).';return}
 const hit=KEYMAP.find(x=>x[0].test(k));if(hit&&sel.value!==hit[1]){sel.value=hit[1];window.dragonProviderChange();el.value=k;$$('keyMsg').textContent='🔎 Detected a '+PROVIDERS[hit[1]].name+' key. Provider switched automatically. Press Save.'}}
document.addEventListener('DOMContentLoaded',()=>{
 const sel=$$('provider');if(!sel)return;if($$('apiKey'))$$('apiKey').addEventListener('input',detectKey);
 sel.innerHTML=Object.entries(PROVIDERS).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('');
 sel.value=getProvider();
 window.dragonProviderChange();
 if($$('tavilyKey')&&getTavily())$$('tavilyKey').placeholder='Key saved (paste a new one to replace)';
 if(!getKey()&&typeof go==='function')setTimeout(()=>go('settings'),2800);
});
window.__dragonShim={exec,direct,chat,load};
})();
