// ===== Dragon AI 3D engine (Three.js scene viewer + built-in models) =====
// Dragon AI: 3D scene viewer for ANY object (car, house, dragon, tree, rocket ...).
// The AI describes an object as a list of "parts"; this file draws them with Three.js
// using soft shadows, reflections and a studio look. Drag = rotate, scroll / pinch = zoom.
(function(){
const URLS=['https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js','https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'];
let libP=null;
function lib(){
 if(window.THREE)return Promise.resolve();if(libP)return libP;
 libP=new Promise((res,rej)=>{let i=0;const next=()=>{if(window.THREE){res();return}
  if(i>=URLS.length){libP=null;rej(new Error('Could not load the 3D library. Check your internet connection.'));return}
  const sc=document.createElement('script');sc.src=URLS[i++];sc.onload=()=>window.THREE?res():next();sc.onerror=next;document.head.appendChild(sc)};next()});
 return libP}

// The whole viewer is ONE self-contained function so its source can also be embedded in the web pages Dragon exports.
function DRAGON_VIEWER(){
const toRad=d=>(+d||0)*Math.PI/180;
const num=(v,d)=>{v=+v;return isFinite(v)?v:d};
const vec=(a,d)=>Array.isArray(a)?[num(a[0],d),num(a[1],d),num(a[2],d)]:[d,d,d];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const T=()=>window.THREE;
function col(c,def){const k=new (T().Color)();try{k.set(c||def)}catch(e){k.set(def)}return k.convertSRGBToLinear()}

// smooth tapering tube along a curve (necks, tails, legs, branches, horns)
function taperedTube(pts,r0,r1,seg,rad){
 const THREE=T();const curve=new THREE.CatmullRomCurve3(pts.map(q=>new THREE.Vector3(q[0],q[1],q[2])));
 const fr=curve.computeFrenetFrames(seg,false),pos=[],idx=[];
 for(let i=0;i<=seg;i++){const t=i/seg,P=curve.getPointAt(t),N=fr.normals[i],B=fr.binormals[i],r=r0+(r1-r0)*t;
  for(let j=0;j<=rad;j++){const a=j/rad*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
   pos.push(P.x+r*(c*N.x+s*B.x),P.y+r*(c*N.y+s*B.y),P.z+r*(c*N.z+s*B.z))}}
 for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*(rad+1)+j,b=a+rad+1;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}

function geo(q){
 const THREE=T();const sh=String(q.shape||q.type||'box').toLowerCase();
 const sz=Array.isArray(q.size)?q.size:null;
 const R=num(q.radius??q.r,0.5),H=num(q.height??q.h,1),seg=clamp(Math.round(num(q.segments,32)),3,64);
 switch(sh){
  case 'box':case 'cube':{const s=sz?vec(sz,1):[1,1,1];return{g:new THREE.BoxGeometry(s[0],s[1],s[2])}}
  case 'sphere':case 'ellipsoid':{const s=sz?vec(sz,0.5):[R,R,R];return{g:new THREE.SphereGeometry(1,40,24),scale:s}}
  case 'cylinder':return{g:new THREE.CylinderGeometry(num(q.radiusTop,R),num(q.radiusBottom,R),H,seg)};
  case 'cone':return{g:new THREE.CylinderGeometry(0,R,H,seg)};
  case 'torus':return{g:new THREE.TorusGeometry(R,num(q.tube,R*0.25),16,Math.max(16,seg))};
  case 'lathe':{const pr=(q.profile||[]).map(p=>new THREE.Vector2(Math.max(0.001,num(p&&p[0],0.1)),num(p&&p[1],0)));if(pr.length<2)return null;return{g:new THREE.LatheGeometry(pr,48)}}
  case 'tube':{const pts=(q.points||[]).map(p=>vec(p,0));if(pts.length<2)return null;
   const r0=Math.max(0.005,num(q.radius??q.r,0.1)),r1=Math.max(0,num(q.radiusEnd,r0));
   return{g:taperedTube(pts,r0,r1,Math.min(120,pts.length*16),14),tube:{pts,r0,r1}}}
  case 'tetra':return{g:new THREE.TetrahedronGeometry(R)};
  case 'octa':return{g:new THREE.OctahedronGeometry(R)};
  case 'dodeca':return{g:new THREE.DodecahedronGeometry(R)};
  case 'icosa':return{g:new THREE.IcosahedronGeometry(R)};
  case 'plane':case 'sheet':{const s=sz?vec(sz,1):[1,1,1];return{g:new THREE.PlaneGeometry(s[0],s[1])}}
 }
 return null}

function makePart(q){
 const THREE=T();const G=geo(q);if(!G)return null;
 const mat=new THREE.MeshStandardMaterial({color:col(q.color,'#9aa7b5'),metalness:clamp(num(q.metal,0.1),0,1),roughness:clamp(num(q.rough,0.55),0.05,1),side:THREE.DoubleSide});
 if(q.opacity!=null&&num(q.opacity,1)<1){mat.transparent=true;mat.opacity=clamp(num(q.opacity,1),0.05,1);mat.depthWrite=false}
 if(q.emissive){mat.emissive=col(q.emissive,'#000000');mat.emissiveIntensity=num(q.glow,1.2)}
 const inner=new THREE.Group();const p=vec(q.pos||q.position,0),r=vec(q.rot||q.rotation,0);
 inner.position.set(p[0],p[1],p[2]);inner.rotation.set(toRad(r[0]),toRad(r[1]),toRad(r[2]));
 const m=new THREE.Mesh(G.g,mat);m.castShadow=!mat.transparent;m.receiveShadow=true;
 if(G.scale)m.scale.set(G.scale[0],G.scale[1],G.scale[2]);
 inner.add(m);
 if(G.tube&&!q.nocap){ // round the two ends of a tube
  const sg=new THREE.SphereGeometry(1,20,14),a=G.tube.pts[0],b=G.tube.pts[G.tube.pts.length-1];
  const c1=new THREE.Mesh(sg,mat);c1.position.set(a[0],a[1],a[2]);c1.scale.setScalar(G.tube.r0);c1.castShadow=true;inner.add(c1);
  if(G.tube.r1>0.02){const c2=new THREE.Mesh(sg,mat);c2.position.set(b[0],b[1],b[2]);c2.scale.setScalar(G.tube.r1);c2.castShadow=true;inner.add(c2)}}
 const o=new THREE.Group();o.add(inner);
 const mir=String(q.mirror||'').toLowerCase();
 if(/[xyz]/.test(mir)){const g2=new THREE.Group();g2.scale.set(mir.includes('x')?-1:1,mir.includes('y')?-1:1,mir.includes('z')?-1:1);g2.add(inner.clone());o.add(g2)}
 return o}

function make(box){
 const THREE=T();
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setClearColor(0x000000,0);
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
 renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 box.innerHTML='';box.appendChild(renderer.domElement);
 const el=renderer.domElement;el.style.cssText='display:block;width:100%;height:100%;touch-action:none;cursor:grab';
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,0.05,2000);

 // studio reflections: a soft gradient sky with two bright light-boxes
 try{
  const pm=new THREE.PMREMGenerator(renderer),env=new THREE.Scene(),sg=new THREE.SphereGeometry(40,32,16),pa=sg.attributes.position,cs=[];
  for(let i=0;i<pa.count;i++){const t=(pa.getY(i)/40+1)/2;cs.push(0.03+0.65*t,0.035+0.75*t,0.05+0.95*t)}
  sg.setAttribute('color',new THREE.Float32BufferAttribute(cs,3));
  env.add(new THREE.Mesh(sg,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
  const bm=new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB(5,5,5),side:THREE.DoubleSide});
  [[15,20,10],[-22,10,-6]].forEach(v=>{const b=new THREE.Mesh(new THREE.PlaneGeometry(16,8),bm);b.position.set(v[0],v[1],v[2]);b.lookAt(0,0,0);env.add(b)});
  scene.environment=pm.fromScene(env,0.02).texture;pm.dispose();
 }catch(e){}

 scene.add(new THREE.HemisphereLight(0xbcd4ff,0x1a1a28,0.35));
 const key=new THREE.DirectionalLight(0xffffff,1.6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-0.0004;key.shadow.normalBias=0.02;scene.add(key,key.target);
 const rim=new THREE.DirectionalLight(0x6fb8ff,0.8);scene.add(rim);
 const floor=new THREE.Mesh(new THREE.CircleGeometry(1,72),new THREE.MeshStandardMaterial({color:col('#1a2b49'),metalness:0.25,roughness:0.75}));
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 const root=new THREE.Group();scene.add(root);

 let theta=0.75,phi=1.25,dist=10,minD=1,maxD=100,R=2,spinOn=true,dragging=false,dirty=true,floorOn=true,lastGround=true;
 const target=new THREE.Vector3();
 function place(){camera.position.set(target.x+dist*Math.sin(phi)*Math.sin(theta),target.y+dist*Math.cos(phi),target.z+dist*Math.sin(phi)*Math.cos(theta));camera.lookAt(target);dirty=true}
 function resize(){const w=box.clientWidth,h=box.clientHeight;if(w<10||h<10)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true}
 function fit(){
  const b=new THREE.Box3().setFromObject(root);if(b.isEmpty())b.set(new THREE.Vector3(-1,0,-1),new THREE.Vector3(1,2,1));
  const size=b.getSize(new THREE.Vector3()),ctr=b.getCenter(new THREE.Vector3());
  R=Math.max(0.5,size.length()/2);target.copy(ctr);
  camera.near=R/100;camera.far=R*80;camera.updateProjectionMatrix();
  key.position.set(ctr.x+R*1.2,b.max.y+R*1.6,ctr.z+R*1.0);key.target.position.copy(ctr);
  const sc=key.shadow.camera;sc.left=-R*1.7;sc.right=R*1.7;sc.top=R*1.7;sc.bottom=-R*1.7;sc.near=R*0.1;sc.far=R*9;sc.updateProjectionMatrix();
  rim.position.set(ctr.x-R*1.5,ctr.y+R*0.6,ctr.z-R*1.5);
  floor.position.set(ctr.x,b.min.y-0.003,ctr.z);floor.scale.set(R*2.4,R*2.4,1);
  theta=0.75;phi=1.25;dist=R*2.4;minD=R*0.6;maxD=R*8;place()}
 function zoom(f){dist=clamp(dist*f,minD,maxD);place()}

 // mouse / touch controls
 const ptrs=new Map();let pinch=0;
 const gap=()=>{const v=[...ptrs.values()];return v.length<2?0:Math.hypot(v[0].x-v[1].x,v[0].y-v[1].y)};
 el.addEventListener('pointerdown',e=>{try{el.setPointerCapture(e.pointerId)}catch(_){}ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});dragging=true;el.style.cursor='grabbing';if(ptrs.size===2)pinch=gap()});
 el.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(ptrs.size===1){theta-=dx*0.008;phi=clamp(phi-dy*0.008,0.12,Math.PI-0.12);place()}
  else if(ptrs.size===2){const d=gap();if(pinch>0&&d>0)zoom(pinch/d);pinch=d}});
 const up=e=>{ptrs.delete(e.pointerId);if(!ptrs.size){dragging=false;el.style.cursor='grab'}pinch=0};
 el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
 el.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-120,120)*0.0012))},{passive:false});
 el.addEventListener('dblclick',()=>fit());
 if(window.ResizeObserver)new ResizeObserver(resize).observe(box);

 // Low-RAM 3D loop: animates only while the viewer is visible; a slow poll wakes it on return.
 let last=performance.now(),rafId=0,pollId=0;
 function frame(now){
  rafId=0;
  if(document.hidden||box.offsetParent===null){
   if(!pollId)pollId=setInterval(()=>{if(!document.hidden&&box.offsetParent!==null){clearInterval(pollId);pollId=0;last=performance.now();if(!rafId)rafId=requestAnimationFrame(frame)}},300);
   last=now;return}
  const dt=Math.min(0.05,(now-last)/1000);last=now;
  if(spinOn&&!dragging&&root.children.length){theta+=dt*0.45;place()}
  if(dirty){dirty=false;renderer.render(scene,camera)}
  rafId=requestAnimationFrame(frame);
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!rafId){last=performance.now();rafId=requestAnimationFrame(frame)}});
 rafId=requestAnimationFrame(frame);
 resize();

 function build(spec){
  for(const c of [...root.children]){root.remove(c);c.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material.dispose)o.material.dispose()})}
  let n=0;for(const q of (spec.parts||[]).slice(0,spec.maxParts||220)){try{const o=makePart(q||{});if(o){root.add(o);n++}}catch(e){}}
  lastGround=spec.ground!==false;floor.visible=floorOn&&lastGround;
  resize();fit();return n}
 async function loadGLB(src){
  let buf;if(src instanceof ArrayBuffer)buf=src;else{const r=await fetch(src);if(!r.ok)throw new Error('Could not download the model ('+r.status+').');buf=await r.arrayBuffer()}
  const gltf=await new Promise((res,rej)=>new THREE.GLTFLoader().parse(buf,'',res,rej));
  for(const c of [...root.children]){root.remove(c);c.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
  const obj=gltf.scene;let b=new THREE.Box3().setFromObject(obj),sz=b.getSize(new THREE.Vector3());obj.scale.multiplyScalar(4/(Math.max(sz.x,sz.y,sz.z)||1));
  b=new THREE.Box3().setFromObject(obj);const c=b.getCenter(new THREE.Vector3());obj.position.set(-c.x,-b.min.y,-c.z);
  obj.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material)o.material.side=THREE.DoubleSide}});
  root.add(obj);lastGround=true;floor.visible=floorOn;resize();fit();return 1}
 function buildGroup(spec){const g=new THREE.Group();for(const q of (spec.parts||[]).slice(0,spec.maxParts||220)){try{const o=makePart(q||{});if(o)g.add(o)}catch(e){}}return g}
 return{build,loadGLB,buildGroup,resize,
  render(){dirty=true;renderer.render(scene,camera)},
  spin(on){spinOn=!!on},isSpinning(){return spinOn},
  zoomTo(){fit()},
  rotate(deg){theta+=toRad(deg);place()},
  setBackground(css){box.style.background=css},
  setFloor(on){floorOn=!!on;floor.visible=floorOn&&lastGround;dirty=true},
  setFloorTint(hex){floor.material.color=col(hex,'#1a2b49');dirty=true},
  pngURI(){renderer.render(scene,camera);return el.toDataURL('image/png')}};
}
 make.makePart=makePart;return make}
window.DRAGON_VIEWER=DRAGON_VIEWER;window.dragonLoadThree=lib;

let glP=null;
function libGLTF(){
 if(window.THREE&&THREE.GLTFLoader)return Promise.resolve();if(glP)return glP;
 glP=new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js';
  sc.onload=()=>THREE.GLTFLoader?res():rej(new Error('3D model loader failed.'));sc.onerror=()=>{glP=null;rej(new Error('Could not load the 3D model loader. Check your internet.'))};document.head.appendChild(sc)});
 return glP}
window.dragonScene3D=async function(container){await lib();return DRAGON_VIEWER()(container)};
window.dragonLoadGLB=async function(sv,url){await libGLTF();return sv.loadGLB(url)};
})();

