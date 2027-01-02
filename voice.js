// Dragon AI — voice engine (read-aloud + voice input).
// Why this file exists:
//  * Laptop browsers (Chrome / Edge) load speech voices late and silently drop speech when
//    speak() runs too early, right after cancel(), with a missing voice, or for very long replies.
//  * This engine waits for the voices, splits long text into short chunks, retries without a
//    named voice when one fails, unlocks audio on the first click / key press, and recovers when
//    the browser forgets to fire "end".
//  * It emits window "dragon-voice" events (start / chunk / boundary / end / error /
//    listen-start / listen-word / listen-end) so the HUD orb, equaliser and caption move exactly
//    with the real voice — and stop the instant the voice stops.
(function(){
  const synth=window.speechSynthesis,Utter=window.SpeechSynthesisUtterance;
  const canSpeak=!!(synth&&Utter);
  const emit=(type,detail)=>{try{window.dispatchEvent(new CustomEvent('dragon-voice',{detail:Object.assign({type},detail||{})}))}catch(e){}};
  const say=t=>{try{if(typeof toast==='function')toast(t);else console.log(t)}catch(e){}};

  // ---------- voices (loaded asynchronously in Chrome / Edge) ----------
  let voices=[];
  function loadVoices(){
    if(!canSpeak)return voices;
    try{const v=synth.getVoices();if(v&&v.length)voices=v}catch(e){}
    return voices;
  }
  if(canSpeak){
    loadVoices();
    try{synth.addEventListener('voiceschanged',loadVoices)}catch(e){try{synth.onvoiceschanged=loadVoices}catch(_){}}
    [120,600,1800,3500].forEach(ms=>setTimeout(loadVoices,ms));
  }
  const normLang=v=>String((v&&v.lang)||'').toLowerCase().replace('_','-');
  function pickVoice(lang){
    const list=loadVoices();
    if(!list.length)return null;
    const L=String(lang||'en-IN').toLowerCase(),base=L.split('-')[0];
    const score=v=>{
      const vl=normLang(v);let s=0;
      if(vl===L)s+=8;else if(vl.split('-')[0]===base)s+=4;
      if(v.localService)s+=3;
      if(v.default)s+=1;
      if(/natural|neural/i.test(v.name||''))s+=1;
      return s;
    };
    const same=list.filter(v=>normLang(v).split('-')[0]===base);
    const pool=same.length?same:list;
    return pool.slice().sort((a,b)=>score(b)-score(a))[0]||null;
  }

  // ---------- split long replies into short, speakable chunks ----------
  function chunkText(text,maxLen){
    maxLen=maxLen||170;
    const clean=String(text==null?'':text).replace(/\s+/g,' ').trim();
    if(!clean)return [];
    if(clean.length<=maxLen)return [clean];
    const parts=clean.replace(/([.!?…;:])\s+/g,'$1\u0001').split('\u0001').filter(Boolean);
    const out=[];let cur='';
    const flush=()=>{if(cur.trim())out.push(cur.trim());cur=''};
    for(const raw of parts){
      let p=raw.trim();if(!p)continue;
      while(p.length>maxLen){
        flush();
        let cut=p.lastIndexOf(', ',maxLen);
        if(cut<maxLen*0.45)cut=p.lastIndexOf(' ',maxLen);
        if(cut<20)cut=maxLen;
        out.push(p.slice(0,cut+1).trim());
        p=p.slice(cut+1).trim();
      }
      if(!p)continue;
      if(!cur)cur=p;
      else if((cur+' '+p).length<=maxLen)cur+=' '+p;
      else{flush();cur=p}
    }
    flush();
    return out;
  }

  // ---------- read aloud ----------
  let run=0,attemptSeq=0,active=null,watchdog=null,reconcile=null,nudger=null,warned=false;
  function clearTimers(){clearTimeout(watchdog);watchdog=null;clearTimeout(nudger);nudger=null;clearInterval(reconcile);reconcile=null}
  function complete(){run++;clearTimers();active=null;emit('end',{reason:'done'})}
  function stop(){
    const had=!!active;
    run++;clearTimers();active=null;
    try{if(synth&&(synth.speaking||synth.pending||synth.paused))synth.cancel()}catch(e){}
    if(had)emit('end',{reason:'stopped'});
  }
  function armReconcile(tk){
    clearInterval(reconcile);let quiet=0;
    reconcile=setInterval(()=>{
      if(tk!==run){clearInterval(reconcile);return}
      let up=false;try{up=!!(synth.speaking||synth.pending)}catch(e){}
      if(up){quiet=0;return}
      if(++quiet>=2)complete();   // browser never fired "end" → recover after ~1s of silence
    },500);
  }

  function speak(text,opts){
    opts=opts||{};
    let clean='';
    try{clean=String(typeof window.dragonPlain==='function'?window.dragonPlain(text):(text==null?'':text)).replace(/\s+/g,' ').trim()}catch(e){clean=String(text==null?'':text).replace(/\s+/g,' ').trim()}
    if(!canSpeak){emit('end',{reason:'unsupported'});return false}
    const busy=!!(active||synth.speaking||synth.pending);
    run++;clearTimers();active=null;
    try{synth.cancel()}catch(e){}
    try{if(synth.paused)synth.resume()}catch(e){}
    if(!clean){emit('end',{reason:'empty'});return false}
    warned=false;
    const chunks=chunkText(clean,170);
    const lang=opts.lang||(typeof window.dragonLangCode==='function'?window.dragonLangCode('en-IN'):'en-IN')||'en-IN';
    const token=run;
    const voice=pickVoice(lang);
    let startedAny=false;

    function runChunk(i,useVoice,attempt){
      if(token!==run)return;
      if(i>=chunks.length){complete();return}
      const my=++attemptSeq;
      const chunk=chunks[i];
      const u=new Utter(chunk);
      u.lang=lang;u.rate=opts.rate||0.98;u.pitch=opts.pitch==null?1:opts.pitch;u.volume=1;
      if(useVoice&&voice){try{u.voice=voice}catch(e){}}
      active=u;
      let started=false;
      const alive=()=>token===run&&my===attemptSeq;
      u.onstart=()=>{
        if(!alive())return;
        started=true;
        clearTimeout(watchdog);watchdog=null;
        if(!startedAny){startedAny=true;emit('start',{lang})}
        emit('chunk',{chunk:i,total:chunks.length,text:chunk});
        armReconcile(token);
      };
      u.onboundary=ev=>{
        if(!alive())return;
        if(ev&&ev.name&&ev.name!=='word')return;
        emit('boundary',{chunk:i,charIndex:(ev&&ev.charIndex)||0,charLength:(ev&&ev.charLength)||0,text:chunk});
      };
      u.onend=()=>{
        if(!alive())return;
        clearTimeout(watchdog);watchdog=null;
        runChunk(i+1,true,0);
      };
      u.onerror=ev=>{
        if(!alive())return;
        const err=(ev&&ev.error)||'error';
        if(err==='interrupted'||err==='canceled')return;
        clearTimeout(watchdog);watchdog=null;
        if(attempt<2){nudger=setTimeout(()=>{if(alive())runChunk(i,false,attempt+1)},attempt?260:70);return}
        if(!warned){warned=true;emit('error',{reason:err});if(err==='not-allowed')say('Voice was blocked by the browser. Click anywhere on the page, then press 🔊 again.')}
        if(i+1<chunks.length)runChunk(i+1,false,0);else complete();
      };
      try{synth.speak(u)}catch(e){
        if(attempt<2){runChunk(i,false,attempt+1);return}
        emit('error',{reason:'exception'});
        if(i+1<chunks.length)runChunk(i+1,false,0);else complete();
        return;
      }
      clearTimeout(watchdog);
      watchdog=setTimeout(()=>{
        if(!alive()||started)return;
        if(attempt<2){
          // Engine did not start (voices still loading / stuck): cancel, resume, retry without a named voice.
          try{synth.cancel()}catch(e){}
          try{if(synth.paused)synth.resume()}catch(e){}
          nudger=setTimeout(()=>{if(alive())runChunk(i,false,attempt+1)},attempt?260:80);
        }else{
          if(!warned){warned=true;emit('error',{reason:'silent'});say('Voice could not start on this device. Press 🔊 on the reply to try again (check the system volume).')}
          if(i+1<chunks.length)runChunk(i+1,false,0);else complete();
        }
      },attempt?1700:1300);
    }

    // Chrome drops speech if speak() runs in the same tick as cancel(): give it a beat.
    if(busy)setTimeout(()=>{if(token===run)runChunk(0,true,0)},90);
    else runChunk(0,true,0);
    return true;
  }

  // Unlock the audio / speech engine on the first user gesture (needed on some laptops and phones).
  let primed=false;
  function prime(){
    if(primed||!canSpeak)return;primed=true;
    try{if(active||synth.speaking||synth.pending)return;const u=new Utter(' ');u.volume=0;u.rate=2;synth.speak(u)}catch(e){}
  }
  ['pointerdown','keydown','touchstart'].forEach(t=>{try{window.addEventListener(t,prime,{capture:true,passive:true,once:true})}catch(e){}});
  try{window.addEventListener('pagehide',()=>{try{synth&&synth.cancel()}catch(e){}})}catch(e){}

  window.DragonVoice={speak,stop,get speaking(){return !!active},get supported(){return canSpeak},pickVoice};
  window.speakDragon=function(text,opts){try{return speak(text,opts)}catch(e){return false}};

  // Auto-read button: turning it on confirms aloud (and unlocks the voice); turning it off stops speech at once.
  const origToggle=window.toggleAutoRead;
  if(typeof origToggle==='function'){
    window.toggleAutoRead=function(){
      const r=origToggle.apply(this,arguments);
      let on=false;try{on=localStorage.getItem('dragon_auto_read')==='1'}catch(e){}
      if(on){say('Voice replies are on.');speak('Voice replies are on.')}
      else{stop();say('Voice replies are off. Press the speaker button to turn them back on.')}
      return r;
    };
  }

  // ---------- voice input (microphone → chat) ----------
  let recog=null,listening=false;
  const micBtn=on=>{const b=document.getElementById('voiceBtn');if(b)b.textContent=on?'🔴':'🎙'};
  window.startDragonVoice=function(){
    // second press while the mic is starting / live → stop it
    if(recog){
      const r0=recog;recog=null;
      try{r0.abort?r0.abort():r0.stop()}catch(e){}
      if(listening){listening=false;emit('listen-end',{})}
      micBtn(false);
      return;
    }
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR){say('Voice input is not supported by this browser. Try Google Chrome or Microsoft Edge.');return}
    let r;try{r=new SR()}catch(e){say('Could not start the microphone. Please try again.');return}
    recog=r;
    try{r.lang=(typeof window.dragonLangCode==='function'?window.dragonLangCode('en-IN'):'en-IN')||'en-IN'}catch(e){}
    r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
    let finalSent=false;
    const begin=()=>{if(recog!==r||listening)return;listening=true;micBtn(true);emit('listen-start',{})};
    const finish=()=>{if(recog!==r)return;recog=null;const was=listening;listening=false;micBtn(false);if(was)emit('listen-end',{})};
    r.onstart=begin;r.onaudiostart=begin;
    r.onresult=ev=>{
      if(recog!==r)return;begin();
      let interim='',finalText='';
      try{for(let i=ev.resultIndex;i<ev.results.length;i++){const t=(ev.results[i][0]&&ev.results[i][0].transcript)||'';if(ev.results[i].isFinal)finalText+=t;else interim+=t}}catch(e){}
      const input=document.getElementById('chatInput');
      const shown=(finalText||interim).trim();
      if(input&&shown)input.value=shown;
      if(interim.trim())emit('listen-word',{text:interim.trim()});
      if(finalText.trim()&&!finalSent){
        finalSent=true;
        try{r.stop()}catch(e){}
        if(typeof window.sendChat==='function')window.sendChat();
      }
    };
    r.onerror=ev=>{
      if(recog!==r)return;
      const err=(ev&&ev.error)||'';
      if(err==='not-allowed'||err==='service-not-allowed')say('Microphone is blocked. Allow microphone access in the address bar and try again.');
      else if(err==='network')say('Voice input needs an internet connection (the browser speech service could not be reached).');
      else if(err==='audio-capture')say('No microphone was found. Check that a mic is connected.');
      finish();
    };
    r.onend=finish;
    try{r.start();micBtn(true)}catch(e){recog=null;micBtn(false);say('Could not start the microphone. Please try again.')}
  };
})();
