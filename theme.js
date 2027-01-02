// Dragon AI themes: background presets, custom background colour, accent (icon/button) colour.
(function(){
const h2r=h=>{h=String(h).replace('#','');if(h.length===3)h=[...h].map(c=>c+c).join('');const n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255]};
const r2h=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const x=h2r(a),y=h2r(b);return r2h(x.map((v,i)=>v+(y[i]-v)*t))};
const rgba=(h,a)=>{const [r,g,b]=h2r(h);return `rgba(${r},${g},${b},${a})`};
const lum=h=>{const [r,g,b]=h2r(h).map(v=>v/255);return .2126*r+.7152*g+.0722*b};
const hue=h=>{const [r,g,b]=h2r(h).map(v=>v/255);const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;if(!d)return 0;let H=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;H*=60;return H<0?H+360:H};
const THEMES={
 dragon:{label:'Dragon Night (blue)',base:'#0a1a30',accent:'#54c8ff',bg:'radial-gradient(circle at 72% 5%,#103450 0,#071323 30%,#030711 72%)'},
 black:{label:'Pure Black',base:'#101010',accent:'#3d8bff',bg:'radial-gradient(circle at 72% 5%,#1e1e1e 0,#0a0a0a 35%,#000 75%)'},
 midnight:{label:'Midnight Blue',base:'#0a1440',accent:'#5b8cff',bg:'radial-gradient(circle at 70% 5%,#1a3a8f 0,#0a1650 35%,#030820 75%)'},
 mixed:{label:'Mixed (purple · blue · pink)',base:'#1a1040',accent:'#c04bff',bg:'linear-gradient(135deg,#1e0b45 0%,#0b2d63 45%,#5a0f45 100%)'},
 ocean:{label:'Ocean Teal',base:'#06262e',accent:'#1fd1c0',bg:'radial-gradient(circle at 72% 5%,#0f5c63 0,#06303a 35%,#01141a 75%)'},
 forest:{label:'Forest Green',base:'#0b2216',accent:'#3ddc84',bg:'radial-gradient(circle at 72% 5%,#1b5e3a 0,#0b2e1d 35%,#020f08 75%)'},
 sunset:{label:'Sunset',base:'#2a1220',accent:'#ff7a45',bg:'linear-gradient(135deg,#3b1030 0%,#5a1f2a 50%,#6b3a12 100%)'},
 light:{label:'Light',light:true,base:'#d6e6f8',accent:'#2f7df6',bg:'linear-gradient(135deg,#e8f1fc,#f7fafe)'}
};
const ACCENTS=['#54c8ff','#3d8bff','#8b5cf6','#c04bff','#ff4d9d','#ff5a5a','#ff7a45','#ffc233','#3ddc84','#1fd1c0','#ffffff'];
function apply(){
 const root=document.documentElement;
 const id=localStorage.getItem('dragon_theme')||'dragon',T=THEMES[id]||THEMES.dragon;
 const cb=localStorage.getItem('dragon_bgcolor');
 const accent=localStorage.getItem('dragon_accent')||T.accent;
 const light=cb?lum(cb)>0.62:!!T.light;
 let v;
 if(light){
  const t=cb||T.base;
  v={'--bg':cb?`linear-gradient(135deg,${mix(t,'#ffffff',.2)},${mix(t,'#ffffff',.65)})`:T.bg,
   '--aside':'rgba(255,255,255,.95)','--panel':'rgba(255,255,255,.92)','--surf':mix(t,'#ffffff',.78),'--surf2':mix(t,'#ffffff',.88),
   '--bubble':mix(t,'#ffffff',.72),'--ububble':mix(accent,'#ffffff',.72),'--line':mix(t,'#000000',.12),'--line2':mix(t,'#000000',.2),
   '--text':'#12263a','--muted':'#566b82','--navtext':'#34495f','--navactive':mix(accent,'#ffffff',.84),'--ghost':'#ffffff',
   '--ghosttext':mix(accent,'#000000',.4),'--head':mix(accent,'#000000',.45),
   '--hero':`linear-gradient(135deg,rgba(255,255,255,.92),${rgba(mix(accent,'#ffffff',.82),.92)})`,'--dash':'rgba(255,255,255,.75)',
   '--orb1':mix(accent,'#000000',.52),'--orb2':mix(accent,'#000000',.7),'--orb3':mix(accent,'#000000',.83),'--orb4':mix(accent,'#000000',.9),'--bg-deep':mix(t,'#ffffff',.35)};
 }else{
  const base=cb?mix(cb,'#000000',.55):T.base;
  const bg=cb?`radial-gradient(circle at 72% 5%,${mix(cb,'#ffffff',.08)} 0,${mix(cb,'#000000',.2)} 35%,${mix(cb,'#000000',.75)} 80%)`:T.bg;
  v={'--bg':bg,'--aside':rgba(mix(base,'#000000',.5),.94),'--panel':rgba(mix(base,'#000000',.1),.94),'--surf':mix(base,'#000000',.4),
   '--surf2':mix(base,'#000000',.2),'--bubble':mix(base,'#ffffff',.02),'--ububble':mix(mix(base,accent,.3),'#000000',.1),
   '--line':mix(base,'#ffffff',.14),'--line2':mix(base,'#ffffff',.2),'--text':'#edf7ff','--muted':mix(base,'#ffffff',.62),
   '--navtext':mix(base,'#ffffff',.7),'--navactive':mix(base,accent,.14),'--ghost':mix(base,'#000000',.25),
   '--ghosttext':mix(accent,'#ffffff',.6),'--head':mix(accent,'#ffffff',.6),
   '--hero':`linear-gradient(135deg,${rgba(mix(base,'#ffffff',.05),.95)},${rgba(mix(base,'#000000',.3),.92)})`,'--dash':rgba(mix(base,accent,.1),.78),
   '--orb1':mix(base,accent,.22),'--orb2':mix(base,'#000000',.12),'--orb3':mix(base,'#000000',.45),'--orb4':mix(base,'#000000',.72),'--bg-deep':mix(base,'#000000',.72)};
 }
 v['--blue']=accent;v['--blue2']=mix(accent,'#000000',.32);v['--glow']=rgba(accent,.25);
 v['--blue08']=rgba(accent,.08);v['--blue15']=rgba(accent,.15);v['--blue25']=rgba(accent,.25);v['--blue45']=rgba(accent,.45);v['--blue70']=rgba(accent,.7);v['--blue90']=rgba(accent,.9);
 v['--hue']=Math.round(hue(accent)-hue('#54c8ff'))+'deg';
 v['--onaccent']=lum(accent)>0.6?'#10202e':'#ffffff';
 for(const k in v)root.style.setProperty(k,v[k]);
 queueIcons();
 root.dataset.mode=light?'light':'dark';
 const m=document.querySelector('meta[name=theme-color]');if(m)m.content=light?'#f2f6fb':(cb?mix(cb,'#000000',.7):T.base);
}
function ui(){
 const id=localStorage.getItem('dragon_theme')||'dragon',T=THEMES[id]||THEMES.dragon;
 const cb=localStorage.getItem('dragon_bgcolor'),acc=(localStorage.getItem('dragon_accent')||'').toLowerCase();
 const b=document.getElementById('bgSwatches'),a=document.getElementById('accSwatches');if(!b||!a)return;
 b.innerHTML=Object.entries(THEMES).map(([k,t])=>`<button class="sw rect${!cb&&k===id?' on':''}" title="${t.label}" style="background:${t.bg}" onclick="dragonSetTheme('${k}')"></button>`).join('');
 a.innerHTML=ACCENTS.map(c=>`<button class="sw${c===acc?' on':''}" title="${c}" style="background:${c}" onclick="dragonSetAccent('${c}')"></button>`).join('');
 const bc=document.getElementById('bgColor'),ac=document.getElementById('accColor');
 if(bc)bc.value=cb||T.base;if(ac)ac.value=acc||T.accent;
 const n=document.getElementById('themeName');if(n)n.textContent='Current: '+(cb?'Custom colour':T.label)+(acc?' · custom accent':'');
}