// ---------- built-in models: open instantly, no AI and no internet needed ----------
(function(){
const bx=(pos,size,color,o)=>Object.assign({shape:'box',pos,size,color},o||{});
const sp=(pos,size,color,o)=>Object.assign({shape:'sphere',pos,size,color},o||{});
const cy=(pos,radius,height,color,o)=>Object.assign({shape:'cylinder',pos,radius,height,color},o||{});
const co=(pos,radius,height,color,o)=>Object.assign({shape:'cone',pos,radius,height,color},o||{});
const tb=(points,radius,radiusEnd,color,o)=>Object.assign({shape:'tube',points,radius,radiusEnd,color},o||{});
const MIR={mirror:'x'};
const B={
 car(){const red='#d11f2a',dark='#16181d',glass='#8fc6ff',gl={color:glass,opacity:.55,metal:.9,rough:.1};return{title:'Sports car',parts:[
  bx([0,0.5,0],[1.8,0.5,4.2],red,{metal:.65,rough:.3}),
  bx([0,0.84,1.35],[1.74,0.12,1.5],red,{rot:[6,0,0],metal:.65,rough:.3}),
  bx([0,0.84,-1.6],[1.74,0.14,1.0],red,{rot:[-4,0,0],metal:.65,rough:.3}),
  bx([0,1.37,-0.35],[1.5,0.07,1.05],red,{metal:.65,rough:.3}),
  Object.assign({shape:'plane',pos:[0,1.065,0.675],size:[1.46,0.86],rot:[-49,0,0]},gl),
  Object.assign({shape:'plane',pos:[0,1.075,-1.325],size:[1.46,0.78],rot:[45,0,0]},gl),
  Object.assign({shape:'plane',pos:[0.76,1.08,-0.35],size:[1.45,0.5],rot:[0,90,0],mirror:'x'},gl),
  bx([0.76,1.04,0.35],[0.05,0.62,0.07],dark,{rot:[-30,0,0],mirror:'x'}),bx([0.76,1.04,-1.1],[0.05,0.62,0.07],dark,{rot:[30,0,0],mirror:'x'}),
  bx([0,0.3,2.1],[1.7,0.14,0.14],dark),bx([0,0.32,-2.1],[1.7,0.14,0.14],dark),
  bx([0,0.55,2.11],[0.8,0.14,0.05],'#050505'),
  cy([0.95,0.42,1.4],0.42,0.32,'#0c0c0e',{rot:[0,0,90],rough:.95,mirror:'x'}),cy([0.95,0.42,-1.4],0.42,0.32,'#0c0c0e',{rot:[0,0,90],rough:.95,mirror:'x'}),
  cy([1.0,0.42,1.4],0.27,0.3,'#c9ced6',{rot:[0,0,90],metal:.95,rough:.2,mirror:'x'}),cy([1.0,0.42,-1.4],0.27,0.3,'#c9ced6',{rot:[0,0,90],metal:.95,rough:.2,mirror:'x'}),
  sp([0.6,0.78,2.04],[0.2,0.1,0.08],'#fff4c2',{emissive:'#fff1b0',glow:1.6,mirror:'x'}),
  bx([0.6,0.78,-2.1],[0.4,0.1,0.05],'#ff2020',{emissive:'#ff1010',glow:1.4,mirror:'x'}),
  bx([0,1.12,-2.0],[1.6,0.06,0.4],dark,{metal:.4}),bx([0.55,0.98,-2.0],[0.07,0.3,0.07],dark,{mirror:'x'}),
  bx([0.97,0.95,0.55],[0.2,0.1,0.15],red,{mirror:'x'}),bx([0.92,0.6,0],[0.04,0.08,1.2],dark,{mirror:'x'})]}},
 house(){return{title:'House',parts:[
  bx([0,0.9,0],[2.8,1.8,2.8],'#ead9b5',{rough:.9}),
  co([0,2.55,0],2.15,1.5,'#a3412d',{segments:4,rot:[0,45,0],rough:.8}),
  bx([0.9,2.6,-0.5],[0.4,1.1,0.4],'#7a3b2c'),
  bx([0,0.7,1.41],[0.7,1.4,0.08],'#6b4226'),sp([0.2,0.7,1.46],[0.05,0.05,0.05],'#e8c34a',{metal:.9}),
  bx([0.8,1.1,1.41],[0.5,0.5,0.06],'#9fd4ff',{emissive:'#ffd27a',glow:.8,opacity:.8,mirror:'x'}),
  bx([1.41,1.1,0],[0.06,0.5,0.5],'#9fd4ff',{emissive:'#ffd27a',glow:.8,opacity:.8,mirror:'x'}),
  bx([0,0.06,2.1],[0.9,0.08,1.0],'#a8a8a8'),
  sp([-1.0,0.35,1.55],[0.4,0.35,0.4],'#2f8f3f'),sp([1.0,0.35,1.55],[0.4,0.35,0.4],'#2f8f3f')]}},
 tree(){const g=['#2e8b3a','#3da24a','#256f31'];return{title:'Tree',parts:[
  tb([[0,0,0],[0.08,1,0.04],[-0.05,2,0],[0,2.7,0]],0.32,0.16,'#6b4a2b',{rough:1}),
  tb([[0,1.7,0],[0.8,2.4,0.1],[1.3,3.0,0.1]],0.12,0.05,'#6b4a2b'),
  tb([[0,1.9,0],[-0.8,2.5,-0.2],[-1.3,3.1,-0.1]],0.12,0.05,'#6b4a2b'),
  tb([[0.1,0.1,0],[0.7,0.0,0.3],[1.1,0.0,0.5]],0.12,0.04,'#6b4a2b'),
  tb([[-0.1,0.1,0],[-0.6,0.0,-0.4],[-1.0,0.0,-0.5]],0.12,0.04,'#6b4a2b'),
  sp([0,3.3,0],[1.5,1.2,1.5],g[0],{rough:.9}),sp([1.1,3.1,0.1],[1.0,0.85,1.0],g[1],{rough:.9}),
  sp([-1.1,3.2,-0.1],[1.0,0.9,1.0],g[2],{rough:.9}),sp([0.2,3.9,0.5],[1.0,0.8,1.0],g[1],{rough:.9}),
  sp([-0.3,3.7,-0.6],[0.9,0.8,0.9],g[0],{rough:.9}),sp([0.7,2.7,-0.7],[0.8,0.65,0.8],g[2],{rough:.9})]}},
 rocket(){return{title:'Rocket',ground:false,parts:[
  cy([0,2.2,0],0.6,3,'#f2f4f8',{metal:.5,rough:.3}),
  co([0,4.25,0],0.6,1.1,'#d11f2a',{metal:.5,rough:.3}),
  {shape:'torus',pos:[0,1.5,0],radius:0.61,tube:0.05,rot:[90,0,0],color:'#d11f2a'},
  {shape:'torus',pos:[0,3.3,0],radius:0.61,tube:0.05,rot:[90,0,0],color:'#d11f2a'},
  sp([0,2.7,0.55],[0.26,0.26,0.1],'#6fc3ff',{emissive:'#3a9bff',glow:.8,metal:.8,rough:.1}),
  {shape:'torus',pos:[0,2.7,0.56],radius:0.27,tube:0.04,color:'#aab2bd',metal:.9,rough:.3},
  bx([0.85,1.0,0],[0.8,1.1,0.1],'#d11f2a',{rot:[0,0,-12],mirror:'x'}),
  bx([0,1.0,0.85],[0.1,1.1,0.8],'#d11f2a',{rot:[12,0,0],mirror:'z'}),
  cy([0,0.5,0],0.5,0.5,'#3a3f48',{radiusTop:0.38,metal:.8,rough:.4}),
  co([0,-0.25,0],0.32,1.4,'#ffb52e',{rot:[180,0,0],emissive:'#ff7a00',glow:2}),
  co([0,-0.1,0],0.2,1.0,'#fff3b0',{rot:[180,0,0],emissive:'#ffe27a',glow:2.5})]}},
 castle(){const st='#b9b4a6',ro='#2f5fa8',parts=[
  bx([0,1,2.5],[5,2,0.5],st,{rough:.95,mirror:'z'}),bx([2.5,1,0],[0.5,2,5],st,{rough:.95,mirror:'x'}),
  bx([0,1.6,0],[2,3.2,2],'#c9c4b6',{rough:.95}),co([0,3.9,0],1.5,1.4,ro,{segments:4,rot:[0,45,0]}),
  bx([0,0.7,2.77],[1.2,1.4,0.1],'#3b2a1a',{mirror:'z'}),tb([[0,3.2,0],[0,4.7,0]],0.04,0.04,'#444')];
  for(const x of [-2.4,2.4])for(const z of [-2.5,2.5]){parts.push(cy([x,1.7,z],0.75,3.4,'#cfcabb',{rough:.95}),co([x,4.1,z],0.95,1.4,ro))}
  for(let x=-1.5;x<=1.5;x+=1)parts.push(bx([x,2.17,2.5],[0.45,0.35,0.55],st,{mirror:'z'}));
  parts.push(bx([0.35,4.55,0],[0.7,0.4,0.04],'#d11f2a'));
  return{title:'Castle',parts}},
 robot(){const bl='#3b7ddd',gr='#9aa4b2';return{title:'Robot',parts:[
  bx([0,1.95,0],[1.3,1.4,0.85],bl,{metal:.7,rough:.3}),bx([0,3.05,0],[0.9,0.75,0.75],gr,{metal:.8,rough:.3}),
  cy([0,2.75,0],0.18,0.25,'#555b66',{metal:.8}),
  sp([0.22,3.1,0.38],[0.12,0.12,0.06],'#40f0ff',{emissive:'#20e0ff',glow:2,mirror:'x'}),
  bx([0,2.88,0.38],[0.4,0.05,0.04],'#222'),
  tb([[0,3.43,0],[0,3.75,0]],0.03,0.03,'#555b66'),sp([0,3.82,0],[0.1,0.1,0.1],'#ff3b3b',{emissive:'#ff1010',glow:2}),
  sp([0,2.1,0.44],[0.22,0.22,0.06],'#ffd23f',{emissive:'#ffb800',glow:1.6}),
  bx([0.95,2.0,0],[0.3,1.2,0.3],gr,{metal:.8,mirror:'x'}),sp([0.95,1.3,0],[0.25,0.25,0.25],'#555b66',{mirror:'x'}),
  sp([0.95,2.6,0],[0.3,0.3,0.3],bl,{metal:.7,mirror:'x'}),
  bx([0.35,0.6,0],[0.42,1.2,0.5],gr,{metal:.8,mirror:'x'}),bx([0.35,0.1,0.15],[0.5,0.2,0.85],'#555b66',{mirror:'x'})]}},
 dragon(){const c='#1d6fb8',d='#0f3f73',l='#9be3ff';return{title:'Dragon',ground:false,parts:[
  sp([0,2,0],[0.8,0.7,1.5],c,{metal:.3,rough:.45}),sp([0,1.75,0.1],[0.6,0.45,1.3],l,{rough:.6}),
  tb([[0,2.3,1.0],[0,2.9,1.6],[0,3.5,1.9],[0,3.9,2.3]],0.38,0.25,c,{metal:.3,rough:.45}),
  sp([0,3.95,2.7],[0.38,0.3,0.55],c,{metal:.3,rough:.45}),sp([0,3.82,3.1],[0.25,0.2,0.4],d),
  sp([0.2,4.07,2.8],[0.08,0.08,0.08],'#ffd21f',{emissive:'#ffb800',glow:2,mirror:'x'}),
  co([0.15,4.3,2.5],0.08,0.55,l,{rot:[-35,0,-10],mirror:'x'}),co([0.1,4.2,2.3],0.06,0.4,l,{rot:[-40,0,-15],mirror:'x'}),
  tb([[0,1.8,-1.2],[0,1.3,-2.2],[0.3,1.0,-3.3],[-0.2,1.2,-4.4]],0.42,0.03,c,{metal:.3,rough:.45}),
  co([-0.2,1.25,-4.7],0.14,0.45,l,{rot:[-90,0,0]}),
  tb([[0.45,1.7,0.5],[0.65,1.2,0.8],[0.65,0.8,1.15]],0.17,0.1,c,{mirror:'x'}),
  tb([[0.45,1.7,-0.6],[0.65,1.2,-0.9],[0.65,0.8,-1.2]],0.19,0.1,c,{mirror:'x'}),
  co([0.65,0.7,1.3],0.05,0.2,'#e8f6ff',{rot:[70,0,0],mirror:'x'}),co([0.65,0.7,-1.05],0.05,0.2,'#e8f6ff',{rot:[70,0,0],mirror:'x'}),
  tb([[0.5,2.5,0],[1.8,3.7,-0.2],[3.2,4.2,-0.7]],0.1,0.04,d,{mirror:'x'}),
  tb([[0.5,2.5,0],[2.0,3.3,-1.2],[3.1,3.6,-1.9]],0.06,0.03,d,{mirror:'x'}),
  tb([[0.5,2.5,0],[1.4,2.9,-1.4],[2.0,3.0,-2.3]],0.06,0.03,d,{mirror:'x'}),
  {shape:'plane',pos:[2.0,3.35,-0.9],size:[2.9,1.9],rot:[-80,0,14],color:'#2a8fd6',opacity:.78,emissive:'#0b4f88',glow:.5,mirror:'x'},
  ...[1.1,0.6,0.1,-0.4,-0.9,-1.3].map(z=>co([0,2.75-(z<0?0.05:0),z],0.07,0.3,l)),
  ...[-1.6,-2.2,-2.8,-3.4].map((z,i)=>co([0,1.5-i*0.17,z],0.07,0.28,l))]}}
};

const pl=(pos,size,color,o)=>Object.assign({shape:'plane',pos,size,color},o||{});
const to=(pos,radius,tube,color,o)=>Object.assign({shape:'torus',pos,radius,tube,color},o||{});
// facing +z, standing on y=0
Object.assign(B,{
 cube:()=>({title:'Cube',parts:[bx([0,1,0],[2,2,2],'#4aa3ff',{metal:.2,rough:.35})]}),
 sphere:()=>({title:'Sphere',parts:[sp([0,1.2,0],[1.2,1.2,1.2],'#ff6b6b',{metal:.3,rough:.25})]}),
 cone:()=>({title:'Cone',parts:[co([0,1.3,0],1.1,2.6,'#ffb84a',{metal:.2,rough:.35})]}),
 cylinder:()=>({title:'Cylinder',parts:[cy([0,1.2,0],0.9,2.4,'#7bd88f',{metal:.2,rough:.35})]}),
 pyramid:()=>({title:'Pyramid',parts:[co([0,1.1,0],1.7,2.2,'#e3b04b',{segments:4,rot:[0,45,0],rough:.7})]}),
 torus:()=>({title:'Torus',parts:[to([0,1.5,0],1.1,0.4,'#c04bff',{metal:.3,rough:.3})]}),
 prism:()=>({title:'Triangular prism',parts:[cy([0,0.65,0],1.3,2.4,'#4ad2c8',{segments:3,rot:[-90,0,90],metal:.2,rough:.4})]}),
 tetra:()=>({title:'Tetrahedron',ground:false,parts:[{shape:'tetra',pos:[0,1.5,0],radius:1.5,color:'#ff7a45',metal:.3,rough:.35}]}),
 octa:()=>({title:'Octahedron',ground:false,parts:[{shape:'octa',pos:[0,1.5,0],radius:1.5,color:'#5b8cff',metal:.3,rough:.3}]}),
 dodeca:()=>({title:'Dodecahedron',ground:false,parts:[{shape:'dodeca',pos:[0,1.5,0],radius:1.5,color:'#3ddc84',metal:.3,rough:.3}]}),
 icosa:()=>({title:'Icosahedron',ground:false,parts:[{shape:'icosa',pos:[0,1.5,0],radius:1.5,color:'#ff4d9d',metal:.3,rough:.3}]}),
 motorcycle(){const rd='#c4161c',bk='#16181d',gy='#b8bec9',p=[];
  for(const z of [-0.95,0.95]){p.push(to([0,0.52,z],0.42,0.1,'#101010',{rot:[0,90,0],rough:.95}),cy([0,0.52,z],0.38,0.1,'#d5d9e0',{rot:[0,0,90],metal:.9,rough:.25}),cy([0,0.52,z],0.07,0.2,gy,{rot:[0,0,90],metal:.9}));
   for(const a of [0,60,120])p.push(cy([0,0.52,z],0.012,0.76,gy,{rot:[a,0,0],metal:.8}))}
  p.push(tb([[0.1,1.3,0.6],[0.1,0.9,0.78],[0.1,0.52,0.95]],0.04,0.03,gy,{metal:.9,rough:.25,mirror:'x'}),
   tb([[0,0.6,-0.95],[0,0.75,-0.3],[0,1.0,0.3],[0,1.2,0.62]],0.05,0.05,'#2a2d34',{metal:.5}),
   tb([[0,0.45,0.0],[0,0.4,0.5],[0,0.55,0.8]],0.04,0.04,'#2a2d34',{metal:.5}),
   tb([[0.1,0.58,-0.1],[0.1,0.52,-0.95]],0.04,0.035,'#2a2d34',{metal:.5,mirror:'x'}),
   bx([0,0.55,0.12],[0.38,0.5,0.62],'#4a4f5a',{metal:.7,rough:.4}),bx([0,0.86,0.22],[0.34,0.2,0.34],'#6a707c',{metal:.7,rough:.4}),
   cy([0.17,0.45,0.15],0.05,0.1,gy,{rot:[0,0,90],metal:.9}),
   sp([0,1.18,0.32],[0.24,0.22,0.46],rd,{metal:.6,rough:.28}),sp([0,1.03,-0.4],[0.17,0.07,0.42],bk,{rough:.8}),
   tb([[0,1.0,-0.7],[0,1.08,-1.05],[0,1.05,-1.25]],0.08,0.05,rd,{metal:.5,rough:.35}),
   cy([0.2,0.42,-0.45],0.06,1.0,gy,{rot:[90,0,0],metal:.95,rough:.2}),cy([0.2,0.42,-0.97],0.055,0.04,'#222',{rot:[90,0,0]}),
   tb([[-0.46,1.3,0.52],[-0.22,1.34,0.6],[0.22,1.34,0.6],[0.46,1.3,0.52]],0.022,0.022,bk),
   cy([0.46,1.3,0.52],0.032,0.18,bk,{rot:[0,0,90]}),cy([-0.46,1.3,0.52],0.032,0.18,bk,{rot:[0,0,90]}),
   sp([0,1.3,0.78],[0.17,0.17,0.13],'#2a2d34',{metal:.6}),sp([0,1.3,0.86],[0.13,0.13,0.06],'#fff4c2',{emissive:'#fff1b0',glow:1.8}),
   cy([0,1.42,0.55],0.1,0.06,'#2a2d34',{}),bx([0,0.84,-1.28],[0.2,0.06,0.04],'#ff2020',{emissive:'#ff1010',glow:1.4}),
   cy([0.22,0.35,-0.05],0.025,0.2,gy,{rot:[0,0,90],metal:.9,mirror:'x'}),
   tb([[0.3,0.7,0.9],[0.3,0.7,1.0]],0.01,0.01,gy,{}));
  return{title:'Motorcycle',parts:p}},
 bicycle(){const fr='#d11f2a',bl='#15171c',gy='#aab2bd',p=[];
  for(const z of [-1.0,1.0]){p.push(to([0,0.55,z],0.55,0.05,bl,{rot:[0,90,0],rough:.9}),cy([0,0.55,z],0.05,0.14,gy,{rot:[0,0,90],metal:.9,rough:.3}));
   for(const a of [0,45,90,135])p.push(cy([0,0.55,z],0.006,1.06,gy,{rot:[a,0,0],metal:.8,rough:.4}))}
  const T=(pts,r)=>p.push(tb(pts,r,r,fr,{metal:.5,rough:.35}));
  T([[0,0.45,-0.1],[0,0.95,0.72]],0.035);T([[0,1.15,-0.3],[0,1.2,0.65]],0.03);T([[0,0.45,-0.1],[0,1.15,-0.3]],0.032);
  T([[0,1.15,-0.3],[0,0.55,-1.0]],0.022);T([[0,0.45,-0.1],[0,0.55,-1.0]],0.022);T([[0,0.95,0.72],[0,1.22,0.65]],0.04);
  p.push(tb([[0.06,0.95,0.72],[0.06,0.55,1.0]],0.025,0.02,gy,{metal:.8}),tb([[-0.06,0.95,0.72],[-0.06,0.55,1.0]],0.025,0.02,gy,{metal:.8}),
   tb([[0,1.2,0.65],[0,1.32,0.64]],0.025,0.025,bl),tb([[-0.38,1.3,0.58],[-0.2,1.34,0.63],[0.2,1.34,0.63],[0.38,1.3,0.58]],0.02,0.02,bl),
   tb([[0,1.15,-0.3],[0,1.27,-0.33]],0.025,0.025,gy,{metal:.8}),bx([0,1.3,-0.4],[0.16,0.06,0.34],bl,{rough:.8}),
   cy([0,0.45,-0.1],0.04,0.34,gy,{rot:[0,0,90],metal:.9}),cy([0.06,0.45,-0.1],0.15,0.015,gy,{rot:[0,0,90],metal:.9}),
   tb([[0.16,0.45,-0.1],[0.16,0.25,-0.1]],0.015,0.015,gy),tb([[-0.16,0.45,-0.1],[-0.16,0.65,-0.1]],0.015,0.015,gy),
   bx([0.2,0.25,-0.1],[0.1,0.03,0.07],bl),bx([-0.2,0.65,-0.1],[0.1,0.03,0.07],bl),sp([0,1.38,0.68],[0.05,0.05,0.04],'#fff4c2',{emissive:'#fff1b0',glow:1.5}));
  return{title:'Bicycle',parts:p}},
 chair(){const wd='#a0653a',p=[bx([0,1,0],[1.2,0.12,1.2],wd,{rough:.7}),bx([0,1.7,-0.55],[1.2,1.2,0.1],wd,{rough:.7}),
   bx([0.5,0.5,0.5],[0.12,1,0.12],wd,{rough:.7,mirror:'xz'}),bx([0.5,0.5,-0.5],[0.12,1,0.12],wd,{rough:.7,mirror:'xz'}),
   bx([0,0.6,0.5],[1.0,0.08,0.08],wd,{rough:.7}),bx([0,0.6,-0.5],[1.0,0.08,0.08],wd,{rough:.7}),
   bx([0,1.12,0.02],[1.1,0.1,1.1],'#2f5fa8',{rough:.9})];
  for(const y of [1.45,1.75,2.05])p.push(bx([0,y,-0.48],[1.0,0.1,0.04],'#7a4a26',{rough:.7}));
  return{title:'Chair',parts:p}},
 table(){const wd='#8a5a34';return{title:'Table',parts:[bx([0,1.2,0],[3,0.15,1.7],wd,{rough:.6}),
   bx([1.3,0.6,0.65],[0.16,1.2,0.16],wd,{rough:.7,mirror:'xz'}),bx([1.3,0.6,-0.65],[0.16,1.2,0.16],wd,{rough:.7,mirror:'xz'}),
   bx([0,0.35,0.65],[2.5,0.08,0.08],wd,{mirror:'z'}),bx([1.3,0.35,0],[0.08,0.08,1.2],wd,{mirror:'x'})]}},
 airplane(){const w='#f3f5f9',b='#1f4e8c';return{title:'Airplane',ground:false,parts:[
  cy([0,1.2,0],0.36,3.2,w,{rot:[90,0,0],metal:.4,rough:.3}),sp([0,1.2,1.6],[0.36,0.36,0.55],w,{metal:.4,rough:.3}),
  co([0,1.26,-2.4],0.36,1.6,w,{rot:[-90,0,0],metal:.4,rough:.3}),
  bx([1.25,1.1,0.1],[2.4,0.07,0.9],w,{rot:[0,14,3],metal:.3,mirror:'x'}),bx([2.5,1.12,-0.25],[0.4,0.1,0.35],b,{rot:[0,14,3],mirror:'x'}),
  bx([0,1.8,-2.0],[0.06,0.9,0.7],b,{rot:[-18,0,0]}),bx([0.55,1.3,-2.0],[1.0,0.05,0.4],w,{rot:[0,12,0],mirror:'x'}),
  cy([1.0,0.9,0.5],0.17,0.7,'#3a3f48',{rot:[90,0,0],metal:.8,rough:.4,mirror:'x'}),cy([1.0,0.9,0.88],0.12,0.04,'#222',{rot:[90,0,0],mirror:'x'}),
  sp([0,1.42,1.75],[0.3,0.12,0.3],'#6fc3ff',{metal:.9,rough:.1,opacity:.7}),
  ...[1.1,0.7,0.3,-0.1,-0.5,-0.9,-1.3].map(z=>sp([0.355,1.3,z],[0.03,0.06,0.07],'#4a90e2',{mirror:'x'})),
  bx([0,1.2,0],[0.74,0.05,3.0],b,{})]}},
 boat(){return{title:'Sailboat',parts:[
  sp([0,0.45,0],[0.95,0.45,2.4],'#1f4e8c',{metal:.3,rough:.4}),sp([0,0.87,0],[0.62,0.07,1.5],'#c9965a',{rough:.8}),
  bx([0,1.15,-0.5],[0.7,0.5,1.0],'#f3f5f9',{rough:.5}),bx([0.36,1.2,-0.5],[0.02,0.2,0.5],'#4a90e2',{mirror:'x'}),
  tb([[0,0.9,0.5],[0,3.4,0.5]],0.05,0.035,'#d8d8d8',{metal:.7,rough:.3}),
  pl([0,2.0,-0.3],[1.7,2.4],'#fafafa',{rot:[0,90,0],rough:.9}),pl([0,1.9,1.1],[0.9,1.9],'#d11f2a',{rot:[0,90,0],rough:.9}),
  tb([[0,1.1,0.5],[0,1.0,-1.1]],0.03,0.03,'#d8d8d8'),tb([[0,3.4,0.5],[0,0.95,2.0]],0.012,0.012,'#bbb')]}},
 bottle(){return{title:'Bottle',parts:[
  {shape:'lathe',pos:[0,0,0],profile:[[0.001,0],[0.5,0],[0.56,0.15],[0.56,2.0],[0.5,2.4],[0.3,2.8],[0.2,3.0],[0.2,3.5],[0.001,3.5]],color:'#3fbf7f',opacity:.5,metal:.1,rough:.1},
  {shape:'lathe',pos:[0,0,0],profile:[[0.001,0.05],[0.48,0.05],[0.53,0.2],[0.53,1.7],[0.001,1.7]],color:'#ffb52e',opacity:.85,rough:.2},
  cy([0,1.0,0],0.575,0.9,'#f4f4f4',{rough:.7}),cy([0,3.62,0],0.25,0.25,'#d11f2a',{metal:.5,rough:.35})]}},
 lamp(){return{title:'Lamp',parts:[cy([0,0.05,0],0.6,0.1,'#2b2f38',{metal:.6,rough:.35}),
  tb([[0,0.1,0],[0,1.5,0],[0.1,2.4,0]],0.05,0.04,'#b8bec9',{metal:.9,rough:.25}),
  cy([0.1,3.0,0],0.8,0.9,'#ffd98a',{radiusTop:0.45,opacity:.85,emissive:'#ffb347',glow:.9,rough:.8}),
  sp([0.1,2.9,0],[0.22,0.22,0.22],'#fff7d6',{emissive:'#fff0b0',glow:3})]}},
 laptop(){return{title:'Laptop',parts:[bx([0,0.05,0],[2.4,0.1,1.6],'#aab2bd',{metal:.8,rough:.3}),
  bx([0,0.11,-0.1],[2.1,0.02,0.8],'#1a1d24',{}),bx([0,0.11,0.55],[0.8,0.02,0.35],'#888f9a',{metal:.6}),
  bx([0,0.82,-0.99],[2.4,1.5,0.08],'#aab2bd',{rot:[-15,0,0],metal:.8,rough:.3}),
  bx([0,0.83,-0.94],[2.2,1.3,0.02],'#2a6df4',{rot:[-15,0,0],emissive:'#2a6df4',glow:.8})]}},
 mug(){return{title:'Mug',parts:[cy([0,0.7,0],0.6,1.4,'#f4f4f4',{metal:.1,rough:.25}),cy([0,1.38,0],0.52,0.04,'#4a2c17',{rough:.4}),
  to([0.62,0.7,0],0.36,0.08,'#f4f4f4',{metal:.1,rough:.25})]}}
});
const ALIAS={
 car:/^(sports? car|race car|racing car|supercar|car)$/,dragon:/^(dragon)$/,house:/^(house|home|hut)$/,tree:/^(tree)$/,rocket:/^(rocket|spaceship|space ship)$/,castle:/^(castle|fort)$/,robot:/^(robot|android)$/,
 motorcycle:/^(bike|motor ?bike|motor ?cycle|scooter|superbike|sports bike|royal enfield)$/,bicycle:/^(bicycle|cycle|pedal bike)$/,chair:/^(chair)$/,table:/^(table|desk)$/,airplane:/^(airplane|aeroplane|plane|jet|aircraft)$/,boat:/^(boat|ship|sailboat|yacht)$/,
 bottle:/^(bottle)$/,lamp:/^(lamp|table lamp)$/,laptop:/^(laptop|computer)$/,mug:/^(mug|cup|coffee cup)$/,
 cube:/^(cube|cuboid)$/,sphere:/^(sphere)$/,cone:/^(cone)$/,cylinder:/^(cylinder)$/,pyramid:/^(pyramid)$/,torus:/^(torus|donut|doughnut)$/,prism:/^(prism|triangular prism)$/,
 tetra:/^(tetrahedron)$/,octa:/^(octahedron)$/,dodeca:/^(dodecahedron)$/,icosa:/^(icosahedron)$/};
// Only an EXACT object name (e.g. "bike", "sports car") opens a built-in model. Anything more specific goes to the AI so it builds what you typed.
window.dragonBuiltin3D=function(desc){
 let t=String(desc||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
 t=t.replace(/^(please |show me |show |make me |make |create |build |draw |give me |i want )+/,'').replace(/^(a |an |the )/,'').replace(/^3 ?d /,'').replace(/^model of (a |an |the )?/,'').replace(/ (3 ?d )?(model|object|shape)$/,'').trim();
 for(const k in ALIAS)if(ALIAS[k].test(t))return B[k]();
 return null};
})();

// ===== Dragon AI tools =====
// Dragon AI tools: PowerPoint / Word create + edit, rotatable 3D viewer, open websites / apps.
(function(){
const $$=id=>document.getElementById(id);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const X=s=>String(s??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const fname=t=>String(t||'Dragon').replace(/[^\w\- ]+/g,'').trim().slice(0,40).replace(/\s+/g,'_')||'Dragon';
const accent=()=>(localStorage.getItem('dragon_accent')||'#2F7DF6').replace('#','').toUpperCase();
const HAS_BALL=/[?&]ball=1/.test(location.search);

// ---------- load helper libraries on demand (with fallbacks) ----------
const loaded={};
function loadScript(urls,test){
 const key=urls[0];if(loaded[key])return loaded[key];
 loaded[key]=new Promise((res,rej)=>{let i=0;const next=()=>{if(test()){res();return}if(i>=urls.length){rej(new Error('Could not load a helper library. Check your internet connection.'));return}
  const sc=document.createElement('script');sc.src=urls[i++];sc.onload=()=>test()?res():next();sc.onerror=next;document.head.appendChild(sc)};next()});
 loaded[key].catch(()=>{delete loaded[key]});return loaded[key]}
const libJSZip=()=>loadScript(['https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js','https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'],()=>window.JSZip);
const libPptx=()=>loadScript(['https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js','https://cdnjs.cloudflare.com/ajax/libs/pptxgenjs/3.12.0/pptxgen.bundle.js'],()=>window.PptxGenJS);
const lib3d=()=>loadScript(['https://3Dmol.org/build/3Dmol-min.js','https://cdn.jsdelivr.net/npm/3dmol@2.4.2/build/3Dmol-min.js','https://cdnjs.cloudflare.com/ajax/libs/3Dmol/2.4.2/3Dmol-min.js'],()=>window.$3Dmol);

// ---------- ask the AI for structured JSON ----------
async function askJSON(prompt){
 const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:prompt}],noTools:true,bare:true,extraSystem:'Reply with ONLY valid JSON. No markdown fences, no commentary.'})});
 const d=await r.json();if(!d.content)throw new Error(d.error||'No answer from the AI');
 const t=d.content.replace(/```json|```/gi,'').trim();const a=t.search(/[\[{]/),b=Math.max(t.lastIndexOf('}'),t.lastIndexOf(']'));
 if(a<0||b<a)throw new Error('The AI did not return usable data. Please try again.');const raw=t.slice(a,b+1);try{return JSON.parse(raw)}catch(e){return JSON.parse(raw.replace(/,\s*([}\]])/g,'$1'))}}
