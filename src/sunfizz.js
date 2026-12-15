import * as THREE from 'three';

const $=id=>document.getElementById(id);
const canvas=$('gl'),root=document.documentElement;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const data=[
 ['PEACH FIZZ','#F27A3C','#E25B45','#E8673E','peach'],
 ['APRICOT FIZZ','#F39A2E','#E58A2A','#E8942F','apricot'],
 ['ROSE FIZZ','#EC6E8F','#D9567A','#D9567A','rose petal'],
 ['BLOOD ORANGE','#D63A2C','#C7332B','#C7332B','blood orange'],
 ['MANGO FIZZ','#F4AA2C','#E39A22','#E7A229','mango'],
 ['RASPBERRY','#D6436A','#C93A5C','#C93A5C','raspberry'],
 ['GUAVA FIZZ','#EF7464','#E2665E','#E2665E','guava'],
 ['NECTARINE','#EA5A30','#D9502F','#D9502F','nectarine']
];
const stories=[
 ['01 — FRUIT','REAL FRUIT.','Made with real fruit juice and a splash of sparkling water. Bright, refreshing and naturally delicious.'],
 ['02 — BUBBLES','LIGHT FIZZ.','Fine bubbles, never harsh. A soft sparkle that lifts the fruit instead of hiding it under gas.'],
 ['03 — SUGAR','NO SUGAR ADDED.','Sweetened only by ripe fruit. A naturally bright taste with nothing artificial inside.']
];
const palette=[
 ['#EE9F84','#F7BBA2','#FFD8C4',.50,.65,.76],
 ['#F6B8A0','#F09C7F','#FFE6D8',.36,.52,.67],
 ['#F29A87','#E7806E','#FFD2C2',.50,.42,.68],
 ['#3E150E','#250A06','#7A2E1A',.32,.91,.68]
].map(p=>[...p.slice(0,3).map(c=>new THREE.Color(c)),...p.slice(3)]);
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const ease=t=>{t=clamp(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};
const out=t=>1-Math.pow(1-clamp(t),3);
const mod=(n,m)=>((n%m)+m)%m;
const shortest=(n,m)=>mod(n+m/2,m)-m/2;
const BH=2.425,VH=20*Math.tan(Math.PI/12),N=16;
const tilt=[.10,-.15,.07,-.09,.14,-.06,.12,-.13,.08,-.11,.15,-.07,.09,-.14,.06,-.10];
let renderer,scene,camera,disc,ring,glow,glassGeo,liquidGeo,capGeo,frontGeo,backGeo,dropNormal;
let bottles=[],palettes=data.map(()=>({})),W=1,aspect=1,k=1,car=0,target=0,carVel=0,y=0,yVel=0,active=0,storyBottle=0,lastStory=-1,time=0,intro=0,last=0,raf=0,hover=-1,drag=null,settleTimer,visible=window.top===window,ready=false,failed=false,avg=16.5,lastDrop=0,lastRaise=0;
let dpr=Math.min(devicePixelRatio||1, matchMedia('(max-width:600px)').matches?1.1:1.5);
const accent=new THREE.Color(data[0][2]),accentTarget=new THREE.Color(data[0][2]),ringColor=new THREE.Color();
const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
const colors=[new THREE.Color(),new THREE.Color(),new THREE.Color()];
const $hero=$('hero'),$story=$('story'),$lineup=$('lineup'),$manifesto=$('manifesto'),$title=$('flavour');
const trackDistance=()=>Math.max(1,document.documentElement.scrollHeight-innerHeight);
function jump(v){window.scrollTo({top:Math.min(trackDistance(),v*innerHeight),behavior:reduced?'instant':'smooth'});$('menu').hidden=true;$('menuToggle').setAttribute('aria-expanded','false')}
$('home').onclick=()=>jump(0);$('shop').onclick=()=>jump(5.95);$('discover').onclick=()=>jump(1.25);$('restart').onclick=()=>jump(0);
$('menuToggle').onclick=()=>{const open=$('menu').hidden;$('menu').hidden=!open;$('menuToggle').setAttribute('aria-expanded',String(open))};
document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>jump(+b.dataset.jump));
$('prev').onclick=()=>change(-1);$('next').onclick=()=>change(1);
function change(n){if(y>.35||window.scrollY/innerHeight>.35)return;target=Math.round(target)+n;if(reduced){car=target;carVel=0}wake()}
window.addEventListener('keydown',e=>{if(e.key==='Escape'){$('menu').hidden=true;$('menuToggle').setAttribute('aria-expanded','false')}if(y<.3&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();change(e.key==='ArrowRight'?1:-1)}});
function resize(){aspect=innerWidth/Math.max(1,innerHeight);W=VH*aspect;k=smooth((aspect-.72)/.53);if(renderer){renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight,false);camera.aspect=aspect;camera.updateProjectionMatrix()}wake()}
window.addEventListener('resize',resize,{passive:true});
window.addEventListener('scroll',wake,{passive:true});
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent&&e.data?.type==='elosia-visible'){visible=!!e.data.visible;if(!visible){cancelAnimationFrame(raf);raf=0;last=0}else wake()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;last=0}else wake()});
function wake(){if(ready&&visible&&!document.hidden&&!raf)raf=requestAnimationFrame(frame)}
function useOverlay(el,opacity){opacity=clamp(opacity);el.style.opacity=opacity;const show=opacity>.025;el.style.visibility=show?'visible':'hidden';el.inert=!show;el.setAttribute('aria-hidden',String(!show))}
function updateTitle(index,direction){const i=mod(index,8);$title.textContent=data[i][0];$('flavourCount').textContent=String(i+1).padStart(2,'0')+' / 08';$('mockFlavor').textContent=data[i][0];$title.classList.remove('roll-next','roll-prev');void $title.offsetWidth;$title.classList.add(direction<0?'roll-prev':'roll-next');accentTarget.set(data[i][2])}
function updateStory(i){if(i===lastStory)return;lastStory=i;const s=stories[i];$('storyTag').textContent=s[0];$('storyTitle').textContent=s[1];$('storyBody').textContent=s[2];const copy=document.querySelector('.story-copy');copy.classList.remove('reveal');void copy.offsetWidth;copy.classList.add('reveal');document.querySelectorAll('.story-icons button').forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-current',i===j?'step':'false')})}

function texture(c){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);return t}
function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]}
function fitText(ctx,text,x,y,max,size,weight=900){ctx.font=weight+' italic '+size+'px "Barlow Condensed", Impact, sans-serif';const w=ctx.measureText(text).width;if(w>max)ctx.font=weight+' italic '+Math.floor(size*max/w)+'px "Barlow Condensed", Impact, sans-serif';ctx.fillText(text,x,y)}
function brush(ctx,w,h){
 ctx.beginPath();ctx.moveTo(w*.055,h*.19);ctx.lineTo(w*.93,h*.07);ctx.lineTo(w*.95,h*.13);ctx.lineTo(w*.91,h*.2);ctx.lineTo(w*.97,h*.24);ctx.lineTo(w*.94,h*.36);ctx.lineTo(w*.98,h*.46);ctx.lineTo(w*.93,h*.56);ctx.lineTo(w*.95,h*.68);ctx.lineTo(w*.88,h*.75);ctx.lineTo(w*.9,h*.86);ctx.lineTo(w*.09,h*.965);ctx.lineTo(w*.06,h*.89);ctx.lineTo(w*.1,h*.81);ctx.lineTo(w*.025,h*.73);ctx.lineTo(w*.065,h*.60);ctx.lineTo(w*.035,h*.43);ctx.lineTo(w*.08,h*.35);ctx.closePath();ctx.fillStyle='#FFF3EC';ctx.fill()
}
function fruitArt(ctx,index,x,y){
 ctx.save();ctx.translate(x,y);ctx.rotate(-.08);ctx.fillStyle=data[index][2];ctx.strokeStyle='#fff3ec';ctx.lineWidth=7;
 if(index===5){for(let j=0;j<7;j++){const a=j*Math.PI*2/7;ctx.beginPath();ctx.arc(Math.cos(a)*24,Math.sin(a)*22,16,0,Math.PI*2);ctx.fill()}ctx.beginPath();ctx.arc(0,0,16,0,Math.PI*2);ctx.fill()}
 else if(index===2){for(let j=0;j<5;j++){ctx.save();ctx.rotate(j*Math.PI*2/5);ctx.beginPath();ctx.ellipse(0,-21,16,26,0,0,Math.PI*2);ctx.fill();ctx.restore()}}
 else if(index===3){ctx.beginPath();ctx.arc(0,0,40,0,Math.PI*2);ctx.fill();ctx.stroke();for(let j=0;j<8;j++){const a=j*Math.PI/4;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(35*Math.cos(a),35*Math.sin(a));ctx.stroke()}}
 else{ctx.beginPath();ctx.moveTo(0,-30);ctx.bezierCurveTo(-43,-55,-55,19,-22,35);ctx.bezierCurveTo(-8,45,0,36,0,36);ctx.bezierCurveTo(32,53,55,12,35,-19);ctx.bezierCurveTo(25,-40,12,-42,0,-30);ctx.fill();ctx.beginPath();ctx.moveTo(0,-26);ctx.bezierCurveTo(25,-10,5,12,10,37);ctx.stroke()}
 ctx.fillStyle='#648459';ctx.beginPath();ctx.ellipse(14,-46,25,10,-.65,0,Math.PI*2);ctx.fill();ctx.restore()
}
function frontTexture(i){
 const [c,ctx]=makeCanvas(1024,512);brush(ctx,1024,512);ctx.save();ctx.translate(512,250);ctx.rotate(-.105);ctx.textAlign='center';ctx.fillStyle=data[i][3];fitText(ctx,'SUNFIZZ',0,45,825,228);ctx.font='700 18px Manrope,Arial';ctx.fillText('SPARKLING FRUIT SODA',0,-116);fitText(ctx,data[i][0],-25,124,610,72,800);fruitArt(ctx,i,325,101);ctx.restore();return texture(c)
}
function miniIcon(ctx,i,x,y){
 ctx.save();ctx.translate(x,y);ctx.strokeStyle='#7d4030';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,38,0,Math.PI*2);ctx.stroke();
 if(i===0){ctx.beginPath();ctx.moveTo(-19,18);ctx.quadraticCurveTo(-25,-22,24,-22);ctx.quadraticCurveTo(18,18,-19,18);ctx.moveTo(-25,25);ctx.lineTo(12,-10);ctx.stroke()}
 if(i===1){for(const [x,y,r]of[[-11,10,13],[15,-14,9],[17,17,5]]){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke()}}
 if(i===2){ctx.beginPath();ctx.moveTo(0,-17);ctx.bezierCurveTo(-35,-35,-35,27,0,20);ctx.bezierCurveTo(30,34,38,-30,0,-17);ctx.moveTo(0,-17);ctx.quadraticCurveTo(8,-38,22,-30);ctx.stroke()}
 ctx.restore()
}
function backTexture(i){
 const [c,ctx]=makeCanvas(1024,700);ctx.fillStyle='#FFF3EC';ctx.beginPath();ctx.roundRect(68,16,888,668,31);ctx.fill();ctx.fillStyle=data[i][3];ctx.textAlign='center';fitText(ctx,'SUNFIZZ',512,116,430,112);ctx.font='700 22px Manrope,Arial';ctx.fillText('SPARKLING FRUIT SODA',512,150);ctx.strokeStyle='#b5766250';ctx.lineWidth=2;
 const headings=['REAL FRUIT','LIGHT FIZZ','NO SUGAR ADDED'],details=['Real '+data[i][4]+' juice, never from concentrate','Fine bubbles, a soft natural sparkle','Naturally sweet, made with ripe fruit'];
 for(let j=0;j<3;j++){const y=178+j*150;ctx.beginPath();ctx.moveTo(143,y);ctx.lineTo(881,y);ctx.stroke();miniIcon(ctx,j,210,y+63);ctx.textAlign='left';ctx.fillStyle=data[i][3];fitText(ctx,headings[j],280,y+65,560,63,800);ctx.fillStyle='#5e382d';ctx.font='400 25px Manrope,Arial';ctx.fillText(details[j],280,y+104)}
 ctx.textAlign='center';ctx.fillStyle='#784c3c';ctx.font='700 23px Manrope,Arial';ctx.fillText('330 ml  ·  BEST SERVED COLD',512,660);return texture(c)
}
function seeded(seed){return()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
function makeNormals(){
 const [c,ctx]=makeCanvas(512,512),rng=seeded(465);ctx.fillStyle='#444';ctx.fillRect(0,0,512,512);
 for(let i=0;i<420;i++){const x=rng()*512,y=rng()*512,r=1.5+rng()**2*9;const g=ctx.createRadialGradient(x-r*.2,y-r*.2,0,x,y,r);g.addColorStop(0,'#fff');g.addColorStop(.58,'#b3b3b3');g.addColorStop(1,'#444');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
 const h=ctx.getImageData(0,0,512,512).data,normal=ctx.createImageData(512,512),get=(x,y)=>h[(mod(y,512)*512+mod(x,512))*4]/255;
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){const dx=(get(x-1,y)-get(x+1,y))*2.4,dy=(get(x,y+1)-get(x,y-1))*2.4,l=Math.hypot(dx,dy,1),p=(y*512+x)*4;normal.data[p]=127.5+127.5*dx/l;normal.data[p+1]=127.5+127.5*dy/l;normal.data[p+2]=127.5+127.5/l;normal.data[p+3]=255}
 ctx.putImageData(normal,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,2.4);return t
}
function lathe(points,segments=72,smoothProfile=true){
 const p=points.map(a=>new THREE.Vector2(...a));let profile=p;
 if(smoothProfile){const curve=new THREE.CatmullRomCurve3(p.map(v=>new THREE.Vector3(v.x,v.y,0)),false,'centripetal');profile=curve.getPoints(84).map(v=>new THREE.Vector2(Math.max(0,v.x),v.y))}
 const g=new THREE.LatheGeometry(profile,segments);g.translate(0,-BH/2,0);return g
}
function setupGeometry(){
 glassGeo=lathe([[0,0],[.4,0],[.485,.022],[.515,.085],[.52,.16],[.52,1.08],[.524,1.2],[.517,1.33],[.47,1.5],[.385,1.69],[.295,1.86],[.24,2],[.217,2.12],[.21,2.21],[.226,2.245],[.229,2.31],[.214,2.34],[.18,2.345]],72);
 liquidGeo=lathe([[0,.06],[.38,.06],[.465,.09],[.49,.16],[.49,1.08],[.493,1.2],[.487,1.33],[.443,1.5],[.36,1.69],[.272,1.86],[.214,2],[.196,2.12],[.19,2.24],[0,2.24]],64);
 capGeo=lathe([[.246,2.285],[.254,2.3],[.252,2.36],[.244,2.39],[.222,2.415],[.17,2.425],[0,2.425]],126,false);
 const p=capGeo.attributes.position;for(let i=0;i<p.count;i++){if(p.getY(i)+BH/2<2.4){const f=1+.06*Math.pow(Math.max(0,Math.cos(21*Math.atan2(p.getX(i),p.getZ(i)))),.7);p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f)}}p.needsUpdate=true;capGeo.computeVertexNormals();
 frontGeo=new THREE.CylinderGeometry(.529,.529,.94,80,1,true,-1.77,3.54);frontGeo.translate(0,.60-BH/2,0);
 backGeo=new THREE.CylinderGeometry(.529,.529,.88,64,1,true,Math.PI-1.20,2.40);backGeo.translate(0,.62-BH/2,0);
 dropNormal=makeNormals()
}
function buildEnvironment(){
 const env=new THREE.Scene();env.background=new THREE.Color('#34201d');
 const panels=[[1.0,16,0xffffff,7,-5.5,0,4.2],[.55,16,0xffffff,5,4.8,.5,3.6],[.35,16,0xfff4ea,3.5,1.4,0,6.5],[12,2.5,0xfff1e6,2.4,0,7.5,1.5],[10,9,0xff9466,1.3,0,-1,-8],[7,8,0xffc6a8,1.1,-8,-1,-3],[7,8,0xffb08c,.9,8,-1,-2]];
 for(const [w,h,c,intensity,x,y,z]of panels){const plane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(intensity),side:THREE.DoubleSide}));plane.position.set(x,y,z);plane.lookAt(0,0,0);env.add(plane)}
 const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(env,.035).texture;pmrem.dispose();env.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
 const light=new THREE.DirectionalLight(0xfff5ec,2.0);light.position.set(-3,5,6);scene.add(light,new THREE.HemisphereLight(0xffe6d7,0x55231b,1.15))
}
function buildBottle(i){
 const f=i%8,d=data[f],group=new THREE.Group(),original=new THREE.Color(d[1]);
 const liquid=new THREE.MeshPhysicalMaterial({color:original,roughness:.24,metalness:0,clearcoat:.65,clearcoatRoughness:.16,envMapIntensity:.85,emissive:original,emissiveIntensity:.23});
 const shell=new THREE.MeshPhysicalMaterial({color:0x15100d,roughness:.065,transparent:true,opacity:.08,depthWrite:false,clearcoat:1,clearcoatRoughness:.045,envMapIntensity:2,ior:1.5,normalMap:dropNormal,normalScale:new THREE.Vector2(.29,.29)});
 shell.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`float rim=pow(1.0-abs(dot(normalize(normal),normalize(vViewPosition))),2.2);float spec=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));diffuseColor.a=clamp(diffuseColor.a+rim*.30+smoothstep(.20,1.15,spec)*.82,0.,.92);
#include <opaque_fragment>`)};
 const cap=new THREE.MeshStandardMaterial({color:d[2],roughness:.33,metalness:.59,envMapIntensity:1.3});
 const front=new THREE.MeshPhysicalMaterial({map:palettes[f].front,roughness:.58,alphaTest:.5,clearcoat:.13,envMapIntensity:.6});
 const back=new THREE.MeshPhysicalMaterial({map:palettes[f].back,roughness:.57,alphaTest:.5,clearcoat:.15,envMapIntensity:.65});
 const hi={value:-1},sweep={value:0},streak={value:0};
 back.onBeforeCompile=shader=>{shader.uniforms.uRow=hi;shader.uniforms.uSweep=sweep;shader.uniforms.uStreak=streak;shader.fragmentShader='uniform float uRow;uniform float uSweep;uniform float uStreak;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
#ifdef USE_MAP
float row=floor(((1.0-vMapUv.y)*700.0-178.0)/150.0);
float valid=step(0.0,row)*(1.0-step(3.0,row));
float onRow=1.0-step(.1,abs(row-uRow));
float paper=smoothstep(.55,.88,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
float sweepMask=(1.0-smoothstep(uSweep*.82+.10,uSweep*.82+.16,vMapUv.x))*smoothstep(.12,.27,vMapUv.x)*(1.0-smoothstep(.77,.90,vMapUv.x));
float beam=exp(-pow((vMapUv.x+(vMapUv.y-.5)*.24)-uStreak,2.0)*280.0)*sin(3.14159*uSweep);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),valid*onRow*paper*clamp(sweepMask*.72+beam*.5,0.,.86));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.75,.64),valid*(1.0-onRow)*step(-.5,uRow)*.30);
#endif`)};
 const inner=new THREE.Mesh(liquidGeo,liquid),glass=new THREE.Mesh(glassGeo,shell);glass.renderOrder=5;
 group.add(inner,new THREE.Mesh(capGeo,cap),new THREE.Mesh(frontGeo,front),new THREE.Mesh(backGeo,back),glass);
 group.userData.index=i;scene.add(group);return {group,glass,liquid,front,back,cap,original,hi,sweep,streak}
}
function buildDisc(){
 disc=new THREE.Group();
 const platform=new THREE.Mesh(new THREE.CylinderGeometry(1,1,.045,96),new THREE.MeshPhysicalMaterial({color:0xffe9df,transparent:true,opacity:.24,depthWrite:false,metalness:.25,roughness:.2,clearcoat:1,envMapIntensity:1.1}));
 ring=new THREE.Mesh(new THREE.TorusGeometry(1,.009,8,120),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));ring.rotation.x=Math.PI/2;ring.position.y=.024;
 const [c,ctx]=makeCanvas(256,256);const g=ctx.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,255,255,.62)');g.addColorStop(.5,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,256,256);
 glow=new THREE.Mesh(new THREE.PlaneGeometry(3.2,3.2),new THREE.MeshBasicMaterial({map:texture(c),color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,opacity:.45,depthWrite:false,toneMapped:false}));glow.rotation.x=-Math.PI/2;glow.position.y=-.03;
 disc.add(platform,ring,glow);scene.add(disc)
}
async function initialize(){
 try{
  await Promise.race([Promise.all([document.fonts.load('900 italic 84px "Barlow Condensed"'),document.fonts.load('800 italic 50px "Barlow Condensed"'),document.fonts.ready]),new Promise(r=>setTimeout(r,1400))]);
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(30,1,.1,80);camera.position.z=10;
  resize();buildEnvironment();setupGeometry();
  palettes=data.map((_,i)=>({front:frontTexture(i),back:backTexture(i)}));
  bottles=Array.from({length:N},(_,i)=>buildBottle(i));buildDisc();renderer.compile(scene,camera);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;$('fallback').hidden=false;canvas.style.visibility='hidden'});
 }catch(e){console.warn('SUNFIZZ: 3D unavailable',e);failed=true;$('fallback').hidden=false;canvas.style.visibility='hidden'}
 ready=true;intro=reduced?1:0;document.body.classList.add('ready');if(window.top!==window)parent.postMessage({type:'elosia-demo-ready'},location.origin);wake()
}
function hPose(i,t){
 const d=shortest(i-car,N),ad=Math.abs(d),sgn=Math.sign(d),s1=lerp(.37,.154,k),s2=lerp(.25,.105,k);
 const hc=Math.min(lerp(.45,.61,k)*VH/BH,lerp(.43,.23,k)*W/1.04);
 const s=hc*(1-.29*Math.min(ad,1)-.035*Math.max(0,ad-1));
 const bot=lerp(-.34,-.36,k)*VH+.047*VH*Math.min(ad,1);
 const bob=reduced?0:Math.sin(t*1.1+i*1.7)*.037;
 const hovered=hover===i&&ad>.45&&ad<3?.085:0;
 const ip=out((intro-.045*ad)/.72),arrival=1-ip;
 return [sgn*(Math.min(ad,1)*s1+Math.max(0,ad-1)*s2)*W+sgn*.68*W*arrival,bot+s*BH/2+bob+hovered-(ad<.5?VH*.7*arrival:0),-Math.min(ad,6)*.32,s,
  -d*.14+(reduced?0:Math.sin(t*.5+i)*.04),tilt[i]*smooth(ad)+(reduced?0:Math.sin(.8*t+i*2.3)*.02)+sgn*.45*arrival,1-.48*Math.min(ad,1)]
}
function storyPose(s,t){
 let turn=ease(s/.14),f=clamp(s*3,0,2.999),step=Math.floor(f),follow=Math.min(2,step+smooth((f-step-.50)/.50));
 const start=Math.min(lerp(.78,1.08,k)*VH/BH,lerp(.78,.32,k)*W/1.04);
 const close=Math.min(lerp(.99,1.45,k)*VH/BH,lerp(.82,.36,k)*W/1.04);
 const scale=lerp(start,close,turn),x=lerp(0,-.17,k)*W,rowLocal=.62-BH/2+.88*(.5-(241+150*follow)/700);
 const part=lerp(-.29,.00,k)*VH,cy=part-rowLocal*scale;
 const firstY=lerp(-.14,.42,k)*VH-start*BH*.5;
 return [x,lerp(firstY,cy,turn),0,scale,Math.PI*turn+(reduced?0:(follow-1)*.12*turn+Math.sin(.7*t)*.025*turn),lerp(lerp(.12,.27,k),.025,turn),1]
}
function manPose(m){
 const s=Math.min(lerp(.53,.73,k)*VH/BH,lerp(.54,.36,k)*W/1.04);
 return [0,lerp(-.10,-.08,k)*VH,0,s,Math.PI*2+(reduced?0:Math.PI*2*ease(m)),reduced?0:.08*Math.sin(m*Math.PI*2),1]
}
function linePose(slot,l){
 const u=slot-ease(l)*2,scale=Math.min(lerp(.47,.59,k)*VH/BH,.48*W/1.04);
 const z=1.35-u*1.54, floor=-.43*VH*.86, y=floor+scale*BH/2;
 const x=lerp(-.30*W*.86,.48*W*3.19,u/15)+Math.min(0,u)*.26*W;
 return [x,y,z,scale,-.25+Math.sin(u*.8+l*2.5)*.11,.02*Math.sin(u),clamp(1-u*.015,.68,1)]
}
function mixPose(a,b,t){return a.map((v,i)=>lerp(v,b[i],t))}
function showBottle(i,p,storyRow=-1,rowProgress=0){
 const b=bottles[i],g=b.group;
 // Avoid submitting distant/offscreen meshes (especially expensive glass layers).
 g.visible=p[3]>.01&&p[2]<camera.position.z-.2&&Math.abs(p[0])<W*(1.15+Math.max(0,-p[2])*.1);
 if(!g.visible)return;
 g.position.set(p[0],p[1],p[2]);g.scale.setScalar(Math.max(.001,p[3]));g.rotation.set(0,p[4],p[5],'YXZ');
 const L=p[6];b.liquid.color.copy(b.original).multiplyScalar(.48+.52*L);b.liquid.emissiveIntensity=.08+.21*L;b.front.color.setScalar(.52+.48*L);b.back.color.setScalar(.63+.37*L);b.cap.color.set(data[i%8][2]).multiplyScalar(.63+.37*L);
 b.hi.value=storyRow;b.sweep.value=rowProgress;b.streak.value=lerp(-.14,1.15,rowProgress)
}
function updateBackground(a,b,c,accent,d){
 const pair=c>0?[2,3,c]:b>0?[1,2,b]:[0,1,a];const p=palette[pair[0]],q=palette[pair[1]],t=pair[2];
 for(let i=0;i<3;i++)colors[i].copy(p[i]).lerp(q[i],t);
 // A slight flavour-dependent tint keeps the carousel warm but never changes text contrast.
 colors[2].lerp(accent,.12*(1-a));const x=lerp(p[3],q[3],t)*100,yy=lerp(p[4],q[4],t)*100,strength=lerp(p[5],q[5],t);
 $('backdrop').style.background=`radial-gradient(ellipse at ${x}% ${yy}%,${colors[2].getStyle().replace('rgb(','rgba(').replace(')',','+strength+')')} 0%,transparent 66%),linear-gradient(180deg,${colors[0].getStyle()},${colors[1].getStyle()})`;
 root.style.setProperty('--accent',accent.getStyle());
}
function spring(pos,velocity,dest,omega,dt){
 // Analytic critically damped integration: stable at low frame rates and no overshoot from wheel notches.
 const e=Math.exp(-omega*dt),x=pos-dest,tmp=(velocity+omega*x)*dt;
 return [dest+(x+tmp)*e,(velocity-omega*tmp)*e]
}
let rowTimer=0,previousRow=-1;
function frame(now){
 raf=0;if(!visible||document.hidden)return;
 const elapsed=last?Math.min((now-last)/1000,.25):1/60;last=now;
 time+=elapsed;intro=Math.min(1,intro+elapsed/1.8);
 const native=clamp(window.scrollY/Math.max(1,innerHeight),0,7.05);
 [y,yVel]=spring(y,yVel,native,reduced?40:5.6,elapsed);
 if(!drag)[car,carVel]=spring(car,carVel,target,reduced?40:9.6,elapsed);
 if(reduced){car=target;y=native}
 if(Math.abs(car)>1000){const n=Math.trunc(car/16)*16;car-=n;target-=n;active-=n;storyBottle-=n}
 const current=Math.round(car);
 if(y<.075){storyBottle=mod(current,N);if(current!==active){updateTitle(current,current-active);active=current}}
 if(y>.05&&drag){drag=null;target=Math.round(car);canvas.style.cursor='auto'}
 accent.lerp(accentTarget,reduced?1:1-Math.exp(-4*elapsed));
 const a=ease(y/.75),s=clamp((y-.75)/2.55),b=ease((y-3.3)/.65),m=clamp((y-3.95)/1.05),c=ease((y-5)/.7),l=clamp((y-5.7)/1.35);
 const row=clamp(Math.floor(s*3),0,2);
 if(row!==previousRow){previousRow=row;rowTimer=0}rowTimer=reduced?1:Math.min(1,rowTimer+elapsed/.87);
 updateStory(row);
 const heroOpacity=(1-smooth(y/.32))*smooth((intro-.45)/.45);
 useOverlay($hero,heroOpacity);useOverlay($story,smooth((y-.45)/.30)*(1-smooth((y-3.3)/.30)));useOverlay($lineup,smooth((y-5.35)/.48));
 $manifesto.style.opacity=(b*(1-c))*.87;$manifesto.style.filter=`blur(${lerp(15,1.6,out(m))}px)`;$manifesto.style.transform=`translateX(${(m-.5)*3}%)`;
 $('progress').style.transform=`scaleX(${clamp(y/7.05)})`;
 updateBackground(a,b,c,accent);
 if(failed){$('fallback').style.transform=`translate(${lerp(0,-12*k,a*(1-b))}%,${lerp(0,3,a*(1-b))}%) rotate(${b*(1-c)*12}deg)`;$('fallback').style.opacity=1-.28*c}
 if(!failed){
  const spin=reduced?Math.PI*2:Math.PI*4, heroCenter=hPose(storyBottle,time);
  for(let i=0;i<N;i++){
   let p=hPose(i,time);let rowActive=-1;
   if(y<=.75){
    if(i===storyBottle)p=mixPose(p,storyPose(0,time),a);
    else {p[0]+=Math.sign(shortest(i-car,N))*a*W;p[3]*=1-.8*a}
   }else if(y<=3.3){if(i===storyBottle){p=storyPose(s,time);if(s>.09)rowActive=row}else p[3]=0}
   else if(y<=3.95){if(i===storyBottle)p=mixPose(storyPose(1,time),manPose(0),b);else p[3]=0}
   else if(y<=5){if(i===storyBottle)p=manPose(m);else p[3]=0}
   else {
    const slot=mod(i-storyBottle,N),fin=linePose(slot,l);
    // Wrap rotation once, so the hero bottle joins the line without a sudden spin.
    if(slot===0){const start=manPose(1);fin[4]+=spin;p=mixPose(start,fin,c)}
    else {const begin=[fin[0]+(slot%2?1:-1)*1.3*W,fin[1]+.05*VH,fin[2],fin[3]*.35,fin[4]+(slot%2?1:-1)*1.2,0,.4];p=mixPose(begin,fin,ease(clamp((c-slot%5*.033)/.86)))}
   }
   showBottle(i,p,rowActive,rowTimer);
  }
  const hc=heroCenter[3];disc.visible=y<.72&&intro>.07;
  if(disc.visible){disc.position.set(0,heroCenter[1]-hc*BH/2-.035-hc*2*a,0);disc.scale.set(hc*1.21,hc,hc*1.21);ringColor.copy(accent).lerp(new THREE.Color('#fff3ec'),.34).multiplyScalar(1.7);ring.material.color.copy(ringColor);glow.material.color.copy(accent);glow.material.opacity=.45*(1-a)}
  renderer.render(scene,camera);
  // Tune resolution instead of dropping frames. Avoid interpreting background tab throttling as GPU load.
  if(elapsed<.25){avg=lerp(avg,elapsed*1000,.12);if(avg>20&&dpr>.73&&now-lastDrop>900){dpr=Math.max(.7,dpr-.15);lastDrop=now;renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight,false)}else if(avg<17.3&&dpr<Math.min(devicePixelRatio,1.5)&&now-lastDrop>8000&&now-lastRaise>1200){dpr=Math.min(devicePixelRatio,1.5,dpr+.05);lastRaise=now;renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight,false)}}
 }
 if(!reduced||drag)wake()
}
function hit(e){
 if(failed||!renderer||y>.3)return -1;
 const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(bottles.filter(b=>b.group.visible).map(b=>b.glass),false);return hits.length?hits[0].object.parent.userData.index:-1
}
canvas.addEventListener('pointerdown',e=>{if(y>.3||!e.isPrimary||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastT:performance.now(),car,v:0,dx:0,dy:0,horizontal:false};canvas.style.cursor='grabbing';carVel=0;target=car});
canvas.addEventListener('pointermove',e=>{
 if(y>.3)return;
 if(!drag){hover=hit(e);canvas.style.cursor=hover>=0?'pointer':'grab';return}
 if(drag.id!==e.pointerId)return;const now=performance.now(),dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.dx=dx;drag.dy=dy;
 if(!drag.horizontal&&Math.abs(dx)>7&&Math.abs(dx)>Math.abs(dy)*1.15){drag.horizontal=true;canvas.setPointerCapture?.(e.pointerId)}
 if(drag.horizontal){const step=lerp(.37,.154,k)*innerWidth;car=drag.car-dx/step;target=car;const dt=Math.max(.008,(now-drag.lastT)/1000);drag.v=lerp(drag.v,clamp(-(e.clientX-drag.lastX)/step/dt,-14,14),.35)}
 drag.lastX=e.clientX;drag.lastT=now;wake()
});
function release(e,cancel=false){
 if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;canvas.style.cursor='grab';
 if(d.horizontal){const velocity=cancel||performance.now()-d.lastT>95?0:d.v;target=Math.round(car+velocity*.22)}
 else if(!cancel&&Math.hypot(d.dx,d.dy)<7){const i=hit(e);target=i>=0?Math.round(car+shortest(i-car,N)):Math.round(car)}else target=Math.round(car);
 if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);wake()
}
canvas.addEventListener('pointerup',e=>release(e));canvas.addEventListener('pointercancel',e=>release(e,true));canvas.addEventListener('pointerleave',()=>{hover=-1;if(drag&&!drag.horizontal){target=Math.round(car);drag=null}canvas.style.cursor='grab'});
canvas.addEventListener('wheel',e=>{if(y<.3&&Math.abs(e.deltaX)>Math.abs(e.deltaY)&&Math.abs(e.deltaX)>1){e.preventDefault();target+=e.deltaX/220;wake();clearTimeout(settleTimer);settleTimer=setTimeout(()=>{target=Math.round(target);wake()},130)}},{passive:false});
initialize();