// home-screen / tab icon + logo: the faceted dragon ball, tinted with the accent colour
let iconTimer=null;const BI={};
function loadBall(cb){if(BI.ok)return cb();const A=window.DRAGON_BALL;if(!A)return;let n=0;['base','top','dragon'].forEach(k=>{const i=new Image();i.onload=()=>{BI[k]=i;if(++n===3){BI.ok=1;cb()}};i.src=A[k]})}
function ballCanvas(acc,size,pad){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');
 const t=document.createElement('canvas');t.width=t.height=256;const tg=t.getContext('2d');tg.drawImage(BI.base,0,0,256,256);
 const d=tg.getImageData(0,0,256,256),px=d.data,[r,gg,b]=h2r(acc);
 const dk=[r*.07,gg*.07,b*.07],lt=[r*.35+165.75,gg*.35+165.75,b*.35+165.75];
 for(let i=0;i<px.length;i+=4){const s=px[i]/255;let R,G,B;if(s<.52){const q=s/.52;R=dk[0]+(r-dk[0])*q;G=dk[1]+(gg-dk[1])*q;B=dk[2]+(b-dk[2])*q}else{const q=(s-.52)/.48;R=r+(lt[0]-r)*q;G=gg+(lt[1]-gg)*q;B=b+(lt[2]-b)*q}px[i]=R;px[i+1]=G;px[i+2]=B}
 tg.putImageData(d,0,0);
 g.fillStyle='#050b18';g.fillRect(0,0,size,size);
 const cx=size/2,bs=size*(1-pad*2);
 const rg=g.createRadialGradient(cx,cx,bs*.4,cx,cx,size*.62);rg.addColorStop(0,rgba(acc,.55));rg.addColorStop(1,rgba(acc,0));g.fillStyle=rg;g.fillRect(0,0,size,size);
 g.imageSmoothingQuality='high';const o=(size-bs)/2;g.drawImage(t,o,o,bs,bs);g.drawImage(BI.top,o,o,bs,bs);g.drawImage(BI.dragon,o,o,bs,bs);return c}