async function askText(prompt){const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:prompt}],noTools:true,bare:true})});const d=await r.json();if(!d.content)throw new Error(d.error||'No answer');return d.content}
const save=(name,mime,blob)=>window.dragonDownload(name,mime,blob);

// ---------- PowerPoint ----------
async function buildPptx(spec){
 await libPptx();const p=new PptxGenJS();p.layout='LAYOUT_WIDE';p.title=spec.title||'Presentation';p.author='Dragon AI';
 const dark=(spec.theme||'dark')!=='light',acc=accent();
 const bg=dark?'0B1B33':'FFFFFF',fg=dark?'FFFFFF':'12263A',sub=dark?'9FB6D3':'566B82',body=dark?'E6F1FF':'1B2B3C';
 const s0=p.addSlide();s0.background={color:bg};
 s0.addShape(p.ShapeType.rect,{x:0,y:0,w:13.33,h:0.35,fill:{color:acc}});
 s0.addText(String(spec.title||'Presentation'),{x:0.8,y:2.2,w:11.7,h:1.7,fontSize:44,bold:true,color:fg,fontFace:'Calibri',fit:'shrink'});
 if(spec.subtitle)s0.addText(String(spec.subtitle),{x:0.8,y:4.0,w:11.7,h:0.9,fontSize:22,color:sub,fontFace:'Calibri',fit:'shrink'});
 s0.addText('Made with Dragon AI',{x:0.8,y:6.8,w:6,h:0.4,fontSize:12,color:sub});
 const slides=Array.isArray(spec.slides)?spec.slides:[];
 slides.forEach((sl,i)=>{const s=p.addSlide();s.background={color:bg};
  s.addShape(p.ShapeType.rect,{x:0,y:0,w:0.25,h:7.5,fill:{color:acc}});
  s.addText(String(sl.title||''),{x:0.7,y:0.4,w:12,h:1,fontSize:32,bold:true,color:fg,fontFace:'Calibri',fit:'shrink'});
  const bl=(Array.isArray(sl.bullets)?sl.bullets:[]).map(String).filter(Boolean);
  if(bl.length)s.addText(bl.map(b=>({text:b,options:{bullet:true,breakLine:true}})),{x:0.9,y:1.6,w:11.6,h:5.2,fontSize:bl.length>6?18:22,color:body,fontFace:'Calibri',valign:'top',paraSpaceAfter:10,fit:'shrink'});
  if(sl.notes)s.addNotes(String(sl.notes));
  s.addText(String(i+2),{x:12.2,y:6.9,w:0.8,h:0.4,fontSize:12,color:sub,align:'right'})});
 const name=fname(spec.title)+'.pptx';await p.writeFile({fileName:name});return{name,slides:slides.length+1}}

// ---------- Word (.docx written directly) ----------
const run=(t,o)=>{o=o||{};const rPr=`<w:rPr>${o.b?'<w:b/>':''}${o.color?`<w:color w:val="${o.color}"/>`:''}${o.sz?`<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>`:''}</w:rPr>`;
 // a line break inside one string becomes a real line break in Word, not a literal newline sitting in the text
 const lines=String(t??'').split(/\r?\n/);
 return lines.map((ln,i)=>`<w:r>${rPr}${i?'<w:br/>':''}<w:t xml:space="preserve">${X(ln)}</w:t></w:r>`).join('')};
const para=(inner,o)=>{o=o||{};return `<w:p><w:pPr>${o.keep?'<w:keepNext/>':''}<w:spacing w:before="${o.before||0}" w:after="${o.after==null?120:o.after}"/>${o.ind?`<w:ind w:left="${o.ind}" w:hanging="${o.hang||0}"/>`:''}${o.jc?`<w:jc w:val="${o.jc}"/>`:''}</w:pPr>${inner}</w:p>`};
function tbl(rows){const n=Math.max.apply(null,rows.map(r=>r.length));const w=Math.floor(9000/n);
 const bd=['top','left','bottom','right','insideH','insideV'].map(k=>`<w:${k} w:val="single" w:sz="4" w:space="0" w:color="9AA7B8"/>`).join('');
 return `<w:tbl><w:tblPr><w:tblW w:w="${w*n}" w:type="dxa"/><w:tblBorders>${bd}</w:tblBorders></w:tblPr><w:tblGrid>${('<w:gridCol w:w="'+w+'"/>').repeat(n)}</w:tblGrid>`
 +rows.map((r,ri)=>`<w:tr>${Array.from({length:n},(_,ci)=>`<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${ri===0?'<w:shd w:val="clear" w:color="auto" w:fill="D9E8F7"/>':''}</w:tcPr>${para(run(r[ci]==null?'':r[ci],{b:ri===0,sz:20}),{after:40})}</w:tc>`).join('')}</w:tr>`).join('')+'</w:tbl>'+para('',{after:120})}
