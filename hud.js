// Dragon AI — HUD orb controller.
// The holographic core reacts to you: it pulses when you give input (send / voice / navigate),
// spins while Dragon is thinking, vibrates and shows an equaliser while Dragon speaks.
// Pure CSS animations driven by body classes; everything pauses when the tab is hidden.
(function(){
  const body=document.body;
  const $=id=>document.getElementById(id);
  if(!body||!$('orbStage'))return;
  const LABELS={idle:'IDLE',listening:'LISTENING',thinking:'THINKING',speaking:'SPEAKING'};
  const flags={listening:false,thinking:false,speaking:false};
  let state='',wasThinking=false,speakTimer=null,speechTracking=false,pulseTimer=null,typeTimer=null;

  function paint(){
    const next=flags.thinking?'thinking':flags.speaking?'speaking':flags.listening?'listening':'idle';
    if(next===state)return;
    state=next;
    body.dataset.dragon=next;
    body.classList.toggle('drgn-listening',next==='listening');
    body.classList.toggle('drgn-thinking',next==='thinking');
    body.classList.toggle('drgn-speaking',next==='speaking');
    const label=LABELS[next];
    const st=document.querySelector('#hudState b');if(st)st.textContent=label;
    const om=$('orbMode');if(om)om.textContent=label;
  }
  function setFlag(name,on){flags[name]=!!on;paint()}

  // One-shot pulse: rings spin up, the orb shakes and a ripple expands.
  function pulse(){
    body.classList.remove('drgn-pulse');
    void body.offsetWidth; // restart the CSS animation
    body.classList.add('drgn-pulse');
    clearTimeout(pulseTimer);
    pulseTimer=setTimeout(()=>body.classList.remove('drgn-pulse'),720);
  }

  // ---------- speaking (Dragon replies aloud / lands an answer) ----------
  function stopSpeakTimer(){clearTimeout(speakTimer);speakTimer=null;speechTracking=false}
  function speakingFor(ms){
    stopSpeakTimer();
    setFlag('speaking',true);
    speakTimer=setTimeout(()=>{speechTracking=false;setFlag('speaking',false)},ms);
  }
  function trackSpeech(estMs){
    stopSpeakTimer();
    speechTracking=true;
    setFlag('speaking',true);
    const start=Date.now();
    const check=()=>{
      const syn=window.speechSynthesis;
      const alive=!!(syn&&(syn.speaking||syn.pending));
      const elapsed=Date.now()-start;
      if(elapsed>=estMs||(elapsed>=1400&&!alive)){speechTracking=false;flags.speaking=false;paint();return}
      speakTimer=setTimeout(check,260);
    };
    speakTimer=setTimeout(check,260);
  }

  // ---------- wrap app functions that already exist (hud.js loads after app.js / web-ui.js) ----------
  function wrap(name,fn){
    const orig=window[name];
    if(typeof orig!=='function')return;
    window[name]=function(){try{fn.apply(this,arguments)}catch(e){}return orig.apply(this,arguments)};
  }
  wrap('speakDragon',function(text){
    const t=String(text==null?'':text);
    trackSpeech(Math.min(60000,Math.max(1800,t.length*75)));
    pulse();
  });
  wrap('startDragonVoice',function(){pulse();setFlag('listening',true)});
  wrap('sendChat',function(){pulse();setFlag('listening',false)});

  // Reply detection: a "Dragon is thinking…" bubble appears while waiting, then turns into the answer.
  function detectThinking(){
    let thinking=false;
    try{
      if(typeof chat!=='undefined'&&Array.isArray(chat))thinking=chat.some(m=>m&&m.role==='assistant'&&/^Dragon is thinking/.test(String(m.content||'')));
    }catch(e){}
    if(thinking&&!wasThinking){
      wasThinking=true;clearTimeout(speakTimer);speechTracking=false;flags.speaking=false;setFlag('thinking',true);
    }else if(!thinking&&wasThinking){
      wasThinking=false;setFlag('thinking',false);
      pulse();
      if(!speechTracking)speakingFor(2600);
    }
  }
  const origRender=window.renderChat;
  if(typeof origRender==='function'){
    window.renderChat=function(){
      const r=origRender.apply(this,arguments);
      try{detectThinking()}catch(e){}
      return r;
    };
  }

  // ---------- typing + navigation feedback ----------
  ['chatInput','homeAsk','quickText'].forEach(id=>{
    const el=$(id);if(!el)return;
    el.addEventListener('input',()=>{
      if(!el.value){body.classList.remove('drgn-typing');return}
      body.classList.add('drgn-typing');
      clearTimeout(typeTimer);
      typeTimer=setTimeout(()=>body.classList.remove('drgn-typing'),900);
    });
  });
  const vb=$('voiceBtn');
  if(vb&&window.MutationObserver){
    new MutationObserver(()=>{if(!String(vb.textContent).includes('🔴'))setFlag('listening',false)}).observe(vb,{childList:true,characterData:true,subtree:true});
  }
  document.addEventListener('click',e=>{
    const t=e.target&&e.target.closest?e.target.closest('button[data-page],.tile,.quick-fab'):null;
    if(t)pulse();
  },true);

  // ---------- pause every animation while the tab is hidden ----------
  function visibility(){body.classList.toggle('drgn-hidden',document.hidden)}
  document.addEventListener('visibilitychange',visibility);
  visibility();
  paint();
})();
