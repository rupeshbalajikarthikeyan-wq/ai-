// Dragon AI — HUD orb controller.
// The holographic core lives in the global core dock (visible on every page) and is driven
// by the REAL voice events from voice.js ("dragon-voice"): the equaliser bars, core glow and
// spoken caption move word-by-word while Dragon talks and stop the instant the voice stops.
// Also handles thinking / typing / listening states, page pulses, the mobile placeholder
// and the draggable quick-chat dragon ball.
(function(){
  const body=document.body;
  const $=id=>document.getElementById(id);
  const stage=$('orbStage');
  if(!body||!stage)return;
  const LABELS={idle:'IDLE',listening:'LISTENING',thinking:'THINKING',speaking:'SPEAKING'};
  const SUBS={idle:'Online · ready for your command',listening:'Listening… speak or type',thinking:'Processing your request…',speaking:'Dragon is speaking…'};
  const flags={listening:false,thinking:false,speaking:false};
  let state='',wasThinking=false,pulseTimer=null,typeTimer=null;
  let voiceOn=false,pendingTell=null,tellStop=null;
  const eqBars=Array.from(stage.querySelectorAll('.orb-eq i'));
  const dockSub=$('dockSub');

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
    if(dockSub)dockSub.textContent=SUBS[next];
  }
  function setFlag(name,on){flags[name]=!!on;paint()}

  // One-shot pulse: the rings give a single gentle swell and a ripple leaves the orb.
  function pulse(){
    body.classList.remove('drgn-pulse');
    void body.offsetWidth; // restart the CSS animation
    body.classList.add('drgn-pulse');
    clearTimeout(pulseTimer);
    pulseTimer=setTimeout(()=>body.classList.remove('drgn-pulse'),760);
  }

  // ---------- live voice sync: equaliser bars + core glow + spoken caption ----------
  const spk={text:'',cursor:0,gotBoundary:false,tick:null};
  function setBars(level){
    if(!eqBars.length)return;
    stage.style.setProperty('--voice',level.toFixed(2));
    const n=eqBars.length,mid=(n-1)/2;
    for(let i=0;i<n;i++){
      const env=1-Math.abs(i-mid)/(mid||1)*0.5;
      const v=Math.max(0.16,Math.min(1,level*env*(0.55+Math.random()*0.8)));
      eqBars[i].style.transform='scaleY('+v.toFixed(2)+')';
    }
  }
  function resetVoice(){
    stage.style.removeProperty('--voice');
    for(const b of eqBars)b.style.transform='';
    spk.text='';spk.cursor=0;spk.gotBoundary=false;
  }
  function caption(spoken){
    if(!dockSub)return;
    let t=String(spoken||'').replace(/\s+/g,' ').trim();
    if(!t){dockSub.textContent='Dragon is speaking…';return}
    if(t.length>104)t='… '+t.slice(-102).replace(/^\S*\s/,'');
    dockSub.textContent=t;
  }
  function voiceTick(){
    if(document.hidden)return;
    // Bars bounce while the voice is really active; short pauses in speech look quieter.
    let level=0.42+Math.random()*0.55;
    if(Math.random()<0.16)level=0.2;
    setBars(level);
    // If the voice engine does not send word boundaries (some online voices), follow the text by pace.
    if(!spk.gotBoundary&&spk.text){
      spk.cursor=Math.min(spk.text.length,spk.cursor+2);
      caption(spk.text.slice(0,spk.cursor));
    }
  }
  function startVoiceVisual(d){
    clearTimeout(pendingTell);pendingTell=null;
    clearTimeout(tellStop);tellStop=null;
    voiceOn=true;
    wasThinking=false;
    flags.thinking=false;
    flags.speaking=true;
    state=''; // force paint so the label + caption are refreshed even when already SPEAKING
    paint();
    spk.text=(d&&d.text)||'';spk.cursor=0;spk.gotBoundary=false;
    if(!spk.tick)spk.tick=setInterval(voiceTick,135);
    voiceTick();
  }
  function stopVoiceVisual(){
    voiceOn=false;
    if(spk.tick){clearInterval(spk.tick);spk.tick=null}
    resetVoice();
    if(tellStop)return; // a visual-only "telling" pulse is still running for a text reply
    flags.speaking=false;
    paint();
  }
  function onVoiceEvent(e){
    const d=(e&&e.detail)||{};
    if(d.type==='start'){
      startVoiceVisual(d);
    }else if(d.type==='chunk'){
      spk.text=d.text||'';spk.cursor=0;spk.gotBoundary=false;
      if(!voiceOn)startVoiceVisual(d);
    }else if(d.type==='boundary'){
      if(!voiceOn)return;
      spk.gotBoundary=true;
      const txt=spk.text||d.text||'';
      const end=Math.min(txt.length,(d.charIndex||0)+(d.charLength||0));
      spk.cursor=Math.max(spk.cursor,end);
      caption(txt.slice(0,spk.cursor));
      setBars(0.55+Math.random()*0.45); // every spoken word bumps the glow and the bars
    }else if(d.type==='end'){
      stopVoiceVisual();
    }else if(d.type==='listen-start'){
      flags.listening=true;
      setFlag('listening',true);
    }else if(d.type==='listen-word'){
      if(flags.listening&&dockSub&&d.text){
        const t=String(d.text).replace(/\s+/g,' ').trim();
        if(t)dockSub.textContent='“'+(t.length>64?'…'+t.slice(-62):t)+'”';
      }
    }else if(d.type==='listen-end'){
      flags.listening=false;
      setFlag('listening',false);
    }
  }
  window.addEventListener('dragon-voice',onVoiceEvent);

  // ---------- wrap app functions that already exist (voice.js + hud.js load after app.js) ----------
  function wrap(name,fn){
    const orig=window[name];
    if(typeof orig!=='function')return;
    window[name]=function(){try{fn.apply(this,arguments)}catch(e){}return orig.apply(this,arguments)};
  }
  wrap('speakDragon',function(){pulse()});
  wrap('startDragonVoice',function(){pulse()});
  wrap('sendChat',function(){
    pulse();
    // A new question interrupts any answer that is still being read aloud.
    try{if(window.DragonVoice&&DragonVoice.speaking)DragonVoice.stop()}catch(e){}
    clearTimeout(pendingTell);pendingTell=null;
    clearTimeout(tellStop);tellStop=null;
    flags.listening=false;
  });

  // Reply detection: a "Dragon is thinking…" bubble appears while waiting, then turns into the answer.
  function detectThinking(){
    let thinking=false;
    try{
      if(typeof chat!=='undefined'&&Array.isArray(chat))thinking=chat.some(m=>m&&m.role==='assistant'&&/^Dragon is thinking/.test(String(m.content||'')));
    }catch(e){}
    if(thinking&&!wasThinking){
      wasThinking=true;
      clearTimeout(pendingTell);pendingTell=null;
      clearTimeout(tellStop);tellStop=null;
      flags.speaking=false;
      setFlag('thinking',true);
    }else if(!thinking&&wasThinking){
      wasThinking=false;
      setFlag('thinking',false);
      pulse();
      // If Dragon's voice starts within 700 ms the orb follows the real voice. If the reply is
      // text-only (voice off / unsupported) the orb still "tells" it for a short moment.
      clearTimeout(pendingTell);clearTimeout(tellStop);tellStop=null;
      pendingTell=setTimeout(()=>{
        pendingTell=null;
        if(voiceOn||flags.speaking)return;
        flags.speaking=true;paint();
        tellStop=setTimeout(()=>{tellStop=null;if(!voiceOn){flags.speaking=false;paint()}},2400);
      },700);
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
  // Short placeholder so it never wraps/clips inside the chat panel (the tip lives in the tooltip).
  const ci=$('chatInput');
  if(ci){ci.placeholder='Ask Dragon anything…';ci.title='Try: /image a blue dragon in space';ci.setAttribute('aria-label','Ask Dragon anything');}
  ['chatInput','homeAsk','quickText'].forEach(id=>{
    const el=$(id);if(!el)return;
    el.addEventListener('input',()=>{
      if(!el.value){body.classList.remove('drgn-typing');return}
      body.classList.add('drgn-typing');
      clearTimeout(typeTimer);
      typeTimer=setTimeout(()=>body.classList.remove('drgn-typing'),900);
    });
  });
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