async function buildDocx(spec){
 await libJSZip();let body=para(run(spec.title||'Document',{b:1,sz:44,color:'1F3A5F'}),{jc:'center',after:240});
 for(const sec of (Array.isArray(spec.sections)?spec.sections:[])){
  if(sec.heading)body+=para(run(sec.heading,{b:1,sz:30,color:'1F3A5F'}),{before:200,after:100,keep:1});
  for(const t of (sec.paragraphs||[]))body+=para(run(t,{sz:22}),{after:120});
  for(const t of (sec.bullets||[]))body+=para(run('•',{sz:22})+'<w:r><w:tab/></w:r>'+run(t,{sz:22}),{ind:720,hang:360,after:60});
  if(Array.isArray(sec.table)&&sec.table.length)body+=tbl(sec.table.map(r=>(Array.isArray(r)?r:[r]).map(String)))}
 const head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const doc=head+`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
 const z=new JSZip();
 z.file('[Content_Types].xml',head+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
 z.file('_rels/.rels',head+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
 z.file('word/document.xml',doc);
 const blob=await z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
 const name=fname(spec.title)+'.docx';save(name,'application/vnd.openxmlformats-officedocument.wordprocessingml.document',blob);return{name,sections:(spec.sections||[]).length}}

// ---------- edit an existing .docx / .pptx with AI ----------
async function editOffice(file,instruction,say){
 await libJSZip();const zip=await JSZip.loadAsync(file);const isP=/\.pptx$/i.test(file.name);
 const NS=isP?'http://schemas.openxmlformats.org/drawingml/2006/main':'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 const parts=isP?Object.keys(zip.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a,b)=>(+a.match(/\d+/)[0])-(+b.match(/\d+/)[0])):['word/document.xml'];
 if(!parts.length||!zip.file(parts[0]))throw new Error('This file does not look like a valid '+(isP?'.pptx':'.docx'));
 const docs=[],items=[];
 for(const part of parts){const dom=new DOMParser().parseFromString(await zip.file(part).async('string'),'application/xml');docs.push({part,dom});
  for(const p of Array.from(dom.getElementsByTagNameNS(NS,'p'))){const ts=Array.from(p.getElementsByTagNameNS(NS,'t'));const text=ts.map(t=>t.textContent).join('');if(text.trim())items.push({ts,text})}}
 if(!items.length)throw new Error('No text found in this file.');
 const chunks=[];let cur=[],len=0;items.forEach((it,i)=>{const e={i,t:it.text.slice(0,700)};const l=e.t.length+20;if(len+l>6500&&cur.length){chunks.push(cur);cur=[];len=0}cur.push(e);len+=l});if(cur.length)chunks.push(cur);
 let changed=0,appendList=[];
 for(let c=0;c<chunks.length;c++){say&&say(`⏳ Editing part ${c+1} of ${chunks.length}…`);
  const res=await askJSON(`The user wants this change made to their ${isP?'PowerPoint':'Word'} file: "${instruction}".\nBelow are the text paragraphs as a JSON array of {"i":index,"t":text}. Rewrite ONLY the paragraphs that must change to follow the instruction (keep the original language unless told to translate). Return ONLY JSON like {"changes":[{"i":0,"t":"new text"}],"append":[]}. Use "append" (extra paragraphs added at the end) only if the user asked to add new content${isP?' — but leave it empty for PowerPoint':''}.\n${JSON.stringify(chunks[c])}`);
  for(const ch of (res.changes||[])){const it=items[ch.i];if(!it||typeof ch.t!=='string')continue;it.ts[0].textContent=ch.t;it.ts[0].setAttribute('xml:space','preserve');for(let k=1;k<it.ts.length;k++)it.ts[k].textContent='';changed++}
  if(!isP&&Array.isArray(res.append))appendList=appendList.concat(res.append.map(String))}
 if(appendList.length){const dom=docs[0].dom,body=dom.getElementsByTagNameNS(NS,'body')[0];const sect=Array.from(body.children).find(n=>n.localName==='sectPr');
  for(const t of appendList){const p=dom.createElementNS(NS,'w:p'),r=dom.createElementNS(NS,'w:r'),tt=dom.createElementNS(NS,'w:t');tt.setAttribute('xml:space','preserve');tt.textContent=t;r.appendChild(tt);p.appendChild(r);sect?body.insertBefore(p,sect):body.appendChild(p)}changed+=appendList.length}
 for(const d of docs)zip.file(d.part,'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+new XMLSerializer().serializeToString(d.dom));
 const blob=await zip.generateAsync({type:'blob',mimeType:file.type||'application/octet-stream'});
 const out=file.name.replace(/\.(docx|pptx)$/i,'')+'-edited.'+(isP?'pptx':'docx');save(out,blob.type,blob);return{name:out,changed}}

// ---------- page handlers ----------
const say=(id,t)=>{const e=$$(id);if(e)e.textContent=t;try{if(id==='v3dMsg'&&window.__v3dSink)window.__v3dSink(String(t).replace(/^[⏳✅⚠️❌\s]+/,'').slice(0,160))}catch(_){}};
window.docCreatePpt=async function(){const topic=$$('dcPptTopic').value.trim();if(!topic)return say('dcPptMsg','Type a topic first.');
 say('dcPptMsg','⏳ Dragon is writing your slides…');try{const n=$$('dcPptN').value;
  const spec=await askJSON(`Create a presentation about: "${topic}". Make exactly ${n} content slides. Return JSON: {"title":"","subtitle":"","slides":[{"title":"","bullets":["",""],"notes":""}]}. Each slide has 3 to 5 short bullets (max 14 words each) with accurate, useful content for a student. Write in the same language as the topic.`);
  spec.theme=$$('dcPptStyle').value;const r=await buildPptx(spec);say('dcPptMsg',`✅ ${r.name} (${r.slides} slides) was saved to your Downloads folder.`)}catch(e){say('dcPptMsg','❌ '+e.message)}};
window.docCreateWord=async function(){const topic=$$('dcDocTopic').value.trim();if(!topic)return say('dcDocMsg','Type a topic first.');
 say('dcDocMsg','⏳ Dragon is writing your document…');try{const type=$$('dcDocType').value;
  const spec=await askJSON(`Write a ${type} about: "${topic}". Return JSON: {"title":"","sections":[{"heading":"","paragraphs":["..."],"bullets":["..."],"table":[["Header1","Header2"],["a","b"]]}]}. Use 4 to 7 sections, real accurate content, "bullets" and "table" only where useful. Same language as the topic.`);
  const r=await buildDocx(spec);say('dcDocMsg',`✅ ${r.name} was saved to your Downloads folder.`)}catch(e){say('dcDocMsg','❌ '+e.message)}};
window.docEdit=async function(){const f=$$('dcFile').files[0],ins=$$('dcInstr').value.trim();if(!f)return say('dcEditMsg','Choose a .docx or .pptx file first.');if(!ins)return say('dcEditMsg','Tell Dragon what to change.');
 if(!/\.(docx|pptx)$/i.test(f.name))return say('dcEditMsg','Only .docx and .pptx files are supported.');
 try{const r=await editOffice(f,ins,t=>say('dcEditMsg',t));say('dcEditMsg',`✅ Done. ${r.changed} paragraph(s) changed. Saved as ${r.name} in your Downloads folder.`)}catch(e){say('dcEditMsg','❌ '+e.message)}};

// ---------- rotatable 3D viewer ----------
let lastSpec=null,viewer=null,molViewer=null,sceneViewer=null,spin=true,labels=false,curStyle='ballstick',hasMol=false,hasScene=false,lastModel=null;
const STY={ballstick:{stick:{radius:.14,colorscheme:'Jmol'},sphere:{scale:.28,colorscheme:'Jmol'}},spacefill:{sphere:{colorscheme:'Jmol'}},stick:{stick:{radius:.18,colorscheme:'Jmol'}},line:{line:{colorscheme:'Jmol'}}};
async function ensureViewer(){await lib3d();const box=$$('v3dBox');if(!box)throw new Error('Open the 3D Viewer page first.');
 const sc=$$('v3dScene');if(sc)sc.style.display='none';box.style.display='';
 if(!molViewer)molViewer=$3Dmol.createViewer(box,{backgroundColor:'#050b18'});else molViewer.resize();
 viewer=molViewer;applyBg();return viewer}
async function ensureScene(){const sc=$$('v3dScene');if(!sc)throw new Error('Open the 3D Viewer page first.');
 if(!window.dragonScene3D)throw new Error('scene3d.js is missing. Keep all Dragon files in one folder.');
 if(!sceneViewer)sceneViewer=await window.dragonScene3D(sc);
 const mb=$$('v3dBox');if(mb)mb.style.display='none';sc.style.display='block';sceneViewer.resize();viewer=sceneViewer;applyBg();return sceneViewer}
// the AI designs ANY object (car, house, dragon, tree ...) as a list of parts
const EXAMPLE=()=>{try{const c=window.dragonBuiltin3D('chair');return JSON.stringify({title:c.title,parts:c.parts})}catch(e){return ''}};
const SCENE_PROMPT=d=>`You are a 3D modeller. Build EXACTLY what the user asked for: "${d}". Respect every detail they wrote (type, colour, extra parts, number of wheels/legs, style). Do not substitute a different object.
Build it from primitive parts and return ONLY JSON: {"title":"","background":"#0a1426","ground":true,"parts":[...]}
Units are metres-like. The object is about 4 units long, stands on y=0 (y is UP), is centred on x=0,z=0 and faces +z.
Each part: {"shape":"box|sphere|cylinder|cone|torus|lathe|tube|plane","pos":[x,y,z],"size":[...],"rot":[degX,degY,degZ],"color":"#hex","metal":0-1,"rough":0-1,"opacity":0-1,"mirror":"x"}
- box: size [width,height,depth]. sphere: size [rx,ry,rz] RADII (stretch it into an ellipsoid).
- cylinder: radius, height, optional radiusTop, segments (axis is Y; use rot [90,0,0] to lay it along z, rot [0,0,90] along x). cone: radius, height, segments (4 + rot [0,45,0] = pyramid).
- torus: radius, tube (ring in the XY plane; rot [0,90,0] makes a wheel that rolls along z). lathe: profile [[radius,y],...] bottom to top (vases, bottles, towers).
- tube: points [[x,y,z],...] (2 to 8 points) + radius + radiusEnd = smooth curved tapering tube (frames, necks, tails, legs, handlebars, cables).
- plane: size [w,h] thin sheet (wings, sails, glass). mirror:"x" also creates the opposite side (use for wheels, legs, wings, eyes). "xz" mirrors both.
Quality rules: 35 to 90 parts. Real proportions. Parts must touch or overlap (nothing floating). Add the small details that make it recognisable (lights, handles, windows, eyes, buttons, spokes). 3 to 6 harmonious colours (use the colour the user asked for). Metal parts: metal 0.7-0.9, rough 0.2-0.4. Glass: opacity 0.4. Glowing parts: "emissive":"#hex". If it flies or floats set ground false. Compact JSON, numbers to 2 decimals, no comments.
Example of the exact format (a chair):
${EXAMPLE()}`;
const EDIT_PROMPT=(sp,req)=>`Here is a 3D model as JSON (y up, faces +z):
${JSON.stringify({title:sp.title,ground:sp.ground,parts:sp.parts})}
Change it exactly as the user asks: "${req}". Keep everything else the same. Return ONLY the complete updated JSON object {"title":"","ground":true,"parts":[...]} in the same part format (shapes box, sphere, cylinder, cone, torus, lathe, tube, plane; keys pos,size,rot,color,metal,rough,opacity,emissive,mirror,radius,height,segments,points,profile). Compact numbers, no comments.`;
// reads every COMPLETE part even when the AI's JSON is cut off or has a typo
function parseParts(t){
 const k=t.indexOf('"parts"');if(k<0)return[];let i=t.indexOf('[',k);if(i<0)return[];i++;
 const out=[];let depth=0,start=-1,str=false,esc=false;
 for(;i<t.length;i++){const c=t[i];
  if(str){if(esc)esc=false;else if(c==='\\')esc=true;else if(c==='"')str=false;continue}
  if(c==='"'){str=true;continue}
  if(c==='{'){if(depth===0)start=i;depth++}
  else if(c==='}'){depth--;if(depth===0&&start>=0){try{out.push(JSON.parse(t.slice(start,i+1).replace(/,\s*([}\]])/g,'$1')))}catch(e){}start=-1}}
  else if(c===']'&&depth===0)break}
 return out}
async function sceneFromDescription(d){
 const bi=window.dragonBuiltin3D&&window.dragonBuiltin3D(d);if(bi)return bi;
 let last;
 for(let i=0;i<3;i++){
  try{const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:SCENE_PROMPT(d)+(i?'\nIMPORTANT: keep it under 45 parts, reply with the JSON object only.':'')}],noTools:true,bare:true,extraSystem:'Reply with ONLY valid JSON. No markdown fences, no commentary.'})});
   const j=await r.json();if(!j.content)throw new Error(j.error||'No answer');
   const parts=parseParts(j.content);
   if(parts.length>=4){const tt=j.content.match(/"title"\s*:\s*"([^"]*)"/);return{title:(tt&&tt[1])||d,parts,ground:!/"ground"\s*:\s*false/.test(j.content)}}
   last=new Error('the AI gave too few parts')}catch(e){last=e}
  if(i<2)say('v3dMsg','⏳ Trying again… ('+(i+2)+' of 3)')}
 throw new Error('The AI could not draw that this time ('+niceErr(last)+'). Try again, use a stronger AI (Settings > Provider: DeepSeek or Gemini), or pick a built-in model.')}

// ---------- realistic text-to-3D with Meshy (optional key) ----------
const S3=()=>window.dragonSlots,cfg3d=()=>S3().threeD(),api3dOn=()=>S3().eng3d()==='api'&&!!cfg3d().key;
const meshyKey=()=>cfg3d().preset==='meshy'?cfg3d().key:'';
async function meshy(path,method,body){
 let r;try{r=await fetch('https://api.meshy.ai/openapi/v2/text-to-3d'+path,{method,headers:{'Authorization':'Bearer '+meshyKey(),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})}
 catch(e){throw new Error('Could not reach Meshy. Check your internet (or the browser blocked the request).')}
 let j={};try{j=await r.json()}catch(e){}
 if(r.status===401)throw new Error('The Meshy key is not correct. Paste it again.');
 if(r.status===402)throw new Error('Your free Meshy credits are finished for now.');
 if(r.status===429)throw new Error('Meshy is busy. Try again in a minute.');
 if(!r.ok)throw new Error(j.message||('Meshy error '+r.status));
 return j}
async function meshyWait(id,label){
 for(let i=0;i<160;i++){const j=await meshy('/'+id,'GET');
  if(j.status==='SUCCEEDED')return j;
  if(j.status==='FAILED'||j.status==='CANCELED')throw new Error('Meshy could not make that'+(j.task_error&&j.task_error.message?': '+j.task_error.message:'.'));
  say('v3dMsg','⏳ '+label+' '+(j.progress||0)+'%  (usually 1 to 3 minutes)');await new Promise(r=>setTimeout(r,4000))}
 throw new Error('Meshy took too long. Try again.')}
async function meshyGenerate(desc){
 const p=await meshy('','POST',{mode:'preview',prompt:String(desc).slice(0,600)});
 const pv=await meshyWait(p.result,'Step 1 of 2: building the shape');
 const prev=pv.model_urls&&pv.model_urls.glb;
 try{const t=await meshy('','POST',{mode:'refine',preview_task_id:p.result});const done=await meshyWait(t.result,'Step 2 of 2: adding colours');return (done.model_urls&&done.model_urls.glb)||prev}
 catch(e){if(prev)return prev;throw e}}
async function api3dGenerate(desc){const c=cfg3d();
 if(c.preset==='meshy')return meshyGenerate(desc);
 if(c.preset==='tripo'){const T=window.dragonTripo;say('v3dMsg','⏳ Sending to Tripo…');
  const id=(await T.call(c.key,'POST','/generation/text-to-model',{prompt:String(desc).slice(0,600),model:c.model||S3().D3_PRESETS.tripo.model})).task_id;
  if(!id)throw new Error('Tripo did not return a task id.');
  const d=await T.wait(c.key,id,p=>say('v3dMsg','⏳ Tripo is building it… '+p+'%  (about 1 to 3 minutes)'),420000);
  const u=T.pick(d.output,['model_url','pbr_model','model']);if(!u)throw new Error('Tripo finished but returned no model file.');
  say('v3dMsg','⏳ Downloading the model…');
  let fr;try{fr=await T.fetchFile(u)}catch(e){throw new Error('The model was made, but it could not be downloaded (blocked). Make sure Dragon was started from the ball with the new ball.ps1.')}
  if(!fr.ok)throw new Error('The model was made, but the download failed ('+fr.status+').');
  return await fr.arrayBuffer()}
 const model=String(c.model||S3().D3_PRESETS.pollinations.model).replace(/^microsoft\//i,'');
 const fast=(localStorage.getItem('dragon_3d_quality')||'fast')==='fast',prompt=optPrompt(desc);let withRes=fast,attempt=0,r;
 for(;;){
  say('v3dMsg','⏳ Pollinations is building the 3D model…'+(attempt?' (retry)':'')+' (about '+(withRes?'30 to 90 seconds':'1 to 3 minutes')+')');
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),300000);
  try{r=await fetch('https://gen.pollinations.ai/3d/'+encodeURIComponent(prompt)+'?model='+encodeURIComponent(model)+(withRes?'&resolution=low':''),{headers:{Authorization:'Bearer '+c.key},signal:ctl.signal})}
  catch(e){clearTimeout(tm);throw new Error(e&&e.name==='AbortError'?'Pollinations took too long. Try again.':'Could not reach Pollinations (offline, or the browser blocked it).')}
  clearTimeout(tm);if(r.ok)break;
  let m='';try{m=((await r.json()).error||{}).message||''}catch(e){}
  if(r.status===400&&withRes&&/resolution/i.test(m)){withRes=false;continue}
  if([429,502,503,504].includes(r.status)&&attempt<1){attempt++;await new Promise(x=>setTimeout(x,3000));continue}
  throw new Error(r.status===401||r.status===403?(/^pk_/.test(c.key)?S3().PKMSG:'The Pollinations key was not accepted. Use the SECRET key (sk_...).'):r.status===402?'No Pollen credits left. Check enter.pollinations.ai.':r.status===429?'Pollinations is busy. Try again soon.':'Pollinations error '+r.status+(m?': '+String(m).slice(0,120):''))}
 return await r.arrayBuffer()}
// tidy a request into a short, clean prompt that text-to-3D services build faster and better
function optPrompt(d){let s=String(d||'').replace(/\b(please|can you|could you|i want|i need|show me|make me|make|create|build|generate|draw|design)\b/gi,' ').replace(/\b(a|an|the)?\s*3d\s*(model|object|asset)?\s*(of|for)?\b/gi,' ').replace(/\s+/g,' ').trim();
 if(!s)s=String(d||'object');s=s.slice(0,200);if(!/single|isolated|plain|white background/i.test(s))s+=', single object, centered, plain background';return s}
function render3dEngine(){const b=$$('v3dEngine');if(!b)return;const e=S3().eng3d(),c=cfg3d(),nm=({tripo:'Tripo',meshy:'Meshy'})[c.preset]||'Pollinations 3D';
 b.innerHTML=`<button class="${e!=='api'?'on':''}" onclick="v3dEngine('builtin')">🧩 Built-in (now)</button><button class="${e==='api'?'on':''}" onclick="v3dEngine('api')">☁ My 3D API${c.key?' — '+nm:' (not set)'}</button>`}
window.render3dEngine=render3dEngine;
window.v3dEngine=function(e){if(e==='api'&&!cfg3d().key){say('v3dMsg','Add your 3D API key in Settings > 3D API first.');if(window.go)go('settings');return}
 S3().setEng3d(e);render3dEngine();say('v3dMsg',e==='api'?'☁ Using your 3D API for Build with AI and the object buttons. Molecules still use PubChem.':'🧩 Using the built-in models and Dragon’s AI designer.')};
function paint(){if(!viewer||!hasMol)return;viewer.setStyle({},STY[curStyle]||STY.ballstick);viewer.removeAllLabels();
 if(labels)viewer.addPropertyLabels('elem',{},{fontColor:(curBg().light?'#111111':'white'),fontSize:14,showBackground:false,alignment:'center'});viewer.render()}

// ---------- friendlier errors + a few molecules that work with NO internet ----------
function niceErr(e){const m=String((e&&e.message)||e||'');
 return /failed to fetch|networkerror|load failed|network request/i.test(m)?'Network problem: a website this needs could not be reached (no internet, or your browser / firewall / Brave Shields blocked it). Try again, or use another browser from the ball menu.':m}
const OFFMOL=(()=>{const f=n=>Number(n).toFixed(4),X=rows=>rows.length+'\nDragon offline model\n'+rows.map(r=>r[0]+' '+f(r[1])+' '+f(r[2])+' '+f(r[3])).join('\n');
 const ring=(el,r,z)=>[0,1,2,3,4,5].map(i=>[el,r*Math.cos(i*Math.PI/3),r*Math.sin(i*Math.PI/3),z]);
 const eth=[['C',0,0,0.7655],['C',0,0,-0.7655]];for(let i=0;i<3;i++){const a=i*2*Math.PI/3,b=a+Math.PI/3;eth.push(['H',1.021*Math.cos(a),1.021*Math.sin(a),1.1575],['H',1.021*Math.cos(b),1.021*Math.sin(b),-1.1575])}
 return{water:X([['O',0,0,0.117],['H',0,0.757,-0.469],['H',0,-0.757,-0.469]]),
  methane:X([['C',0,0,0],['H',0.629,0.629,0.629],['H',-0.629,-0.629,0.629],['H',-0.629,0.629,-0.629],['H',0.629,-0.629,-0.629]]),
  'carbon dioxide':X([['C',0,0,0],['O',0,0,1.16],['O',0,0,-1.16]]),
  ammonia:X([['N',0,0,0.116],['H',0.939,0,-0.271],['H',-0.4695,0.8132,-0.271],['H',-0.4695,-0.8132,-0.271]]),
  ethene:X([['C',0.667,0,0],['C',-0.667,0,0],['H',1.232,0.925,0],['H',1.232,-0.925,0],['H',-1.232,0.925,0],['H',-1.232,-0.925,0]]),
  ethyne:X([['C',0.6,0,0],['C',-0.6,0,0],['H',1.66,0,0],['H',-1.66,0,0]]),
  ethane:X(eth),benzene:X(ring('C',1.397,0).concat(ring('H',2.481,0))),
  hydrogen:X([['H',0,0,0.37],['H',0,0,-0.37]]),oxygen:X([['O',0,0,0.6],['O',0,0,-0.6]]),nitrogen:X([['N',0,0,0.55],['N',0,0,-0.55]]),
  'hydrogen chloride':X([['H',0,0,-0.64],['Cl',0,0,0.64]])}})();
const OFFALIAS={h2o:'water',ch4:'methane',co2:'carbon dioxide',nh3:'ammonia',ethylene:'ethene',acetylene:'ethyne',c6h6:'benzene',c2h6:'ethane',h2:'hydrogen',o2:'oxygen',n2:'nitrogen',hcl:'hydrogen chloride'};
function offlineMol(name){const k=String(name).toLowerCase().replace(/[^a-z0-9 ]/g,'').trim();const key=OFFMOL[k]?k:OFFALIAS[k];return key?OFFMOL[key]:null}
const looksChemical=n=>/acid|oxide|crystal|lattice|unit cell|orbital|hybrid|molecul|compound|isomer|polymer|protein|\bions?\b|salt|cyclo|benz|sulf|nitr|chlor|fluor|brom|ethyl|methyl|propyl|butyl|amine|ester|glycol|\bdna\b/i.test(n)||/^([A-Z][a-z]?\d*){2,}$/.test(String(n).trim());
async function pubchem(name){const base='https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/'+encodeURIComponent(name)+'/SDF';
 let r=await fetch(base+'?record_type=3d');if(r.ok){const t=await r.text();if(t&&t.trim())return{data:t,fmt:'sdf'}}return null}
async function pubchemBySmiles(smiles){const base='https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/smiles/'+encodeURIComponent(smiles)+'/SDF';
 const r=await fetch(base+'?record_type=3d');if(r.ok){const t=await r.text();if(t&&t.trim())return{data:t,fmt:'sdf'}}return null}
async function cirLookup(id){ // NCI/CADD Chemical Identifier Resolver: also resolves CAS numbers, trade names, SMILES, InChI...
 try{const r=await fetch('https://cactus.nci.nih.gov/chemical/structure/'+encodeURIComponent(id)+'/sdf?get3d=true');
  if(r.ok){const t=await r.text();if(t&&t.trim()&&!/^\s*<(!DOCTYPE|html)/i.test(t))return{data:t,fmt:'sdf'}}}catch(e){}
 return null}
async function pubchem2D(name){ // last resort before guessing: 2D structure is available for almost every named compound
 try{const r=await fetch('https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/'+encodeURIComponent(name)+'/SDF');
  if(r.ok){const t=await r.text();if(t&&t.trim())return{data:t,fmt:'sdf'}}}catch(e){}
 return null}
async function cir2D(id){
 try{const r=await fetch('https://cactus.nci.nih.gov/chemical/structure/'+encodeURIComponent(id)+'/sdf');
  if(r.ok){const t=await r.text();if(t&&t.trim()&&!/^\s*<(!DOCTYPE|html)/i.test(t))return{data:t,fmt:'sdf'}}}catch(e){}
 return null}
async function opsinSmiles(name){ // OPSIN: parses systematic/IUPAC names into a structure, even ones no database has catalogued
 for(const base of ['https://opsin.ch.cam.ac.uk/opsin/','https://www.ebi.ac.uk/opsin/ws/']){
  try{const r=await fetch(base+encodeURIComponent(name)+'.json');if(r.ok){const j=await r.json();if(j&&j.status==='SUCCESS'&&j.smiles)return j.smiles}}catch(e){}}
 return null}
function withTimeout(p,ms){return Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),ms))])}
// Tries several free chemistry databases in turn, so uncommon synonyms, trade names, CAS numbers and
// systematic IUPAC names all get a real shot before Dragon has to design or guess the geometry itself.
async function findMolecule3D(name){
 const tries=[
  ['PubChem',()=>pubchem(name)],
  ['NCI (CIR)',()=>cirLookup(name)],
  ['OPSIN + PubChem',async()=>{const s=await opsinSmiles(name);return s?await pubchemBySmiles(s):null}],
  ['OPSIN + NCI',async()=>{const s=await opsinSmiles(name);return s?await cirLookup(s):null}],
  ['PubChem (2D, given real depth)',()=>pubchem2D(name)],
  ['NCI (2D, given real depth)',()=>cir2D(name)]
 ];
 for(const [source,fn] of tries){
  try{const m=await withTimeout(fn(),7000);if(m&&m.data&&m.data.trim())return Object.assign(m,{source})}catch(e){}
 }
 return null}

// If a 3D API is on, anything that is not clearly a molecule goes to the API as a description (so it builds what you typed).
async function norm3d(a){a=a||{};
 if(a.name&&!a.xyz&&!a.parts&&!a.objects&&!a.description&&api3dOn()){
  const k=String(a.name).trim();
  if(!looksChemical(k)&&!offlineMol(k)){let pc=null;try{pc=await Promise.race([pubchem(k).catch(()=>null),cirLookup(k).catch(()=>null),new Promise(r=>setTimeout(()=>r(null),4000))])}catch(e){}
   if(!pc)return {description:(a.title&&a.title!==k?a.title+': ':'')+k,title:a.title}}}
 return a}
window.dragonNorm3D=norm3d;
window.v3dRender=async function(a){a=await norm3d(a);
 if(a.name&&!a.xyz&&!a.parts&&!a.objects&&!/salt|sugar|acid|\bions?\b/i.test(a.name)){const bi0=window.dragonBuiltin3D&&window.dragonBuiltin3D(a.name);if(bi0)a=bi0}   // built-in shapes never wait for the chemistry library
 if(a.description&&!a.name&&!a.xyz&&!a.parts&&!a.objects&&api3dOn()){
  try{say('v3dTitle','— '+a.description);say('v3dMsg','⏳ Sending to your 3D API…');const src=await api3dGenerate(a.description);
   const sv=await ensureScene();say('v3dMsg','⏳ Loading the model…');await window.dragonLoadGLB(sv,src);
   hasMol=false;hasScene=true;lastModel=null;lastSpec=null;curKind='glb';curTitle=a.description;lastGLBBuf=(src instanceof ArrayBuffer)?src:null;lastGLBSrc=(typeof src==='string')?src:'';sv.spin(spin);say('v3dMsg','✅ '+a.description+' — drag to rotate, scroll to zoom.');return true}
  catch(e){say('v3dMsg','⚠️ '+(({tripo:'Tripo',meshy:'Meshy',pollinations:'Pollinations 3D'})[cfg3d().preset]||'Your 3D API')+' failed: '+niceErr(e).slice(0,260)+'  → Using the built-in designer instead. (Settings > 3D API shows which service is saved; press Save after choosing one.)');await new Promise(r=>setTimeout(r,1800))}}
 if(a.description&&!a.name&&!a.xyz&&!a.parts&&!a.objects){say('v3dMsg','⏳ Dragon is designing the 3D model… (about 20 to 40 seconds)');say('v3dTitle','— '+a.description);a=await sceneFromDescription(a.description)}
 if(Array.isArray(a.parts)&&a.parts.length){
  const sv=await ensureScene();const n=sv.build(a);if(!n)throw new Error('The model came out empty. Please try again.');
  hasMol=false;hasScene=true;lastModel=null;lastSpec=a;const ttl=a.title||a.name||'3D model';curKind='scene';curTitle=ttl;lastGLBBuf=null;lastGLBSrc='';say('v3dTitle','— '+ttl);
  sv.spin(spin);say('v3dMsg','✅ '+ttl+' ('+n+' parts) — drag to rotate, scroll to zoom. Use ✨ Build with AI again for a new version.');return true}
 const v=await ensureViewer();v.removeAllModels();v.removeAllShapes();v.removeAllLabels();hasMol=false;hasScene=false;lastModel=null;
 const title=a.title||a.name||'3D model';say('v3dTitle','— '+title);say('v3dMsg','⏳ Building the 3D model…');
 if(a.style&&STY[a.style])curStyle=a.style;
 if(Array.isArray(a.objects)&&a.objects.length){
  for(const o of a.objects){const t=String(o.type||'').toLowerCase(),c=o.color||'white',P=(x,y,z)=>({x:+x||0,y:+y||0,z:+z||0});
   if(t==='sphere'||t==='atom')v.addSphere({center:P(o.x,o.y,o.z),radius:+o.radius||+o.r||0.5,color:c});
   else if(t==='cylinder'||t==='bond')v.addCylinder({start:P(o.x1,o.y1,o.z1),end:P(o.x2,o.y2,o.z2),radius:+o.radius||+o.r||0.1,color:c,fromCap:1,toCap:1});
   else if(t==='arrow')v.addArrow({start:P(o.x1,o.y1,o.z1),end:P(o.x2,o.y2,o.z2),radius:+o.radius||+o.r||0.1,color:c,mid:0.8});
   else if(t==='label')v.addLabel(String(o.text||''),{position:P(o.x,o.y,o.z),fontSize:14,fontColor:'white',backgroundOpacity:0.35})}
  hasScene=true;v.zoomTo();v.render();say('v3dMsg','✅ '+title+' — drag to rotate, scroll to zoom.')}
 else if(a.xyz){v.addModel(String(a.xyz),'xyz');hasMol=true;hasScene=true;lastModel={data:String(a.xyz),fmt:'xyz',name:title};paint();v.zoomTo();v.render();say('v3dMsg','✅ '+title+' — drag to rotate, scroll to zoom.')}
 else if(a.name){
  const key=String(a.name).toLowerCase();
  const bi=!/salt|sugar|acid|\bions?\b/.test(key)&&window.dragonBuiltin3D&&window.dragonBuiltin3D(a.name);
  if(bi)return v3dRender(bi);                                   // cars, chairs, cubes ... instantly
  let m=null,approx=false,offline=false;
  try{m=await findMolecule3D(a.name)}catch(e){offline=true}
  if(!m){const ox=offlineMol(a.name);if(ox){m={data:ox,fmt:'xyz',source:'the built-in list'};say('v3dMsg','Using the built-in molecule (no internet needed)…')}}
  if(!m&&looksChemical(a.name)&&!offline){
   say('v3dMsg','No chemistry database had this one, asking Dragon for approximate coordinates…');
   try{const t=(await askText(`Give a realistic 3D geometry of "${a.name}" in XYZ file format (first line atom count, second line a comment, then "Element x y z" in angstrom). Reply with ONLY the XYZ text.`)).replace(/```\w*/g,'').trim();
    const L=t.split('\n'),n=parseInt(L[0]);if(n>=2&&L.length>=n+2){m={data:t,fmt:'xyz'};approx=true}}catch(e){}}
  if(!m){
   if(offline)throw new Error(niceErr({message:'failed to fetch'}));
   say('v3dMsg','No chemical record found, so Dragon is designing a 3D model of it…');return v3dRender(await sceneFromDescription(a.name))}
  v.addModel(m.data,m.fmt);hasMol=true;hasScene=true;lastModel={data:m.data,fmt:m.fmt,name:a.name};curKind='mol';curTitle=a.name;lastGLBBuf=null;lastGLBSrc='';paint();v.zoomTo();v.render();say('v3dMsg','✅ '+a.name+(approx?' (approximate model made by the AI)':(' ('+(m.source||'a chemistry database')+')'))+' — drag to rotate, scroll to zoom.')}
 else throw new Error('Tell me which molecule or model to show.');
 v.spin(spin);return true};
