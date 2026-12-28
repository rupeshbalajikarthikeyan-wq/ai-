// Dragon AI intro (fallback, used only if the intro video cannot play): a short cinematic animation drawn live on a canvas (no video file).
// Particles spiral in -> the dragon ball forms -> flash + shockwave -> "DRAGON AI" title reveal.
(function(){
 var running=false;
 function play(){
  if(running)return;running=true;
  var reduce=false;try{reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  var sp=document.createElement('div');sp.id='introSplash';
  sp.style.cssText='position:fixed;inset:0;z-index:99999;background:#02060f;transition:opacity .7s ease;cursor:pointer';
  var cv=document.createElement('canvas');cv.style.cssText='width:100%;height:100%;display:block';sp.appendChild(cv);
  var sk=document.createElement('button');sk.type='button';sk.textContent='Skip ▸';
  sk.style.cssText='position:absolute;right:16px;bottom:16px;background:rgba(0,0,0,.4);color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:8px 16px;font:14px system-ui,sans-serif;cursor:pointer';
  sp.appendChild(sk);(document.body||document.documentElement).appendChild(sp);
  var ctx=cv.getContext('2d'),W=0,H=0,dpr=1,done=false,raf=0,t0=0;
  function size(){dpr=Math.min(2,window.devicePixelRatio||1);W=window.innerWidth;H=window.innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
  size();window.addEventListener('resize',size);
  function end(){if(done)return;done=true;cancelAnimationFrame(raf);sp.style.opacity='0';sp.style.pointerEvents='none';
   window.removeEventListener('resize',size);document.removeEventListener('keydown',key);
   setTimeout(function(){if(sp.parentNode)sp.parentNode.removeChild(sp);running=false;
    try{window.dragonIntroFinished=true;window.dispatchEvent(new Event('dragonIntroDone'))}catch(e){}},800)}
  function key(e){if(e.key==='Escape'||e.key==='Enter'||e.key===' ')end()}
  document.addEventListener('keydown',key);sp.addEventListener('click',end);
  sk.addEventListener('click',function(e){e.stopPropagation();end()});
  if(reduce){setTimeout(end,600);return}
  setTimeout(end,14000);

  // ---- colours ----
  var acc='#54c8ff';try{var v=getComputedStyle(document.documentElement).getPropertyValue('--blue').trim();if(/^#[0-9a-f]{6}$/i.test(v))acc=v}catch(e){}
  function h2r(h){h=h.replace('#','');var n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255]}
  var AR=h2r(acc);function rgba(a,k){k=k==null?1:k;return'rgba('+Math.round(AR[0]*k+255*(1-k)*0)+','+Math.round(AR[1])+','+Math.round(AR[2])+','+a+')'}
  function lite(a){return'rgba('+Math.round(AR[0]*.45+140)+','+Math.round(AR[1]*.45+140)+','+Math.round(AR[2]*.45+140)+','+a+')'}

  // ---- assets ----
  var bg=new Image(),bgOK=false;bg.onload=function(){bgOK=true};bg.src='dragon.jpg';
  var ball=null;
  (function(){var A=window.DRAGON_BALL;if(!A)return;var n=0,I={};['base','top','dragon'].forEach(function(k){var i=new Image();i.onload=function(){I[k]=i;if(++n===3)build(I)};i.onerror=function(){n=-99};i.src=A[k]})})();
  function build(I){try{var S=512,c=document.createElement('canvas');c.width=c.height=S;var g=c.getContext('2d');
   var t=document.createElement('canvas');t.width=t.height=256;var tg=t.getContext('2d');tg.drawImage(I.base,0,0,256,256);
   var d=tg.getImageData(0,0,256,256),px=d.data,r=AR[0],gg=AR[1],b=AR[2];
   var dk=[r*.07,gg*.07,b*.07],lt=[r*.35+165.75,gg*.35+165.75,b*.35+165.75];
   for(var i=0;i<px.length;i+=4){var s=px[i]/255,R,G,B;if(s<.52){var q=s/.52;R=dk[0]+(r-dk[0])*q;G=dk[1]+(gg-dk[1])*q;B=dk[2]+(b-dk[2])*q}else{var q2=(s-.52)/.48;R=r+(lt[0]-r)*q2;G=gg+(lt[1]-gg)*q2;B=b+(lt[2]-b)*q2}px[i]=R;px[i+1]=G;px[i+2]=B}
   tg.putImageData(d,0,0);g.imageSmoothingQuality='high';g.drawImage(t,0,0,S,S);g.drawImage(I.top,0,0,S,S);g.drawImage(I.dragon,0,0,S,S);ball=c}catch(e){ball=null}}

  // ---- random scene data ----
  function rnd(a,b){return a+Math.random()*(b-a)}
  var stars=[],i;for(i=0;i<170;i++)stars.push({x:Math.random(),y:Math.random(),s:rnd(.4,1.6),p:rnd(0,6.28),v:rnd(.8,2.6)});
  var parts=[];for(i=0;i<300;i++)parts.push({a:rnd(0,6.283),r:rnd(.45,1.15),d:rnd(0,1.7),du:rnd(1.1,1.9),sp:rnd(2.2,3.6)*(Math.random()<.5?-1:1),w:rnd(.8,2.3),hot:Math.random()<.28});
  var embers=[];for(i=0;i<90;i++)embers.push({x:Math.random(),y:Math.random(),s:rnd(.6,2),v:rnd(.02,.07),p:rnd(0,6.28)});
  function ease(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
  function outBack(x){x=Math.max(0,Math.min(1,x));var c1=1.9,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)}
  function cl(x,a,b){return Math.max(a,Math.min(b,x))}

  var T_FLASH=2.8,T_TITLE=3.2,T_END=6.4,TXT='DRAGON AI';
  function frame(now){
   if(done)return;if(!t0)t0=now;var T=(now-t0)/1000;
   var cx=W/2,m=Math.max(W,H),R0=Math.min(W,H)*.17;
   var up=ease((T-T_FLASH)/1.1);                       // ball moves up after the flash
   var cy=H*(.5-.1*up),R=R0*(1-.18*up);
   var shake=T>T_FLASH&&T<T_FLASH+.5?(1-(T-T_FLASH)/.5)*7:0;
   ctx.save();if(shake)ctx.translate(rnd(-shake,shake),rnd(-shake,shake));
   // background
   ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.fillStyle='#02060f';ctx.fillRect(-20,-20,W+40,H+40);
   var ba=ease(T/1.3)*(.55-.15*ease((T-T_FLASH)/1.5));
   if(bgOK&&ba>0){var z=1.05+.07*T/T_END,iw=bg.width,ih=bg.height,sc=Math.max(W/iw,H/ih)*z,dw=iw*sc,dh=ih*sc;ctx.globalAlpha=ba;ctx.drawImage(bg,cx-dw/2,H*.5-dh*.42,dw,dh);ctx.globalAlpha=1}
   var vg=ctx.createRadialGradient(cx,H/2,Math.min(W,H)*.25,cx,H/2,m*.75);vg.addColorStop(0,'rgba(2,6,15,0)');vg.addColorStop(1,'rgba(2,6,15,.88)');ctx.fillStyle=vg;ctx.fillRect(-20,-20,W+40,H+40);
   // stars
   for(i=0;i<stars.length;i++){var s=stars[i],tw=.5+.5*Math.sin(T*s.v+s.p);ctx.globalAlpha=ease(T/.8)*(.25+.6*tw);ctx.fillStyle='#dff3ff';ctx.beginPath();ctx.arc(s.x*W,s.y*H,s.s,0,6.283);ctx.fill()}
   ctx.globalAlpha=1;ctx.globalCompositeOperation='lighter';
   // converging energy streaks
   for(i=0;i<parts.length;i++){var p=parts[i],pr=cl((T-.3-p.d)/p.du,0,1);if(pr<=0||pr>=1)continue;
    var e=pr*pr,e0=Math.max(0,pr-.032),e0s=e0*e0;
    var rr=p.r*m*.55*(1-Math.pow(e,.8)),r0=p.r*m*.55*(1-Math.pow(e0s,.8)),a1=p.a+e*p.sp,a0=p.a+e0s*p.sp;
    var x1=cx+Math.cos(a1)*rr,y1=cy+Math.sin(a1)*rr*.78,x0=cx+Math.cos(a0)*r0,y0=cy+Math.sin(a0)*r0*.78;
    ctx.globalAlpha=Math.min(1,pr*3)*(1-Math.pow(pr,6))*.95;ctx.strokeStyle=p.hot?'#ffffff':lite(1);ctx.lineWidth=p.w*.75;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke()}
   ctx.globalAlpha=1;
   // ball glow + rays
   var form=outBack((T-1.5)/1.4),fs=Math.max(0,form),glow=ease((T-1.2)/1.6)*(1+.12*Math.sin(T*3));
   if(glow>0){var gr=ctx.createRadialGradient(cx,cy,R*.2,cx,cy,R*3.2*Math.max(.3,fs));gr.addColorStop(0,rgba(.75*glow));gr.addColorStop(.35,rgba(.28*glow));gr.addColorStop(1,rgba(0));ctx.fillStyle=gr;ctx.fillRect(0,0,W,H)}
   if(T>T_FLASH-.1){var ra=ease((T-T_FLASH)/.8)*.085;ctx.save();ctx.translate(cx,cy);ctx.rotate(T*.18);for(i=0;i<14;i++){ctx.rotate(6.283/14);var g2=ctx.createLinearGradient(0,0,m*.9,0);g2.addColorStop(0,rgba(ra*2));g2.addColorStop(1,rgba(0));ctx.fillStyle=g2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(m*.9,-m*.009);ctx.lineTo(m*.9,m*.009);ctx.closePath();ctx.fill()}ctx.restore()}
   // orbit rings with orbiting sparks
   var ro=ease((T-2.0)/1.0);if(ro>0){for(var k=0;k<3;k++){ctx.save();ctx.translate(cx,cy);ctx.rotate(k*1.05+T*(.35+k*.12)*(k%2?-1:1));ctx.scale(1,.3+k*.06);
     ctx.globalAlpha=ro*.4;ctx.strokeStyle=lite(1);ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(0,0,R*(1.45+k*.28),0,6.283);ctx.stroke();
     var oa=T*(1.6+k*.5)+k*2;ctx.globalAlpha=ro;ctx.fillStyle='#fff';ctx.shadowColor=acc;ctx.shadowBlur=18;ctx.beginPath();ctx.arc(Math.cos(oa)*R*(1.45+k*.28),Math.sin(oa)*R*(1.45+k*.28),3.2,0,6.283);ctx.fill();ctx.restore()}
    ctx.shadowBlur=0}
   ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
   // the ball
   if(fs>0){ctx.save();ctx.translate(cx,cy);ctx.rotate((1-Math.min(1,fs))*-1.2+Math.sin(T*.9)*.04);ctx.scale(fs,fs);
    if(ball){ctx.shadowColor=acc;ctx.shadowBlur=40;ctx.drawImage(ball,-R,-R,R*2,R*2)}
    else{var og=ctx.createRadialGradient(-R*.3,-R*.35,R*.1,0,0,R);og.addColorStop(0,'#ffffff');og.addColorStop(.35,acc);og.addColorStop(1,'#031326');ctx.fillStyle=og;ctx.shadowColor=acc;ctx.shadowBlur=40;ctx.beginPath();ctx.arc(0,0,R,0,6.283);ctx.fill()}
    ctx.restore()}
   // shockwaves + flash
   ctx.globalCompositeOperation='lighter';
   for(k=0;k<2;k++){var sw=(T-T_FLASH-k*.14)/1.0;if(sw>0&&sw<1){ctx.globalAlpha=(1-sw)*.85;ctx.strokeStyle=k?rgba(1):'#ffffff';ctx.lineWidth=(1-sw)*14+1;ctx.beginPath();ctx.arc(cx,cy,sw*m*.75+R*.5,0,6.283);ctx.stroke()}}
   var fl=1-(T-T_FLASH)/.5;if(fl>0&&T>=T_FLASH){var fg=ctx.createRadialGradient(cx,cy,0,cx,cy,m*.7);fg.addColorStop(0,'rgba(255,255,255,'+(.95*fl)+')');fg.addColorStop(.3,rgba(.5*fl));fg.addColorStop(1,rgba(0));ctx.globalAlpha=1;ctx.fillStyle=fg;ctx.fillRect(0,0,W,H)}
   // rising embers
   if(T>T_FLASH){var ea=ease((T-T_FLASH)/1.2);for(i=0;i<embers.length;i++){var b=embers[i],ey=((b.y-(T-T_FLASH)*b.v)%1+1)%1;ctx.globalAlpha=ea*(.25+.5*Math.sin(T*2+b.p)*.5+.25);ctx.fillStyle=i%3?lite(1):'#fff';ctx.beginPath();ctx.arc(b.x*W+Math.sin(T+b.p)*10,ey*H,b.s,0,6.283);ctx.fill()}}
   ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
   // title
   if(T>T_TITLE-.1){var ts=cl(Math.min(W*.075,H*.13),30,112),sp2=ts*.3,wid=[],tw2=0;ctx.font='800 '+ts+'px "Segoe UI",system-ui,Arial,sans-serif';
    for(i=0;i<TXT.length;i++){var cw=TXT[i]===' '?ts*.45:ctx.measureText(TXT[i]).width;wid.push(cw);tw2+=cw+(i<TXT.length-1?sp2:0)}
    var tx=cx-tw2/2,ty=H*.7,sweep=cl((T-4.5)/1.1,0,1),sx=tx-ts+sweep*(tw2+ts*2);
    ctx.textBaseline='middle';ctx.textAlign='left';
    for(i=0;i<TXT.length;i++){var ap=ease((T-T_TITLE-i*.085)/.45);if(ap>0&&TXT[i]!==' '){var lx=tx,bo=Math.max(0,1-Math.abs((lx+wid[i]/2)-sx)/(ts*1.3))*(sweep>0&&sweep<1?1:0);
      ctx.save();ctx.globalAlpha=ap;ctx.translate(lx+wid[i]/2,ty+(1-ap)*ts*.6);var scl=1+(1-ap)*.7;ctx.scale(scl,scl);
      ctx.shadowColor=acc;ctx.shadowBlur=14+(1-ap)*50+bo*36;ctx.fillStyle=bo>.05?'#ffffff':'#e8f6ff';ctx.fillText(TXT[i],-wid[i]/2,0);
      ctx.shadowBlur=0;ctx.restore()}
     tx+=wid[i]+sp2}
    var ua=ease((T-4.3)/.8);if(ua>0){var lw=tw2*ua,lg=ctx.createLinearGradient(cx-lw/2,0,cx+lw/2,0);lg.addColorStop(0,rgba(0));lg.addColorStop(.5,lite(1));lg.addColorStop(1,rgba(0));ctx.fillStyle=lg;ctx.fillRect(cx-lw/2,ty+ts*.68,lw,2)}
    var sa=ease((T-4.5)/.9);if(sa>0){var ss=ts*.26;ctx.font='600 '+ss+'px "Segoe UI",system-ui,Arial,sans-serif';var sub='PERSONAL INTELLIGENCE',spc=ss*.42,sw2=0,ws=[];for(i=0;i<sub.length;i++){var w1=sub[i]===' '?ss*.5:ctx.measureText(sub[i]).width;ws.push(w1);sw2+=w1+spc}sw2-=spc;
     var sx2=cx-sw2/2;ctx.globalAlpha=sa*.9;ctx.fillStyle=lite(1);ctx.shadowColor=acc;ctx.shadowBlur=10;for(i=0;i<sub.length;i++){ctx.fillText(sub[i],sx2,ty+ts*1.08);sx2+=ws[i]+spc}ctx.shadowBlur=0;ctx.globalAlpha=1}}
   ctx.restore();
   if(T>=T_END){end();return}
   raf=requestAnimationFrame(frame)}
  raf=requestAnimationFrame(frame);
 }
 window.dragonIntroCanvas=play;
})();