function setIcons(){loadBall(()=>{try{
 const id=localStorage.getItem('dragon_theme')||'dragon',T=THEMES[id]||THEMES.dragon,acc=localStorage.getItem('dragon_accent')||T.accent;
 const u192=ballCanvas(acc,192,.1).toDataURL('image/png'),u512=ballCanvas(acc,512,.1).toDataURL('image/png');
 const set=(sel,rel,href)=>{let l=document.querySelector(sel);if(!l){l=document.createElement('link');l.rel=rel;document.head.appendChild(l)}l.href=href;return l};
 set('link[rel=icon]:not([sizes])','icon',u192);set('link[rel=apple-touch-icon]','apple-touch-icon',u192);
 const man={name:'Dragon AI',short_name:'Dragon AI',display:'standalone',background_color:'#050b18',theme_color:'#050b18',start_url:'.',icons:[{src:u192,sizes:'192x192',type:'image/png'},{src:u512,sizes:'512x512',type:'image/png',purpose:'any maskable'}]};
 set('link[rel=manifest]','manifest','data:application/manifest+json;base64,'+btoa(unescape(encodeURIComponent(JSON.stringify(man)))));
 const logo=ballCanvas(acc,128,.04).toDataURL('image/png');
 document.querySelectorAll('.brand img,#splash img,#orbBall,#hudOrb img').forEach(i=>{i.src=logo;i.style.filter='none';});
 const fab=document.getElementById('quickFab');
 if(fab){fab.textContent='';const img=document.createElement('img');img.src=logo;img.alt='Dragon ball';img.style.cssText='width:100%;height:100%;border-radius:50%;object-fit:contain';fab.appendChild(img)}
}catch(e){}})}
function queueIcons(){clearTimeout(iconTimer);iconTimer=setTimeout(setIcons,350)}
window.dragonSetTheme=id=>{localStorage.setItem('dragon_theme',id);localStorage.removeItem('dragon_bgcolor');apply();ui()};
window.dragonSetBg=c=>{localStorage.setItem('dragon_bgcolor',c);apply();ui()};
window.dragonSetAccent=c=>{localStorage.setItem('dragon_accent',c);apply();ui()};
window.dragonResetTheme=()=>{['dragon_theme','dragon_bgcolor','dragon_accent'].forEach(k=>localStorage.removeItem(k));apply();ui()};
apply();
document.addEventListener('DOMContentLoaded',ui);
})();