window.v3dOnShow=function(){setTimeout(async()=>{try{studioInit();if(viewer)viewer.resize();const p=localStorage.getItem('dragon_pending3d');if(p){localStorage.removeItem('dragon_pending3d');await v3dRender(JSON.parse(p))}}catch(e){say('v3dMsg','❌ '+niceErr(e))}},60)};
window.v3dGo=async function(){const n=$$('v3dName').value.trim();if(!n)return;try{await v3dRender({name:n})}catch(e){say('v3dMsg','❌ '+niceErr(e))}};
window.v3dAI=async function(){const d=$$('v3dDesc').value.trim();if(!d)return;
 try{await v3dRender({description:d})}catch(e){say('v3dMsg','❌ '+niceErr(e))}};
window.v3dEdit=async function(){const req=($$('v3dDesc').value||'').trim();
 if(!lastSpec||!lastSpec.parts||curKind!=='scene'){return say('v3dMsg','Build a model first, then type a change here (for example: make the wheels bigger, paint it blue, add a roof rack) and press ✏️ Change it.')}
 if(!req)return say('v3dMsg','Type what to change in the box first.');
 try{say('v3dMsg','⏳ Changing the model…');let last;
  for(let i=0;i<2;i++){try{
   const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:EDIT_PROMPT(lastSpec,req)}],noTools:true,bare:true,extraSystem:'Reply with ONLY valid JSON. No markdown fences, no commentary.'})});
   const j=await r.json();if(!j.content)throw new Error(j.error||'No answer');
   const parts=parseParts(j.content);if(parts.length<3)throw new Error('the AI did not return a model');
   const tt=j.content.match(/"title"\s*:\s*"([^"]*)"/);await v3dRender({title:(tt&&tt[1])||lastSpec.title,parts,ground:!/"ground"\s*:\s*false/.test(j.content)});return}catch(e){last=e}}
  throw last}catch(e){say('v3dMsg','❌ '+niceErr(e)+' (your model is unchanged)')}};
window.v3dObj=n=>{$$('v3dDesc').value=n;v3dAI()};
window.v3dStyle=s=>{curStyle=s;paint()};
window.v3dLabels=()=>{labels=!labels;paint()};
window.v3dSpin=()=>{spin=!spin;if(viewer)viewer.spin(spin);syncUi()};
window.v3dReset=()=>{if(viewer){viewer.zoomTo();viewer.render()}};
window.v3dPng=async()=>{if(!viewer||!hasScene)return say('v3dMsg','Show a model first.');try{const a=document.createElement('a');a.href=await flatURI();a.download=fname(titleOf())+'.png';document.body.appendChild(a);a.click();a.remove();say('v3dMsg','✅ Picture saved (background included).')}catch(e){say('v3dMsg','❌ '+niceErr(e))}};
window.v3dEx=n=>{$$('v3dName').value=n;v3dGo()};
function initExamples(){render3dEngine();const b=$$('v3dEx');if(!b)return;
 const grp=(t,list,fn,ic)=>`<div class="v3d-cat">${t}</div><div class="chips">`+list.map(n=>`<button onclick="${fn}('${n}')">${ic?ic+' ':''}${n}</button>`).join('')+'</div>';
 b.innerHTML=grp('Objects',['Sports car','Bike','Bicycle','Dragon','House','Tree','Rocket','Castle','Robot','Airplane','Boat','Chair','Table','Laptop','Lamp','Bottle','Mug'],'v3dObj','🧊')
  +grp('Shapes',['Cube','Sphere','Cone','Cylinder','Pyramid','Torus','Prism','Tetrahedron','Octahedron','Dodecahedron','Icosahedron'],'v3dObj','🔷')
  +grp('Molecules',['Water','Methane','Ethene','Ethyne','Benzene','Carbon dioxide','Ammonia','Glucose','Caffeine','Aspirin','Diamond'],'v3dEx','⚗️')}

// ---------- open websites / desktop apps ----------
const SITES={youtube:['https://www.youtube.com/','https://www.youtube.com/results?search_query='],google:['https://www.google.com/','https://www.google.com/search?q='],gmail:['https://mail.google.com/'],maps:['https://www.google.com/maps','https://www.google.com/maps/search/?api=1&query='],whatsapp:['https://web.whatsapp.com/'],github:['https://github.com/'],wikipedia:['https://en.wikipedia.org/','https://en.wikipedia.org/w/index.php?search='],classroom:['https://classroom.google.com/'],'google meet':['https://meet.google.com/'],drive:['https://drive.google.com/'],'google docs':['https://docs.google.com/document/u/0/'],'google sheets':['https://docs.google.com/spreadsheets/u/0/'],'google slides':['https://docs.google.com/presentation/u/0/'],translate:['https://translate.google.com/'],vedantu:['https://www.vedantu.com/'],neet:['https://neet.nta.nic.in/'],desmos:['https://www.desmos.com/calculator'],geogebra:['https://www.geogebra.org/classic'],pubchem:['https://pubchem.ncbi.nlm.nih.gov/','https://pubchem.ncbi.nlm.nih.gov/#query='],'khan academy':['https://www.khanacademy.org/','https://www.khanacademy.org/search?page_search_query='],instagram:['https://www.instagram.com/'],spotify:['https://open.spotify.com/','https://open.spotify.com/search/']};
const APPS={word:['microsoft word','ms word','winword','word'],excel:['microsoft excel','ms excel','excel'],powerpoint:['microsoft powerpoint','ms powerpoint','powerpoint','power point'],notepad:['notepad'],calculator:['calculator','calc'],paint:['paint','mspaint'],explorer:['file explorer','explorer','my computer','this pc'],settings:['windows settings','settings'],taskmanager:['task manager'],snipping:['snipping tool','snip'],edge:['microsoft edge','edge'],chrome:['google chrome','chrome'],brave:['brave'],firefox:['firefox'],onenote:['onenote'],outlook:['outlook'],camera:['camera'],clock:['clock','alarms']};
let baseTitle=null;
function signal(cmd){if(baseTitle===null)baseTitle=document.title.split('|')[0].trim();
 document.title=baseTitle+' |DRAGON_CMD:'+(Date.now()%1000000000)+':'+encodeURIComponent(JSON.stringify(cmd));setTimeout(()=>{document.title=baseTitle},2500)}
