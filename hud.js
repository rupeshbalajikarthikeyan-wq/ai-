// Dragon AI — HUD orb controller.
// The holographic core lives in the global core dock (visible on every page).
// It reacts to you: pulses when you give input (send / voice / navigate),
// spins while Dragon is thinking, vibrates with sound waves and an equaliser
// while Dragon speaks. Pure CSS animations driven by body classes; everything
// pauses when the tab is hidden. Also makes the dragon-ball quick-chat button
// draggable so you can place it anywhere on screen (its position is remembered).
(function(){
  const body=document.body;
  const $=id=>document.getElementById(id);
  if(!body||!$('orbStage'))return;
  const LABELS={idle:'IDLE',listening:'LISTENING',thinking:'THINKING',speaking:'SPEAKING'};
  const SUBS={idle:'Online · ready for your command',listening:'Listening… speak or type',thinking:'Processing your request…',speaking:'Dragon is speaking…'};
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
    const ds=$('dockSub');if(ds)ds.textContent=SUBS[next];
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
  // Short placeholder on phones so it never clips inside the narrow chat composer.
  const ci=$('chatInput');
  if(ci&&window.matchMedia){
    const mq=matchMedia('(max-width:700px)');
    const FULL='Ask Dragon anything.  (try: /image a blue dragon in space)',SHORT='Ask Dragon anything…';
    const setPh=()=>{ci.placeholder=mq.matches?SHORT:FULL};
    if(mq.addEventListener)mq.addEventListener('change',setPh);else if(mq.addListener)mq.addListener(setPh);
    setPh();
  }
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

  // ---------- movable dragon-ball quick chat button ----------
  const fab=$('quickFab');
  if(fab){
    const KEY='dragon_fab_pos',EDGE=10,GAP=12;
    let drag=null,suppressClick=false;
    const clampPos=(x,y)=>{
      const w=fab.offsetWidth||54,h=fab.offsetHeight||54;
      return {x:Math.max(EDGE,Math.min(innerWidth-w-EDGE,x)),y:Math.max(EDGE,Math.min(innerHeight-h-EDGE,y))};
    };
    const place=(x,y)=>{
      const p=clampPos(x,y);
      fab.style.left=p.x+'px';fab.style.top=p.y+'px';fab.style.right='auto';fab.style.bottom='auto';
      return p;
    };
    (function restore(){
      try{
        const saved=JSON.parse(localStorage.getItem(KEY)||'null');
        if(saved&&typeof saved.x==='number'&&typeof saved.y==='number')place(saved.x,saved.y);
      }catch(e){}
    })();

    const panel=$('quickPanel');
    function positionPanel(){
      if(!panel||!panel.classList.contains('open'))return;
      const r=fab.getBoundingClientRect(),vw=innerWidth,vh=innerHeight;
      const want=Math.min(470,Math.max(220,vh-120));
      const above=r.top-GAP-EDGE,below=vh-r.bottom-GAP-EDGE;
      panel.style.maxHeight='';
      let top,placeAbove;
      if(want<=above||(want>below&&above>=below)){placeAbove=true;top=r.top-GAP-want}
      else if(want<=below){placeAbove=false;top=r.bottom+GAP}
      else{
        // Not enough room on either side (small screens): shrink the panel to the larger gap.
        const room=Math.max(160,Math.max(above,below));
        panel.style.maxHeight=room+'px';
        placeAbove=above>=below;
        top=placeAbove?r.top-GAP-room:r.bottom+GAP;
      }
      const pw=panel.offsetWidth,ph=panel.offsetHeight;
      if(placeAbove&&ph<want)top=r.top-GAP-ph;
      const left=Math.max(EDGE,Math.min(vw-pw-EDGE,r.right-pw));
      top=Math.max(EDGE,Math.min(vh-ph-EDGE,top));
      panel.style.left=left+'px';panel.style.top=top+'px';panel.style.right='auto';panel.style.bottom='auto';
    }
    if(panel&&window.MutationObserver){
      new MutationObserver(()=>{if(panel.classList.contains('open'))requestAnimationFrame(positionPanel)}).observe(panel,{attributes:true,attributeFilter:['class']});
    }

    fab.addEventListener('pointerdown',e=>{
      if(e.button!==undefined&&e.button!==0)return;
      const r=fab.getBoundingClientRect();
      drag={id:e.pointerId,dx:e.clientX-r.left,dy:e.clientY-r.top,x:r.left,y:r.top,moved:false};
      try{fab.setPointerCapture(e.pointerId)}catch(_){}
    });
    fab.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      if(!drag.moved&&Math.hypot(e.clientX-drag.x-drag.dx,e.clientY-drag.y-drag.dy)<5)return;
      if(!drag.moved){drag.moved=true;fab.classList.add('dragging');body.classList.add('fab-dragging')}
      const p=place(e.clientX-drag.dx,e.clientY-drag.dy);
      drag.x=p.x;drag.y=p.y;
      e.preventDefault();
    });
    function endDrag(e){
      if(!drag||e.pointerId!==drag.id)return;
      const moved=drag.moved;drag=null;
      fab.classList.remove('dragging');body.classList.remove('fab-dragging');
      if(moved){
        suppressClick=true;
        setTimeout(()=>{suppressClick=false},80);
        try{const r=fab.getBoundingClientRect();localStorage.setItem(KEY,JSON.stringify({x:Math.round(r.left),y:Math.round(r.top)}))}catch(_){}
        if(panel&&panel.classList.contains('open'))requestAnimationFrame(positionPanel);
      }
    }
    fab.addEventListener('pointerup',endDrag);
    fab.addEventListener('pointercancel',endDrag);
    fab.addEventListener('dragstart',e=>e.preventDefault());
    // swallow the click that ends a drag, before the quick-chat toggle handler runs
    document.addEventListener('click',e=>{
      if(suppressClick&&fab.contains(e.target)){suppressClick=false;e.stopPropagation();e.preventDefault()}
    },true);
    // keep the ball (and its panel) inside the window when the window is resized
    window.addEventListener('resize',()=>{
      if(fab.style.left){const r=fab.getBoundingClientRect();place(r.left,r.top)}
      positionPanel();
    },{passive:true});
  }
})();