function openWebsite(a){a=a||{};let url='';
 if(a.url&&/^https:\/\//i.test(a.url))url=a.url;
 else{const s=String(a.site||'').toLowerCase().trim(),q=String(a.query||'').trim();const k=Object.keys(SITES).find(x=>s.includes(x));
  if(k)url=(q&&SITES[k][1])?SITES[k][1]+encodeURIComponent(q):SITES[k][0];
  else if(/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(s))url='https://'+s;
  else url='https://www.google.com/search?q='+encodeURIComponent((s+' '+q).trim())}
 if(HAS_BALL){signal({type:'url',url});return{success:true,opened:url,via:'default browser'}}
 const w=window.open(url,'_blank');return w?{success:true,opened:url}:{success:true,opened:url,note:'The browser may have blocked the popup. Allow popups, or open this link: '+url}}
function openApp(a){const n=String(a&&a.name||'').toLowerCase().trim();const key=Object.keys(APPS).find(k=>APPS[k].some(x=>n===x||n.includes(x)));
 if(!key)return{success:false,error:'I can open: Word, Excel, PowerPoint, Notepad, Calculator, Paint, File Explorer, Settings, Task Manager, Snipping Tool, Edge, Chrome, Brave, Firefox, OneNote, Outlook, Camera, Clock.'};
 if(!HAS_BALL)return{success:false,error:'Desktop apps can only be opened when Dragon AI was started from the Dragon ball (Dragon-Ball.vbs on the PC).'};
 signal({type:'app',key});return{success:true,opening:key}}

// ---------- result card: download / copy / share (used for GIFs and pictures) ----------
function toastMsg(m){try{if(typeof toast==='function')toast(m)}catch(e){}}
window.dragonShowResult=function(blob,name,kind,container){
 const url=URL.createObjectURL(blob);const card=document.createElement('div');card.className='res-card';
 card.innerHTML=`<img src="${url}" alt="${E(name)}"><div class="res-btns"><button data-a="dl">⬇ Download</button><button class="ghost" data-a="cp">📋 Copy picture</button><button class="ghost" data-a="sh" style="display:none">📤 Share</button></div><div class="res-tip">Tip: right-click the picture → <b>Copy image</b> (keeps the animation in many apps), or drag it into WhatsApp Web, Word or a folder.</div>`;
 const file=new File([blob],name,{type:blob.type});
 if(navigator.canShare&&navigator.canShare({files:[file]}))card.querySelector('[data-a=sh]').style.display='';
 card.querySelector('[data-a=dl]').onclick=()=>save(name,blob.type,blob);
 card.querySelector('[data-a=cp]').onclick=async()=>{try{let b=blob;if(blob.type!=='image/png'){const im=card.querySelector('img');const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);b=await new Promise(r=>c.toBlob(r,'image/png'))}
  await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);toastMsg(blob.type==='image/gif'?'Copied (still picture). For the animation use Download or Share.':'Copied! Paste it anywhere.')}catch(e){toastMsg('Copy is blocked here. Use Download instead.')}};
 card.querySelector('[data-a=sh]').onclick=async()=>{try{await navigator.share({files:[file],title:name})}catch(e){}};
 if(container){container.innerHTML='';container.appendChild(card);return card}
 const old=$$('dragonResult');if(old)old.remove();
 const ov=document.createElement('div');ov.id='dragonResult';ov.innerHTML='<div class="res-in"><button class="res-x ghost" title="Close">✕</button></div>';ov.querySelector('.res-in').appendChild(card);
 ov.querySelector('.res-x').onclick=()=>ov.remove();ov.addEventListener('click',e=>{if(e.target===ov)ov.remove()});document.body.appendChild(ov);return card};

// ---------- GIF encoder (216-colour palette + dithering) ----------
function lzwEncode(idx,minCode,out){
 const clear=1<<minCode,eoi=clear+1;let codeSize=minCode+1,next=eoi+1,table=new Map(),cur=0,shift=0;const bytes=[];
 const emit=code=>{cur|=code<<shift;shift+=codeSize;while(shift>=8){bytes.push(cur&255);cur>>>=8;shift-=8}};
 emit(clear);let prefix=idx[0];
 for(let i=1;i<idx.length;i++){const k=idx[i],key=(prefix<<8)|k,f=table.get(key);
  if(f!==undefined){prefix=f}
  else{emit(prefix);if(next===4096){emit(clear);next=eoi+1;codeSize=minCode+1;table=new Map()}else{if(next>=(1<<codeSize))codeSize++;table.set(key,next++)}prefix=k}}
 emit(prefix);emit(eoi);if(shift>0)bytes.push(cur&255);
 out.push(minCode);for(let i=0;i<bytes.length;i+=255){const n=Math.min(255,bytes.length-i);out.push(n);for(let j=0;j<n;j++)out.push(bytes[i+j])}out.push(0)}
function gifEncode(frames,w,h,delay){
 const out=[];const str=s=>{for(let i=0;i<s.length;i++)out.push(s.charCodeAt(i))};
 str('GIF89a');out.push(w&255,w>>8,h&255,h>>8,0xF7,0,0);
 for(let r=0;r<6;r++)for(let g=0;g<6;g++)for(let b=0;b<6;b++)out.push(r*51,g*51,b*51);
 for(let i=216;i<256;i++)out.push(0,0,0);
 out.push(0x21,0xFF,0x0B);str('NETSCAPE2.0');out.push(3,1,0,0,0);
 const BY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],cl=v=>v<0?0:v>5?5:v;
 for(const f of frames){out.push(0x21,0xF9,4,0x04,delay&255,delay>>8,0,0);out.push(0x2C,0,0,0,0,w&255,w>>8,h&255,h>>8,0);
  const idx=new Uint8Array(w*h);
  for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++,p++){const o=p*4,d=(BY[(y&3)*4+(x&3)]-7.5)*3.2;idx[p]=cl(Math.round((f[o]+d)/51))*36+cl(Math.round((f[o+1]+d)/51))*6+cl(Math.round((f[o+2]+d)/51))}
  lzwEncode(idx,8,out)}
 out.push(0x3B);return new Uint8Array(out)}
window.dragonGifEncode=gifEncode;

// ---------- animated greeting GIFs ----------
const GW=400,GH=400,GN=30,TAU=Math.PI*2;
const GFONT='"Segoe UI","Nirmala UI","Noto Sans Tamil",Arial,sans-serif',EFONT='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const GT={
 birthday:{g:['#7b2ff7','#f107a3'],en:'Happy Birthday',ta:'இனிய பிறந்தநாள் நல்வாழ்த்துக்கள்',emo:['🎂','🎈','🎉'],fx:'balloons'},
 congrats:{g:['#0f9b8e','#f7b733'],en:'Congratulations!',ta:'வாழ்த்துக்கள்!',emo:['🏆','🎉','⭐'],fx:'confetti'},
 goodmorning:{g:['#ff9a44','#fcd34d'],en:'Good Morning',ta:'காலை வணக்கம்',emo:['☀️','🌼','☕'],fx:'sun'},
 goodnight:{g:['#0b1b4d','#3a1c71'],en:'Good Night',ta:'இனிய இரவு வணக்கம்',emo:['🌙','⭐','😴'],fx:'stars'},
 thanks:{g:['#11998e','#2fbf71'],en:'Thank You',ta:'நன்றி',emo:['🙏','💐','😊'],fx:'hearts'},
 diwali:{g:['#1a0b2e','#c2410c'],en:'Happy Diwali',ta:'இனிய தீபாவளி நல்வாழ்த்துக்கள்',emo:['🪔','✨','🎆'],fx:'fireworks'},
 pongal:{g:['#f59e0b','#16a34a'],en:'Happy Pongal',ta:'இனிய பொங்கல் நல்வாழ்த்துக்கள்',emo:['🌾','🍯','☀️'],fx:'confetti'},
 newyear:{g:['#0f172a','#7c3aed'],en:'Happy New Year',ta:'இனிய புத்தாண்டு நல்வாழ்த்துக்கள்',emo:['🎆','🥳','✨'],fx:'fireworks'},
 allthebest:{g:['#1d4ed8','#06b6d4'],en:'All the Best!',ta:'வெற்றி பெற வாழ்த்துக்கள்',emo:['💪','🌟','📚'],fx:'confetti'},
 custom:{g:['#2563eb','#9333ea'],en:'Hello!',ta:'வணக்கம்!',emo:['✨','🌈','💫'],fx:'confetti'}};
const PAL=['#ff595e','#ffca3a','#8ac926','#1982c4','#6a4c93','#ff924c','#ffffff'];
const rnd=(i,k)=>{const x=Math.sin(i*12.9898+k*78.233)*43758.5453;return x-Math.floor(x)};
function wrapLines(c,text,maxW){const words=String(text).split(/\s+/),lines=[];let cur='';for(const w of words){const t=cur?cur+' '+w:w;if(c.measureText(t).width>maxW&&cur){lines.push(cur);cur=w}else cur=t}if(cur)lines.push(cur);return lines}
function fitText(c,text,maxW,maxPx,minPx,weight){for(let px=maxPx;px>=minPx;px-=2){c.font=`${weight||'bold'} ${px}px ${GFONT}`;const L=wrapLines(c,text,maxW);if(L.length<=3&&L.every(l=>c.measureText(l).width<=maxW))return{px,L}}c.font=`${weight||'bold'} ${minPx}px ${GFONT}`;return{px:minPx,L:wrapLines(c,text,maxW)}}
function drawCard(c,sp,t){
 const th=GT[sp.type]||GT.custom,W=GW,H=GH;
 const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,th.g[0]);g.addColorStop(1,th.g[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
 const gx=W*(0.5+0.28*Math.cos(TAU*t)),gy=H*(0.42+0.2*Math.sin(TAU*t));const rg=c.createRadialGradient(gx,gy,10,gx,gy,W*0.55);rg.addColorStop(0,'rgba(255,255,255,0.28)');rg.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=rg;c.fillRect(0,0,W,H);
 const fx=th.fx;
 if(fx==='confetti'||fx==='balloons'){for(let i=0;i<46;i++){const sp2=1+Math.floor(rnd(i,3)*2),y=((rnd(i,2)+t*sp2)%1)*(H+20)-10,x=rnd(i,1)*W+Math.sin(TAU*(t*2+rnd(i,4)))*10;c.save();c.translate(x,y);c.rotate(TAU*(t*(1+Math.floor(rnd(i,5)*3))+rnd(i,6)));c.fillStyle=PAL[Math.floor(rnd(i,7)*PAL.length)];c.fillRect(-4,-2,8,5);c.restore()}}
 if(fx==='balloons'){for(let i=0;i<7;i++){const x=rnd(i,11)*(W-60)+30+Math.sin(TAU*(t+rnd(i,12)))*8,y=H*(1.2-((rnd(i,13)+t)%1)*1.5),col=PAL[i%6];c.strokeStyle='rgba(255,255,255,0.6)';c.lineWidth=1.5;c.beginPath();c.moveTo(x,y+26);c.quadraticCurveTo(x+6,y+50,x,y+70);c.stroke();c.fillStyle=col;c.beginPath();c.ellipse(x,y,19,25,0,0,TAU);c.fill();c.fillStyle='rgba(255,255,255,0.45)';c.beginPath();c.ellipse(x-6,y-9,4,7,0.5,0,TAU);c.fill()}}
 if(fx==='sun'){c.save();c.translate(W*0.82,H*0.18);c.rotate(t*TAU/12);c.fillStyle='rgba(255,255,255,0.35)';for(let i=0;i<12;i++){c.rotate(TAU/12);c.beginPath();c.moveTo(0,-34);c.lineTo(9,-92);c.lineTo(-9,-92);c.closePath();c.fill()}c.restore();c.fillStyle='#fff7c2';c.beginPath();c.arc(W*0.82,H*0.18,34,0,TAU);c.fill()}
 if(fx==='stars'){for(let i=0;i<44;i++){const a=0.3+0.7*Math.abs(Math.sin(TAU*(t+rnd(i,2))));c.fillStyle=`rgba(255,255,255,${a.toFixed(2)})`;const r=1+rnd(i,3)*2;c.beginPath();c.arc(rnd(i,1)*W,rnd(i,4)*H*0.8,r,0,TAU);c.fill()}}
 if(fx==='hearts'){c.font=`22px ${EFONT}`;for(let i=0;i<14;i++){const y=H*(1.1-((rnd(i,2)+t)%1)*1.3),x=rnd(i,1)*W+Math.sin(TAU*(t*2+rnd(i,3)))*12;c.globalAlpha=0.8;c.fillText('❤️',x,y)}c.globalAlpha=1}
 if(fx==='fireworks'){for(let b=0;b<4;b++){const p=(t+b*0.25)%1,cx=W*(0.2+0.6*rnd(b,5)),cy=H*(0.15+0.3*rnd(b,6));for(let k=0;k<18;k++){const a=TAU*k/18,r=p*(55+rnd(b,7)*40);c.fillStyle=PAL[(b+k)%6];c.globalAlpha=Math.max(0,1-p);c.beginPath();c.arc(cx+Math.cos(a)*r,cy+Math.sin(a)*r+p*p*25,2.6,0,TAU);c.fill()}}c.globalAlpha=1}
 // text
 c.textAlign='center';c.textBaseline='middle';c.shadowColor='rgba(0,0,0,0.35)';c.shadowBlur=8;c.shadowOffsetY=3;
 const lang=sp.language==='ta'?'ta':'en',title=(sp.type==='custom'&&sp.text)?sp.text:(sp.text&&sp.type!=='custom'?sp.text:th[lang]);
 const bounce=Math.sin(TAU*t)*6,pulse=1+0.03*Math.sin(TAU*t*2);
 const ft=fitText(c,title,W*0.86,lang==='ta'?44:60,24);const lh=ft.px*1.15;let y0=H*0.36-(ft.L.length-1)*lh/2+bounce;
 c.save();c.translate(W/2,y0);c.scale(pulse,pulse);c.fillStyle='#ffffff';c.font=`bold ${ft.px}px ${GFONT}`;ft.L.forEach((l,i)=>c.fillText(l,0,i*lh));c.restore();
 let yy=y0+(ft.L.length-1)*lh/2+lh*0.95;
 if(sp.name){c.font=`bold 44px ${GFONT}`;const chars=[...String(sp.name)],widths=chars.map(ch=>c.measureText(ch).width),total=widths.reduce((a,b)=>a+b,0);const sc=Math.min(1,(W*0.86)/Math.max(total,1));let x=W/2-total*sc/2;c.fillStyle='#ffe66d';chars.forEach((ch,i)=>{c.save();c.translate(x+widths[i]*sc/2,yy+Math.sin(TAU*(t+i*0.09))*6);c.scale(sc,sc);c.fillText(ch,0,0);c.restore();x+=widths[i]*sc});yy+=54}
 if(sp.message){c.shadowBlur=4;const f2=fitText(c,sp.message,W*0.84,24,15,'normal');c.fillStyle='rgba(255,255,255,0.95)';c.font=`${f2.px}px ${GFONT}`;f2.L.slice(0,4).forEach((l,i)=>c.fillText(l,W/2,yy+8+i*f2.px*1.3))}
 c.shadowBlur=0;c.shadowOffsetY=0;c.font=`46px ${EFONT}`;th.emo.forEach((e,i)=>{c.fillText(e,W/2+(i-1)*84,H-46+Math.sin(TAU*(t+i*0.2))*8)})}
async function makeGif(sp){const cv=document.createElement('canvas');cv.width=GW;cv.height=GH;const c=cv.getContext('2d',{willReadFrequently:true});const frames=[];
 for(let i=0;i<GN;i++){drawCard(c,sp,i/GN);frames.push(c.getImageData(0,0,GW,GH).data);if(i%6===5)await new Promise(r=>setTimeout(r,0))}
 const bytes=gifEncode(frames,GW,GH,6);const name=fname((sp.type||'wish')+(sp.name?'_'+sp.name:''))+'.gif';return{blob:new Blob([bytes],{type:'image/gif'}),name}}
window.gfMake=async function(){const sp={type:$$('gfType').value,language:$$('gfLang').value,name:$$('gfName').value.trim(),text:$$('gfText').value.trim(),message:$$('gfMsg').value.trim()};
 say('gfMsgOut','⏳ Creating your GIF…');try{const r=await makeGif(sp);dragonShowResult(r.blob,r.name,'gif',$$('gfPreview'));say('gfMsgOut','✅ Ready! Download, copy or share it below.')}catch(e){say('gfMsgOut','❌ '+e.message)}};
window.gfWish=async function(){const ty=$$('gfType').selectedOptions[0].textContent,nm=$$('gfName').value.trim(),ln=$$('gfLang').value==='ta'?'Tamil':'English';say('gfMsgOut','✨ Writing a wish…');
 try{const t=await askText(`Write ONE warm, short ${ty} wish${nm?' for '+nm:''} in ${ln}, maximum 120 characters, with at most one emoji. Reply with ONLY the wish text.`);$$('gfMsg').value=t.replace(/^["'\s]+|["'\s]+$/g,'');say('gfMsgOut','✅ Wish written. Press Create GIF.')}catch(e){say('gfMsgOut','❌ '+e.message)}};

// ---------- Excel (.xlsx written directly) ----------
const colL=n=>{let s='';n++;while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
function sheetXml(cols,rows){const all=[cols].concat(rows);const nc=Math.max.apply(null,all.map(r=>r.length));let x='';
 all.forEach((r,ri)=>{x+=`<row r="${ri+1}">`;for(let ci=0;ci<nc;ci++){const v=r[ci],ref=colL(ci)+(ri+1),st=ri===0?' s="1"':'';
  if(v==null||v==='')continue;const sv=String(v);
  if(ri>0&&sv[0]==='=')x+=`<c r="${ref}"><f>${X(sv.slice(1))}</f></c>`;
  else if(ri>0&&/^-?\d+(\.\d+)?$/.test(sv)&&!/^0\d/.test(sv))x+=`<c r="${ref}"><v>${sv}</v></c>`;
  else x+=`<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${X(sv)}</t></is></c>`}x+='</row>'});
 return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="'+nc+'" width="20" customWidth="1"/></cols><sheetData>'+x+'</sheetData></worksheet>'}
async function buildXlsx(spec){await libJSZip();const head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 let sheets=Array.isArray(spec.sheets)&&spec.sheets.length?spec.sheets:[{name:'Sheet1',columns:spec.columns||[],rows:spec.rows||[]}];
 sheets=sheets.map((s,i)=>({name:String(s.name||'Sheet'+(i+1)).replace(/[\[\]:*?\/\\]/g,'').slice(0,31)||'Sheet'+(i+1),columns:(s.columns||[]).map(String),rows:(s.rows||[]).map(r=>Array.isArray(r)?r:[r])}));
 const z=new JSZip();
 z.file('[Content_Types].xml',head+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')+'</Types>');
 z.file('_rels/.rels',head+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
 z.file('xl/workbook.xml',head+'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((s,i)=>`<sheet name="${X(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')+'</sheets></workbook>');
 z.file('xl/_rels/workbook.xml.rels',head+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')+`<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
 z.file('xl/styles.xml',head+'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9E8F7"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count=\"1\"><cellStyle name=\"Normal\" xfId=\"0\" builtinId=\"0\"/></cellStyles></styleSheet>');
 sheets.forEach((s,i)=>z.file(`xl/worksheets/sheet${i+1}.xml`,sheetXml(s.columns,s.rows)));
 const mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';const blob=await z.generateAsync({type:'blob',mimeType:mime});
 const name=fname(spec.title||sheets[0].name)+'.xlsx';save(name,mime,blob);return{name,sheets:sheets.length}}
window.docCreateExcel=async function(){const topic=$$('dcXlTopic').value.trim();if(!topic)return say('dcXlMsg','Describe the sheet first.');say('dcXlMsg','⏳ Dragon is building your sheet…');
 try{const spec=await askJSON(`Create an Excel sheet for: "${topic}". Return JSON: {"title":"","sheets":[{"name":"","columns":["A","B"],"rows":[["x","1"]]}]}. Real useful data, 5 to 20 rows. Numbers as plain numbers. You may use Excel formulas as strings starting with "=" (e.g. "=SUM(B2:B6)").`);
  const r=await buildXlsx(spec);say('dcXlMsg',`✅ ${r.name} saved to your Downloads folder.`)}catch(e){say('dcXlMsg','❌ '+e.message)}};

// ---------- copy / GIF / file export of the 3D viewer ----------
const loadImg=u=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=u});
async function v3dPngBlob(){const r=await fetch(await flatURI());return r.blob()}
window.v3dCopy=async function(){if(!viewer||!hasScene)return say('v3dMsg','Show a model first.');
 try{const b=await v3dPngBlob();try{await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);toastMsg('Copied! Paste it in Word, PowerPoint or WhatsApp.');say('v3dMsg','✅ Picture copied. Paste it anywhere (Ctrl+V).')}catch(e){dragonShowResult(b,'dragon-3d.png','png')}}catch(e){say('v3dMsg','❌ '+niceErr(e))}};
window.v3dGif=async function(){if(!viewer||!hasScene)return say('v3dMsg','Show a model first.');say('v3dMsg','⏳ Recording the rotation… (about 10 seconds)');
 try{viewer.spin(false);const N=36,frames=[];let W=420,H=420;const cv=document.createElement('canvas'),c=cv.getContext('2d',{willReadFrequently:true});
  for(let i=0;i<N;i++){viewer.rotate(360/N,'y');viewer.render();const im=await loadImg(viewer.pngURI());if(i===0){H=Math.round(W*im.naturalHeight/im.naturalWidth);cv.width=W;cv.height=H}bgPaint(c,W,H,curBg(),true);c.drawImage(im,0,0,W,H);frames.push(c.getImageData(0,0,W,H).data);if(i%6===5)await new Promise(r=>setTimeout(r,0))}
  const blob=new Blob([gifEncode(frames,W,H,5)],{type:'image/gif'});dragonShowResult(blob,'dragon-3d-rotation.gif','gif');say('v3dMsg','✅ Rotating GIF ready.')}catch(e){say('v3dMsg','❌ '+niceErr(e))}finally{if(viewer)viewer.spin(spin)}};
// ================= 3D STUDIO: backgrounds, full screen, and "take it anywhere" exports =================
const BGS=[
 {id:'night',name:'Night',g:['#16315c','#050b18'],r:1,floor:'#1a2b49'},
 {id:'black',name:'Black',c:'#000000',floor:'#161616'},
 {id:'space',name:'Space',g:['#2a1660','#02030a'],r:1,floor:'#1d1745'},
 {id:'board',name:'Blackboard',c:'#1d3b2f',floor:'#2a5242'},
 {id:'studio',name:'Studio',g:['#f6f8fb','#a9b4c3'],light:1,floor:'#c6cdd8'},
 {id:'white',name:'White',c:'#ffffff',light:1,floor:'#e3e7ed'},
 {id:'paper',name:'Paper',c:'#f4eedd',light:1,floor:'#e0d7bf'},
 {id:'sky',name:'Sky',g:['#5aa9ff','#e6f4ff'],light:1,floor:'#c9e3ff'},
 {id:'sunset',name:'Sunset',g:['#ff9a62','#4d2380'],floor:'#4a2470'},
 {id:'forest',name:'Forest',g:['#0e4a5a','#74bb90'],floor:'#2c6e63'},
 {id:'trans',name:'Transparent (for PNG)',c:'transparent',floor:'#8d99ab',light:1}];
const hexN=h=>{h=String(h).replace('#','');if(h.length===3)h=[...h].map(c=>c+c).join('');return parseInt(h,16)};
const hexLum=h=>{const n=hexN(h);return(.2126*(n>>16&255)+.7152*(n>>8&255)+.0722*(n&255))/255};
const mixHex=(a,b,k)=>{const x=hexN(a),y=hexN(b),m=(s)=>Math.round(((x>>s&255)*(1-k))+((y>>s&255)*k));return'#'+[16,8,0].map(s=>m(s).toString(16).padStart(2,'0')).join('')};
function curBg(){const id=localStorage.getItem('dragon_3d_bg')||'night',f=BGS.find(b=>b.id===id);if(f)return f;
 if(/^#[0-9a-f]{6}$/i.test(id)){const L=hexLum(id);return{id:'custom',name:'Custom',c:id,light:L>.6?1:0,floor:mixHex(id,L>.6?'#000000':'#ffffff',.14)}}return BGS[0]}
function bgCss(b){if(b.id==='trans')return'repeating-conic-gradient(#d6dbe4 0% 25%,#f3f5f9 0% 50%) 50% / 24px 24px';
 if(b.g)return b.r?`radial-gradient(circle at 50% 38%,${b.g[0]},${b.g[1]} 78%)`:`linear-gradient(${b.g[0]},${b.g[1]})`;return b.c}
function bgPaint(ctx,W,H,b,opaque){if(b.id==='trans'){if(opaque){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H)}return}
 if(b.g){const g=b.r?ctx.createRadialGradient(W/2,H*.38,0,W/2,H*.38,Math.max(W,H)*.78):ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,b.g[0]);g.addColorStop(1,b.g[1]);ctx.fillStyle=g}else ctx.fillStyle=b.c;ctx.fillRect(0,0,W,H)}
let floorShow=localStorage.getItem('dragon_3d_floor')!=='0',curKind='',curTitle='',lastGLBBuf=null,lastGLBSrc='';
function applyBg(){const b=curBg(),css=bgCss(b);
 for(const id of ['v3dBox','v3dScene']){const e=$$(id);if(e)e.style.background=css}
 try{if(molViewer)molViewer.setBackgroundColor(0x000000,0)}catch(e){}
 if(sceneViewer){sceneViewer.setFloorTint(b.floor);sceneViewer.setFloor(floorShow)}
 const st=$$('v3dStage');if(st)st.classList.toggle('light',!!b.light);
 document.querySelectorAll('#v3dBgs button').forEach(x=>x.classList.toggle('on',x.dataset.id===b.id));
 const pk=$$('v3dBgColor');if(pk&&b.id==='custom')pk.value=b.c;
 if(hasMol&&viewer===molViewer)paint()}
window.v3dBg=id=>{localStorage.setItem('dragon_3d_bg',id);applyBg()};
window.v3dCustomBg=hex=>{localStorage.setItem('dragon_3d_bg',hex);applyBg()};
function syncUi(){const a=$$('v3dSpinBtn'),f=$$('v3dFloorBtn');if(a)a.classList.toggle('on',!!spin);if(f)f.classList.toggle('on',floorShow)}
window.v3dFloor=()=>{floorShow=!floorShow;localStorage.setItem('dragon_3d_floor',floorShow?'1':'0');if(sceneViewer)sceneViewer.setFloor(floorShow);syncUi();say('v3dMsg',floorShow?'Floor on.':'Floor off (best for transparent pictures).')};
window.v3dFull=()=>{const st=$$('v3dStage');if(!st)return;if(document.fullscreenElement)document.exitFullscreen();else if(st.requestFullscreen)st.requestFullscreen().catch(()=>say('v3dMsg','Full screen is not available here.'))};
document.addEventListener('fullscreenchange',()=>setTimeout(()=>{try{if(viewer)viewer.resize()}catch(e){}},150));
const STUDIO_CSS=`
#viewer3d .v3d-sub{margin:2px 0 10px;color:var(--muted)}
#viewer3d .v3d-ttl{font-weight:500;color:var(--muted);font-size:.8em}
.v3d-card,.v3d-grp{background:var(--surf2);border:1px solid var(--line);border-radius:16px;padding:12px;margin:10px 0}
.v3d-row{display:flex;gap:8px;align-items:center;margin:6px 0}.v3d-row input{flex:1;min-width:0;margin:0}.v3d-ic{font-size:20px;width:26px;text-align:center}
.v3d-ex summary{cursor:pointer;color:var(--muted);margin:8px 0 2px}.v3d-cat{font-size:12px;color:var(--muted);margin:10px 0 4px;text-transform:uppercase;letter-spacing:.7px}
#v3dStage{position:relative;border-radius:18px;overflow:hidden;border:1px solid var(--line2);margin:10px 0;box-shadow:0 10px 40px rgba(0,0,0,.25)}
#v3dStage .v3d-box{width:100%;height:clamp(380px,66vh,680px);border:0;border-radius:0;margin:0;position:relative}
#v3dStage:fullscreen{border-radius:0;border:0}#v3dStage:fullscreen .v3d-box{height:100vh}
.v3d-ovl{position:absolute;right:12px;top:12px;display:flex;gap:6px;z-index:6}
.v3d-ovl button{width:40px;height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.28);background:rgba(10,20,40,.62);color:#fff;font-size:18px;cursor:pointer;padding:0;backdrop-filter:blur(6px)}
.v3d-ovl button.on{outline:2px solid var(--blue)}.v3d-ovl button:hover{background:rgba(10,20,40,.85)}
#v3dStage.light .v3d-ovl button{background:rgba(255,255,255,.82);color:#10202e;border-color:rgba(0,0,0,.15)}
.v3d-hint{position:absolute;left:14px;bottom:10px;font-size:12px;color:#fff;opacity:.72;pointer-events:none;z-index:6}#v3dStage.light .v3d-hint{color:#10202e}
.v3d-msg{min-height:22px;margin:4px 2px}
.v3d-tools{display:grid;gap:0}.v3d-grp{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.v3d-grp>b{flex:0 0 100%;font-size:12px;color:var(--muted);letter-spacing:.6px;text-transform:uppercase}.v3d-grp>small{flex:0 0 100%;color:var(--muted)}
.v3d-sws{display:flex;flex-wrap:wrap;gap:9px}.v3d-sws button{width:36px;height:36px;border-radius:50%;border:2px solid var(--line2);padding:0;cursor:pointer}
.v3d-sws button.on{border-color:var(--blue);box-shadow:0 0 0 3px var(--glow)}
.v3d-pick{display:inline-flex;align-items:center;gap:6px;cursor:pointer}.v3d-pick input{width:38px;height:36px;border:0;padding:0;background:none;cursor:pointer}
`;
function studioInit(){if(!$$('v3dStage'))return;
 if(!$$('dragonStudioCss')){const st=document.createElement('style');st.id='dragonStudioCss';st.textContent=STUDIO_CSS;document.head.appendChild(st)}
 const bs=$$('v3dBgs');if(bs&&!bs.children.length)bs.innerHTML=BGS.map(b=>`<button data-id="${b.id}" title="${b.name}" onclick="v3dBg('${b.id}')" style="background:${bgCss(b)}"></button>`).join('');
 applyBg();syncUi()}
// flattened picture: the chosen background is painted behind the model (Transparent keeps it see-through)
async function flatURI(){const uri=viewer.pngURI(),b=curBg();if(b.id==='trans')return uri;
 const im=await loadImg(uri),c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');bgPaint(x,c.width,c.height,b);x.drawImage(im,0,0);return c.toDataURL('image/png')}
// ---------- molecules -> parts (so molecules can also be exported as a web page / .glb / embed code) ----------
const EL={H:['#ffffff',.3,1.2,.31],C:['#909090',.42,1.7,.76],N:['#3050f8',.4,1.55,.71],O:['#ff0d0d',.38,1.52,.66],F:['#90e050',.36,1.47,.57],Cl:['#1ff01f',.5,1.75,1.02],Br:['#a62929',.55,1.85,1.2],I:['#940094',.62,1.98,1.39],S:['#ffff30',.5,1.8,1.05],P:['#ff8000',.5,1.8,1.07],Na:['#ab5cf2',.6,2.27,1.66],K:['#8f40d4',.7,2.75,2.03],Ca:['#3dff00',.62,2.31,1.76],Mg:['#8aff00',.55,1.73,1.41],Fe:['#e06633',.5,2,1.32],Cu:['#c88033',.5,1.4,1.32],Zn:['#7d80b0',.5,1.39,1.22],Si:['#f0c8a0',.5,2.1,1.11],B:['#ffb5b5',.4,1.92,.84],Li:['#cc80ff',.5,1.82,1.28],He:['#d9ffff',.3,1.4,.28],Ne:['#b3e3f5',.3,1.54,.58],Ar:['#80d1e3',.4,1.88,1.06]};
const eli=e=>{const a=EL[e]||['#ff69b4',.45,1.8,.9];return{c:a[0],r:a[1],v:a[2],cr:a[3]}};
function parseMolData(data,fmt){const L=String(data).replace(/\r/g,'').split('\n'),atoms=[],bonds=[];
 if(/sdf|mol/i.test(fmt)){const n=parseInt(L[3].substr(0,3)),m=parseInt(L[3].substr(3,3));
  for(let i=0;i<n;i++){const l=L[4+i]||'';atoms.push({e:(l.substr(31,3).trim()||'C').replace(/^([A-Z])([A-Z])$/,(a,b,c)=>b+c.toLowerCase()),x:parseFloat(l.substr(0,10)),y:parseFloat(l.substr(10,10)),z:parseFloat(l.substr(20,10))})}
  for(let i=0;i<m;i++){const l=L[4+n+i]||'',a=parseInt(l.substr(0,3))-1,b=parseInt(l.substr(3,3))-1,o=parseInt(l.substr(6,3))||1;if(a>=0&&b>=0&&a<n&&b<n)bonds.push([a,b,Math.min(o,3)])}}
 else{const n=parseInt(L[0]);for(let i=0;i<n;i++){const t=(L[2+i]||'').trim().split(/\s+/);if(t.length>=4)atoms.push({e:t[0],x:+t[1],y:+t[2],z:+t[3]})}}
 return{atoms:atoms.filter(a=>isFinite(a.x)&&isFinite(a.y)&&isFinite(a.z)),bonds}}

// Some compounds (large or unusual ones especially) only have a flat, 2D layout available from any free source -
// no database has computed a true 3D conformer for them. Rather than show a flat sheet, give it believable depth:
// walk the bond graph and nudge each atom above/below the plane a little more with each step away from the start,
// alternating up and down. It is not a real physical conformer, only an approximation, but it looks and rotates
// like a real molecule instead of a flat drawing, and it never changes data that already has real 3D coordinates.
function unflattenIfFlat(atoms,bonds){
 if(!atoms.length||!bonds.length)return;
 const spread=atoms.some(a=>Math.abs(a.z)>0.06);if(spread)return;   // already has real 3D depth - leave it alone
 const bondLens=bonds.map(([i,j])=>Math.hypot(atoms[i].x-atoms[j].x,atoms[i].y-atoms[j].y)).filter(d=>d>0.01);
 const avg=bondLens.length?bondLens.reduce((a,b)=>a+b,0)/bondLens.length:1.5,pop=avg*0.42;
 const nbrs=atoms.map(()=>[]);bonds.forEach(([i,j])=>{nbrs[i].push(j);nbrs[j].push(i)});
 const depth=new Array(atoms.length).fill(-1);let q=[0];depth[0]=0;
 while(q.length){const nq=[];for(const i of q)for(const j of nbrs[i])if(depth[j]<0){depth[j]=depth[i]+1;nq.push(j)}q=nq}
 atoms.forEach((a,i)=>{const d=depth[i]<0?0:depth[i];a.z=(d%2?1:-1)*pop*(1+(d%3)*0.18)});
}
function molToSpec(model,style){const P0=parseMolData(model.data,model.fmt),atoms=P0.atoms;let bonds=P0.bonds;if(!atoms.length)return null;
 if(!bonds.length){for(let i=0;i<atoms.length;i++)for(let j=i+1;j<atoms.length;j++){const a=atoms[i],b=atoms[j];if(a.e==='H'&&b.e==='H'&&atoms.length>2)continue;
  const d=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);if(d<1.25*(eli(a.e).cr+eli(b.e).cr))bonds.push([i,j,1])}}
 unflattenIfFlat(atoms,bonds);   // many compounds (big peptides, uncommon structures) only have a flat 2D layout anywhere online - this gives it real depth instead of looking like a sheet
 const ext=['x','y','z'].map(k=>{const v=atoms.map(a=>a[k]);return[Math.min(...v),Math.max(...v)]}),c=ext.map(e=>(e[0]+e[1])/2),size=Math.max(...ext.map(e=>e[1]-e[0]),1.5),k=Math.min(1.3,4.2/size);
 const P=atoms.map(a=>[(a.x-c[0])*k,(a.y-c[1])*k,(a.z-c[2])*k]),parts=[],st=style||'ballstick';
 const rnd=v=>Math.round(v*1000)/1000,pt=p=>p.map(rnd);
 atoms.forEach((a,i)=>{const e=eli(a.e);let r=st==='spacefill'?e.v*.85*k:st==='ballstick'?e.r*k:st==='line'?.05*k:.16*k;
  parts.push({shape:'sphere',pos:pt(P[i]),size:[rnd(r),rnd(r),rnd(r)],color:e.c,metal:.15,rough:.35})});
 if(st!=='spacefill')for(const[ai,bi,o]of bonds){const A=P[ai],B=P[bi],d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],len=Math.hypot(...d)||1,u=d.map(v=>v/len);
  const ax=Math.abs(u[0])<.9?[1,0,0]:[0,1,0],pp=[u[1]*ax[2]-u[2]*ax[1],u[2]*ax[0]-u[0]*ax[2],u[0]*ax[1]-u[1]*ax[0]],pl=Math.hypot(...pp)||1,perp=pp.map(v=>v/pl);
  const br=(st==='line'?.04:st==='stick'?.14:.09)*k*(o>1?.75:1),gap=.14*k,offs=o===1?[0]:o===2?[-.5,.5]:[-1,0,1];
  for(const f of offs){const pa=A.map((v,q)=>v+perp[q]*gap*f),pb=B.map((v,q)=>v+perp[q]*gap*f),m=pa.map((v,q)=>(v+pb[q])/2);
   parts.push({shape:'tube',points:[pt(pa),pt(m)],radius:rnd(br),radiusEnd:rnd(br),color:eli(atoms[ai].e).c,nocap:1,metal:.1,rough:.4},
              {shape:'tube',points:[pt(m),pt(pb)],radius:rnd(br),radiusEnd:rnd(br),color:eli(atoms[bi].e).c,nocap:1,metal:.1,rough:.4})}}
 return{title:model.name||'Molecule',ground:false,maxParts:2500,parts}}
function currentSpec(){if(curKind==='mol'&&lastModel)return molToSpec(lastModel,curStyle);if(curKind==='scene'&&lastSpec)return lastSpec;return null}
const titleOf=()=>curTitle||(lastSpec&&lastSpec.title)||'Dragon 3D';
// ---------- exports ----------
const THREE_URL='https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js',GLTF_URL='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js',EXP_URL='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/exporters/GLTFExporter.js';
const srcCache={};async function srcOf(u){if(srcCache[u])return srcCache[u];try{const r=await fetch(u);if(r.ok)return srcCache[u]=await r.text()}catch(e){}return null}
const safeJs=t=>String(t).replace(/<\/script/gi,'<\\/script');
function b64(buf){let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}
async function glbBuffer(){if(lastGLBBuf)return lastGLBBuf;if(lastGLBSrc){const r=await fetch(lastGLBSrc);if(!r.ok)throw new Error('The model file could not be downloaded again. Build it again.');return lastGLBBuf=await r.arrayBuffer()}return null}
// JavaScript that runs INSIDE the exported page: the same viewer + a little toolbar (spin, reset, full screen, backgrounds)
function bootJs(wrapId,viewId,spec,glb){const b=curBg(),sw=BGS.filter(x=>x.id!=='trans').map(x=>[bgCss(x),x.floor,x.light?1:0]),bg0=[bgCss(b),b.floor,b.light?1:0];
 return `(function(){var SW=${JSON.stringify(sw)},BG0=${JSON.stringify(bg0)};
var wrap=document.getElementById(${JSON.stringify(wrapId)}),el=document.getElementById(${JSON.stringify(viewId)});
var sv=(${DRAGON_VIEWER.toString()})()(el);
function setBg(a){el.style.background=a[0];sv.setFloorTint(a[1]);[].forEach.call(wrap.querySelectorAll('.dtx'),function(n){n.style.color=a[2]?'#10202e':'#fff'});bar.style.setProperty('--d3t',a[2]?'#10202e':'#fff')}
var bar=document.createElement('div');bar.style.cssText='position:absolute;right:10px;top:10px;display:flex;gap:6px;z-index:5;flex-wrap:wrap;justify-content:flex-end;max-width:92%';wrap.appendChild(bar);
function btn(t,f,ti){var x=document.createElement('button');x.textContent=t;x.title=ti;x.style.cssText='border:1px solid rgba(255,255,255,.3);border-radius:11px;width:38px;height:38px;font-size:17px;cursor:pointer;background:rgba(10,20,40,.66);color:#fff;padding:0';x.onclick=f;bar.appendChild(x)}
var sp=${spin?'true':'false'};btn('\\u23EF',function(){sp=!sp;sv.spin(sp)},'Spin / stop');btn('\\u27F2',function(){sv.zoomTo()},'Reset view');
btn('\\u26F6',function(){document.fullscreenElement?document.exitFullscreen():wrap.requestFullscreen&&wrap.requestFullscreen()},'Full screen');
var sws=document.createElement('div');sws.style.cssText='position:absolute;left:10px;bottom:10px;display:flex;gap:7px;z-index:5;flex-wrap:wrap;max-width:80%';wrap.appendChild(sws);
SW.forEach(function(a){var x=document.createElement('button');x.style.cssText='width:26px;height:26px;border-radius:50%;border:2px solid rgba(255,255,255,.6);padding:0;cursor:pointer;background:'+a[0];x.onclick=function(){setBg(a)};sws.appendChild(x)});
setBg(BG0);sv.setFloor(${floorShow?'true':'false'});sv.spin(sp);
${glb?`var raw=atob(${JSON.stringify(glb)}),u=new Uint8Array(raw.length);for(var i=0;i<raw.length;i++)u[i]=raw.charCodeAt(i);sv.loadGLB(u.buffer);`:`sv.build(${JSON.stringify(spec)});`}
})();`}
const escHtml=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function pageHtml(spec,glb,title){const three=await srcOf(THREE_URL),gl=glb?await srcOf(GLTF_URL):null,b=curBg(),tc=b.light?'#10202e':'#fff';
 const tag=(src,url)=>src?`<script>${safeJs(src)}</script>`:`<script src="${url}"></script>`;
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escHtml(title)} - 3D</title>
<style>html,body{margin:0;height:100%;overflow:hidden;font-family:system-ui,Segoe UI,Arial,sans-serif}#w{position:fixed;inset:0}#v{position:absolute;inset:0;touch-action:none}.dtx{position:absolute;pointer-events:none;color:${tc}}#t{left:16px;top:12px;font-weight:700;font-size:18px}#h{left:0;right:0;bottom:42px;text-align:center;font-size:12px;opacity:.75}</style></head>
<body><div id="w"><div id="v"></div><div id="t" class="dtx">${escHtml(title)}</div><div id="h" class="dtx">Drag to rotate · scroll or pinch to zoom · double-click to reset · made with Dragon AI</div></div>
${tag(three,THREE_URL)}${glb?tag(gl,GLTF_URL):''}<script>${safeJs(bootJs('w','v',spec,glb))}</script></body></html>`}
async function clip(t){try{await navigator.clipboard.writeText(t);return true}catch(e){try{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();const ok=document.execCommand('copy');a.remove();return !!ok}catch(_){return false}}}
window.v3dHtml=async function(){if(!hasScene)return say('v3dMsg','Show a model first.');
 try{say('v3dMsg','⏳ Building the 3D web page…');let spec=null,glb='';
  if(curKind==='glb'){const buf=await glbBuffer();if(!buf)throw new Error('The model file is not available any more. Build it again.');glb=b64(buf)}
  else{spec=currentSpec();if(!spec)throw new Error('Nothing to save yet.')}
  const name=fname(titleOf())+'-3D.html',html=await pageHtml(spec,glb,titleOf());
  save(name,'text/html',html);say('v3dMsg','✅ Saved '+name+' — double-click it to open in any browser (works offline) and rotate. Send it by WhatsApp, e-mail or Drive.')}
 catch(e){say('v3dMsg','❌ '+niceErr(e))}};
window.v3dEmbed=async function(){if(!hasScene)return say('v3dMsg','Show a model first.');
 if(curKind==='glb')return say('v3dMsg','Embed code is for built-in / AI shapes and molecules. For API models use "3D web page" or the .glb file.');
 try{const spec=currentSpec();if(!spec)throw new Error('Nothing to copy yet.');const id='dragon3d_'+Math.random().toString(36).slice(2,8);
  const code=`<!-- 3D model from Dragon AI: paste into any web page that accepts HTML -->\n<div id="${id}" style="position:relative;width:100%;height:440px;border-radius:14px;overflow:hidden"><div id="${id}-v" style="position:absolute;inset:0;touch-action:none"></div></div>\n<script src="${THREE_URL}"></script>\n<script>${safeJs(bootJs(id,id+'-v',spec,''))}</script>`;
  if(!await clip(code))throw new Error('Your browser did not allow copying. Use "3D web page" instead.');say('v3dMsg','✅ Embed code copied ('+Math.round(code.length/1024)+' KB). Paste it into your website, blog or HTML page (Ctrl+V). It needs internet to load the 3D library.')}
 catch(e){say('v3dMsg','❌ '+niceErr(e))}};
function flipWinding(geo){const ix=geo.index;
 if(ix){const a=ix.array;for(let i=0;i<a.length;i+=3){const t=a[i+1];a[i+1]=a[i+2];a[i+2]=t}ix.needsUpdate=true}
 else{const p=geo.attributes.position,n=geo.attributes.normal,sw=(at,i,j)=>{const x=at.getX(i),y=at.getY(i),z=at.getZ(i);at.setXYZ(i,at.getX(j),at.getY(j),at.getZ(j));at.setXYZ(j,x,y,z)};
  for(let i=0;i<p.count;i+=3){sw(p,i+1,i+2);if(n)sw(n,i+1,i+2)}}}
let expP=null;function loadExporter(){if(window.THREE&&THREE.GLTFExporter)return Promise.resolve();if(expP)return expP;
 expP=new Promise((res,rej)=>{const s=document.createElement('script');s.src=EXP_URL;s.onload=()=>THREE.GLTFExporter?res():rej(new Error('3D exporter failed to load.'));s.onerror=()=>{expP=null;rej(new Error('Could not load the 3D exporter. Check your internet.'))};document.head.appendChild(s)});return expP}
function exportGlb(spec){const mk=window.DRAGON_VIEWER().makePart,g=new THREE.Group();
 for(const q of (spec.parts||[]).slice(0,spec.maxParts||220)){try{const o=mk(q||{});if(o)g.add(o)}catch(e){}}
 g.updateMatrixWorld(true);const out=new THREE.Group();
 g.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry.clone();geo.applyMatrix4(o.matrixWorld);if(o.matrixWorld.determinant()<0)flipWinding(geo);
  const m=o.material.clone();m.metalness=Math.min(m.metalness,.4);out.add(new THREE.Mesh(geo,m))});
 return new Promise((res,rej)=>{try{new THREE.GLTFExporter().parse(out,r=>res(r),{binary:true})}catch(e){rej(e)}})}
window.v3dGlb=async function(){if(!hasScene)return say('v3dMsg','Show a model first.');
 try{say('v3dMsg','⏳ Making the 3D model file…');let buf;
  if(curKind==='glb')buf=await glbBuffer();
  else{const spec=currentSpec();if(!spec)throw new Error('Nothing to save yet.');await window.dragonLoadThree();await loadExporter();buf=await exportGlb(spec)}
  if(!buf)throw new Error('The model file is not available. Build it again.');
  const name=fname(titleOf())+'.glb';save(name,'model/gltf-binary',buf);
  say('v3dMsg','✅ Saved '+name+' — in PowerPoint or Word use Insert > 3D Models > This Device; you can rotate it there. Also opens in Windows "3D Viewer", Blender and online viewers.')}
 catch(e){say('v3dMsg','❌ '+niceErr(e))}};

window.v3dFile=function(){if(!lastModel)return say('v3dMsg','Model files are available for molecules (not for custom shapes).');save(fname(lastModel.name)+'.'+lastModel.fmt,'text/plain',lastModel.data);say('v3dMsg','✅ Saved '+fname(lastModel.name)+'.'+lastModel.fmt+' — open it in ChemDraw, Avogadro, PyMOL and other chemistry apps.')};


// ---------- 3D shown INSIDE the chat (cached, with live progress) ----------
const C3D_IDX='dragon_c3d_idx';
function c3dKey(a){const base=a.description||a.name||a.title||'';let k=String(base).toLowerCase().replace(/[^a-z0-9 ]+/g,' ').replace(/\b(a|an|the|of|please|3d|model|show|me|make|create|build|in)\b/g,' ').replace(/\s+/g,' ').trim();if(!k||a.xyz)return '';
 let eng='local';try{if(api3dOn())eng='api-'+(cfg3d().preset||'x')}catch(e){}return eng+':'+k.slice(0,80)}
async function c3dRemember(key,rec){if(!key||!window.dragonStore)return;try{let idx=JSON.parse(localStorage.getItem(C3D_IDX)||'[]').filter(x=>x!==key);idx.push(key);while(idx.length>25){const old=idx.shift();window.dragonStore.del('c3d:'+old)}localStorage.setItem(C3D_IDX,JSON.stringify(idx));await window.dragonStore.put('c3d:'+key,rec)}catch(e){}}
async function inline3dJob(a,w){window.__v3dSink=txt=>{try{window.dragonWidgetStatus(w.id,txt)}catch(e){}};try{return await inline3dJob2(a,w)}finally{window.__v3dSink=null}}
async function inline3dJob2(a,w){
 const st=txt=>{try{window.dragonWidgetStatus(w.id,txt)}catch(e){}};
 const key=c3dKey(a),S=window.dragonStore;
 if(key){const hit=await S.get('c3d:'+key);if(hit&&(hit.spec||hit.glb||hit.src)){st('Loaded from cache (instant)');await S.put('w3d:'+w.id,hit);return hit}}
 if(a.name&&!a.xyz&&!a.parts&&!a.objects){const bi=!/salt|sugar|acid|\bions?\b/i.test(a.name)&&window.dragonBuiltin3D&&window.dragonBuiltin3D(a.name);if(bi)a=bi}
 let rec=null;
 if(Array.isArray(a.parts)&&a.parts.length)rec={spec:a};
 else if(a.xyz){const sp=molToSpec({data:String(a.xyz),fmt:'xyz',name:a.title||a.name||'molecule'},'ballstick');if(sp)rec={spec:sp}}
 else if(a.description&&!a.name){
  if(api3dOn()){const t0=Date.now(),tick=setInterval(()=>st('Your 3D service is building it… '+Math.round((Date.now()-t0)/1000)+'s'),1000);window.__v3dSink=null;
   try{st('Sending to your 3D service…');const src=await api3dGenerate(a.description);rec=(src instanceof ArrayBuffer)?{glb:src}:{src}}
   catch(e){st('3D service failed ('+niceErr(e).slice(0,90)+') — using the built-in designer…');await new Promise(r=>setTimeout(r,300))}
   finally{clearInterval(tick)}}
  if(!rec){st('Dragon is designing the model… (about 20 to 40 seconds)');rec={spec:await sceneFromDescription(a.description)}}}
 else if(a.name){
  let m=null;try{m=await findMolecule3D(a.name)}catch(e){}
  if(!m){const ox=offlineMol(a.name);if(ox)m={data:ox,fmt:'xyz',source:'the built-in list'}}
  if(!m&&looksChemical(a.name)){try{st('No chemistry database had this one — asking Dragon for approximate coordinates…');const x=(await askText('Give a realistic 3D geometry of "'+a.name+'" in XYZ file format (first line atom count, second line a comment, then "Element x y z" in angstrom). Reply with ONLY the XYZ text.')).replace(/```\w*/g,'').trim();const L=x.split('\n'),n=parseInt(L[0]);if(n>=2&&L.length>=n+2)m={data:x,fmt:'xyz'}}catch(e){}}
  if(m){const sp=molToSpec({data:m.data,fmt:m.fmt,name:a.name},'ballstick');if(sp){rec={spec:sp};rec.note=m.source?('Source: '+m.source+'.'):''}}
  if(!rec){st('Dragon is designing the model… (about 20 to 40 seconds)');rec={spec:await sceneFromDescription(a.name)}}}
 if(!rec||(rec.spec&&!(rec.spec.parts||[]).length&&!rec.spec.atoms)||(!rec.spec&&!rec.glb&&!rec.src))throw new Error('The model came out empty. Please try again.');
 rec.title=w.title;await S.put('w3d:'+w.id,rec);await c3dRemember(key,rec);return rec}
window.dragonTools={
 async create_presentation(a){if(!a||!Array.isArray(a.slides)||!a.slides.length)return{success:false,error:'slides are required'};try{const r=await buildPptx(a);return{success:true,file:r.name,slides:r.slides,saved_to:'Downloads folder'}}catch(e){return{success:false,error:e.message}}},
 async create_word_document(a){if(!a||!Array.isArray(a.sections)||!a.sections.length)return{success:false,error:'sections are required'};try{const r=await buildDocx(a);return{success:true,file:r.name,saved_to:'Downloads folder'}}catch(e){return{success:false,error:e.message}}},
 async show_3d(a){a=await norm3d(a)||{};
  if(window.dragonWidgetNew&&window.dragonStore&&!(Array.isArray(a.objects)&&a.objects.length)){
   const w=window.dragonWidgetNew('3d',{title:String(a.title||a.name||a.description||'3D model').slice(0,80)}),job=inline3dJob(a,w);window.dragonWidgetJob(w.id,job);window.dragonWidgetPush(w);
   const first=await Promise.race([job.then(r=>({ok:1}),e=>({err:e})),new Promise(r=>setTimeout(()=>r(null),7000))]);
   if(first&&first.err)return{success:false,error:niceErr(first.err)};
   return{success:true,shown:w.title,note:first?'The 3D model is now shown INSIDE the chat; the user can drag to rotate and scroll to zoom. Do not open any other page.':'The 3D model is being built and will appear INSIDE the chat in a moment (live progress is shown there). Tell the user it is on its way; do not open any page.'}}
  if(!$$('v3dBox')){localStorage.setItem('dragon_pending3d',JSON.stringify(a||{}));if(typeof go==='function')go('viewer3d');return{success:true,note:'Opening the 3D viewer in the full Dragon app.'}}
  go('viewer3d');a=a||{};if(a.description&&!a.name&&!a.xyz&&!a.parts&&!a.objects){v3dRender(a).catch(e=>say('v3dMsg','❌ '+niceErr(e)));return{success:true,shown:a.description,note:'Dragon is designing the model now. It appears in the 3D Viewer when ready (about 30 seconds, or 1 to 3 minutes if a Meshy key is saved); the user can then drag to rotate and scroll to zoom.'}}
  try{await v3dRender(a);return{success:true,shown:(a&&(a.name||a.title))||'3D model',tip:'The user can drag to rotate and scroll to zoom.'}}catch(e){return{success:false,error:e.message}}},
 open_website:openWebsite,open_app:openApp,
 async create_gif(a){a=a||{};try{const r=await makeGif({type:GT[a.type]?a.type:'custom',language:a.language==='ta'||/tamil|தமிழ்/i.test(a.language||'')?'ta':'en',name:a.name,text:a.text,message:a.message});if(window.dragonWidgetNew&&window.dragonStore){const w=window.dragonWidgetNew('file',{kind:'gif',name:r.name});await window.dragonStore.put('wf:'+w.id,{blob:r.blob,name:r.name});window.dragonWidgetPush(w);return{success:true,file:r.name,note:'The GIF is shown inside the chat with Download, Copy and Share buttons.'}}dragonShowResult(r.blob,r.name,'gif');return{success:true,file:r.name,note:'The GIF is now shown on screen with Download, Copy and Share buttons.'}}catch(e){return{success:false,error:e.message}}},
 async create_excel(a){if(!a||!(Array.isArray(a.sheets)&&a.sheets.length||Array.isArray(a.rows)))return{success:false,error:'sheets with columns and rows are required'};try{const r=await buildXlsx(a);return{success:true,file:r.name,saved_to:'Downloads folder'}}catch(e){return{success:false,error:e.message}}},
 async save_3d(a){if(!$$('v3dBox')||!viewer||!hasScene)return{success:false,error:'Show a 3D model first (and use the full Dragon app).'};const f=String(a&&a.format||'gif').toLowerCase();
  if(f==='gif'){await v3dGif();return{success:true,note:'Rotating GIF shown on screen with Download / Copy / Share.'}}
  if(f==='file'){v3dFile();return{success:!!lastModel}}
  if(f==='copy'){await v3dCopy();return{success:true,note:'Picture copied to clipboard (or shown with a Copy button).'}}
  dragonShowResult(await v3dPngBlob(),'dragon-3d.png','png');return{success:true,note:'Picture shown with Download / Copy / Share.'}}
};
document.addEventListener('DOMContentLoaded',()=>{initExamples();studioInit()});initExamples();studioInit();
const vp=$$('viewer3d');if(vp&&vp.classList.contains('active'))window.v3dOnShow();
})();
