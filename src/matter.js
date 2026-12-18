// Three targets share a particle pool. Coordinates use CSS pixels, with depth toward the viewer.
const canvas=document.querySelector('#matter')
const controls=[...document.querySelectorAll('.selector button')]
const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,depth:false})
const tau=2*Math.PI, rand=Math.random
const count=innerWidth<740?59000:156000
let W,H,dpr,time=0,scene=0,next=0,transition=0,hold=0,queued=null
const pointer={x:-500,y:-500,force:0,target:0}
function change(n){
 if(transition){queued=n;return}
 hold=0
 if(n===scene)return
 next=n;transition=.001
 controls.forEach((b,i)=>b.setAttribute('aria-pressed',i===n))
}
controls.forEach((b,i)=>b.onclick=()=>change(i))
function point(e){
 const r=canvas.getBoundingClientRect()
 pointer.x=e.clientX-r.left;pointer.y=r.height-e.clientY+r.top
 pointer.target=1
}
canvas.addEventListener('pointermove',point)
canvas.addEventListener('pointerdown',point)
for(const name of ['pointerleave','pointercancel','pointerup'])canvas.addEventListener(name,()=>pointer.target=0)
async function raster(url,w,h){
 const img=new Image()
 img.src=url;await img.decode()
 const tmp=document.createElement('canvas')
 tmp.width=w;tmp.height=h
 const c=tmp.getContext('2d')
 c.drawImage(img,0,0,w,h)
 return c.getImageData(0,0,w,h).data
}
function samples(hand,logo){
 const a=new Float32Array(count*4),b=new Float32Array(count*4),c=new Float32Array(count*4),seed=new Float32Array(count*4)
 for(let i=0;i<count;i++){
  const j=i*4
  let x,y,v,r
  do{
   x=rand();y=rand()
   v=hand[4*(Math.floor(x*1350)+1350*Math.floor(y*900))]/255
  }while(v<.05||rand()>.42+.58*v)
  a[j]=x-.489;a[j+1]=(.485-y)*2/3;a[j+2]=v*.055+rand()*.007
  a[j+3]=(.08+.92*v)*Math.min(1,x*8,(1-x)*8)
  const angle=rand()*tau
  if(rand()<.57){
   r=Math.sqrt(rand())
   x=r*Math.cos(angle);y=r*Math.sin(angle)
   b[j]=x;b[j+1]=y;b[j+2]=Math.sqrt(1-r*r)
   b[j+3]=.88+.06*Math.sin(y*42)+.04*Math.sin(y*116)+.02*Math.sin(y*230)
  }else{
   r=1.23+rand()*1.23
   if(r>1.92&&r<2.02)r+=.1
   b[j]=angle;b[j+1]=r;b[j+2]=(rand()-.5)*.021
   b[j+3]=-((r<1.46?.33:r>2.32?.52:.9)+.11*Math.sin(r*105)+.08*Math.sin(r*47))
  }
  do{
   x=rand()*192;y=rand()*192
   v=logo[(Math.floor(x)+192*Math.floor(y))*4]/255
  }while(v<.12||Math.hypot(x-96,y-96)>91||rand()>.4+.6*v)
  c[j]=(x-96)/150;c[j+1]=(93-y)/150
  const dx=(x-92)/45,dy=(y-126)/42
  c[j+2]=y<55?.02:.17*Math.sqrt(Math.max(0,1-dx*dx-dy*dy))+.018*v
  c[j+3]=v*(.85+.15*Math.sin(x*2+y*.65))
  seed[j]=rand();seed[j+1]=rand();seed[j+2]=rand();seed[j+3]=rand()
 }
 return {hands:a,saturn:b,pear:c,seed}
}
const vertex=`
precision highp float;
attribute vec4 hands,saturn,pear,seed;
uniform vec2 size;
uniform vec3 mouse;
uniform float time,dpr,stepMix,density,quiet;
uniform int current,destination;
varying vec3 tint;
varying float opacity;
const float PI=3.14159265;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 shape(int id,out vec3 color,out float brightness){
 float w=size.x,h=size.y;
 vec3 p;
 if(id==0){
  float scale=min(w*1.04,h*3.1);
  p=hands.xyz*scale;
  float side=sign(p.x);
  float gap=pow(.5+.5*cos(time*1.3+2.),3.)*scale*.019;
  p.x+=side*gap;
  p.y+=sin(time*1.05+hands.x*6.)*scale*.004;
  float hot=exp(-abs(p.x)*42./scale)*exp(-gap*.36);
  color=mix(vec3(.68,.82,1.),vec3(1.,.79,.47),hot+.16);
  brightness=hands.w*(1.+hot*2.)*mix(.32,1.,smoothstep(370.,1030.,w));
  if(seed.w<.004){
   float radius=pow(seed.z,2.)*.04*scale;
   p.xy=vec2(cos(seed.x*6.283+time),sin(seed.x*6.283+time))*radius;
   p.y+=sin(time*1.05)*scale*.004;
   color=vec3(1.,.62,.26);
   brightness=.34*exp(-gap*.42)*(1.-seed.z)*mix(.4,1.,smoothstep(370.,1030.,w));
  }
 }else if(id==1){
  float radius=min(w*.188,h*.285);
  p=saturn.xyz;
  if(saturn.w<0.){
   float a=saturn.x+time*.32/pow(saturn.y,1.5);
   p=vec3(cos(a)*saturn.y,saturn.z,sin(a)*saturn.y);
   p.yz=turn(.235+.075*sin(time*.45))*p.yz;
   float mask=step(0.,p.z)+step(p.z,-.00001)*smoothstep(.995,1.01,length(p.xy));
   brightness=mix(.43,1.,smoothstep(370.,950.,w))*abs(saturn.w)*mask*(1.-.86*step(.0,p.x)*smoothstep(-.65,.6,p.x)*step(.0,p.z)*smoothstep(-.4,.4,p.x+p.z*-.92)*step(p.x,1.45));
   color=vec3(1.,.84,.61);
  }else{
   float light=dot(p,normalize(vec3(-.84,.45,.32)));
   brightness=mix(.46,1.,smoothstep(370.,950.,w))*saturn.w*(.06+.94*smoothstep(-.14,.86,light)+.3*pow(1.-p.z,4.));
   brightness*=1.-.62*smoothstep(.22,.24,-p.y)*(1.-smoothstep(.37,.41,-p.y));
   color=mix(vec3(.48,.69,1.),vec3(1.,.92,.76),smoothstep(-.1,.55,light));
  }
  p.xy=turn(-.16+.06*sin(time*.34))*p.xy*radius;p.z*=radius;
 }else{
  p=pear.xyz;
  p.xz=turn(.2*sin(time*.74))*p.xz;
  p.xy=turn(.04*sin(time*.83))*p.xy*min(h*.655,w*1.04);
  color=mix(vec3(1.,.48,.14),vec3(1.,.89,.59),pear.w);
  brightness=.83*pear.w*(.78+.22*sin(pear.x*9.+time*1.6));
 }
 return p;
}
void main(){
 vec3 ca,cb;float la,lb;
 vec3 a=shape(current,ca,la),b=shape(destination,cb,lb);
 float s=min(size.x,size.y);
 float t=smoothstep(.0,1.,clamp((stepMix-seed.z*.24)/.76,0.,1.));
 float burst=sin(t*PI);
 vec3 p=mix(a,b,t);
 float theta=seed.x*6.28318+time*.55+3.*t;
 vec2 dir=vec2(cos(theta),sin(theta));
 p.xy+=dir*s*(burst*(.08+seed.y*.62));
 p.xy=turn(burst*(seed.w-.5)*1.8)*p.xy;
 p.xy+=dir*s*(.002+pow(seed.y,18.)*.047)*(.55+.45*sin(time*2.+seed.w*22.));
 p.y+=s*.009*sin(time*.93);
 p.xy+=size*vec2(.5,.474);
 vec2 delta=p.xy-mouse.xy;
 float range=clamp(s*.22,65.,165.);
 float influence=mouse.z*(1.-smoothstep(.0,range,length(delta)));
 p.xy+=influence*(delta/(length(delta)+1.)*.76+dir*(.2+seed.x*.65))*range;
 float star=step(.992,seed.w);
 float sat=mix(current==1?1.:0.,destination==1?1.:0.,t);
 float twinkle=.74+.26*sin(seed.z*90.+time*(1.4+seed.y*3.));
 float lum=mix(la,lb,t);
 tint=mix(ca,cb,t);
 float dotSize=clamp(s*density,.95,2.35);
 if(star>.5){
   p.xy=size*vec2(seed.x,seed.z)+vec2(8.*cos(time*.28+seed.x*50.),sin(time*.4+seed.z*90.)*12.);
   lum=(.12+sat*.74)*twinkle;
   tint=vec3(.8,.88,1.);
   dotSize=(.75+pow(seed.y,6.)*3.)*(.65+.65*sat);
 }
 opacity=lum*twinkle*(.65+seed.x*.62)*(.95-.32*burst+influence*.46);
 gl_PointSize=dotSize*dpr*(.7+seed.z*.65);
 gl_Position=vec4(p.xy/size*2.-1.,0.,1.);
}`
const fragment=`
precision mediump float;
varying vec3 tint;
varying float opacity;
void main(){
 vec2 d=gl_PointCoord*2.-1.;
 float a=max(0.,1.-dot(d,d))*opacity;
 gl_FragColor=vec4(tint*a,a);
}`
function renderer(data){
 if(!gl)return cpu(data)
 const program=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 for(const [name,arr] of Object.entries(data)){
  const loc=gl.getAttribLocation(program,name)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW)
  gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,0,0)
 }
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
 const u=Object.fromEntries(['size','mouse','time','dpr','stepMix','density','current','destination'].map(n=>[n,gl.getUniformLocation(program,n)]))
 return ()=>{
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT)
  gl.uniform2f(u.size,W,H);gl.uniform3f(u.mouse,pointer.x,pointer.y,pointer.force)
  gl.uniform1f(u.dpr,dpr);gl.uniform1f(u.time,time);gl.uniform1f(u.stepMix,transition)
  gl.uniform1f(u.density,Math.sqrt(156000/count)*.0031)
  gl.uniform1i(u.current,scene);gl.uniform1i(u.destination,next)
  gl.drawArrays(gl.POINTS,0,count)
 }
}
function cpu({hands,saturn,pear,seed}){
 const ctx=canvas.getContext('2d')
 const pts=[hands,saturn,pear]
 function pos(id,j){
  const arr=pts[id],x=arr[j],y=arr[j+1],b=arr[j+3]
  if(id===1){
   const r=Math.min(W*.188,H*.28)
   if(b<0){
    const t=x+time*.15,X=Math.cos(t)*y,Y=Math.sin(t)*y*.24
    return [X*r,(Y+X*.15)*r,Y<0&&X*X+Y*Y<1?0:-b]
   }
   return [x*r,(y+x*.15)*r,b*Math.max(.09,.5-x*.6-y*.35)]
  }
  const scale=id===0?Math.min(W,H*3):Math.min(H*.66,W)
  return [x*scale,-y*scale,b]
 }
 return ()=>{
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H)
  ctx.globalCompositeOperation='lighter'
  const t=transition*transition*(3-2*transition)
  ctx.fillStyle=(t<.5?scene:next)===2?'#ffcd79':'#cfe5ff'
  for(let j=0;j<32000*4;j+=4){
   const [x,y,a]=pos(scene,j),[X,Y,A]=transition?pos(next,j):[x,y,a]
   const v=seed[j]*tau+time,amp=Math.sin(Math.PI*t)*H*.42*seed[j+1]+seed[j+2]*2
   let px=W*.5+x+(X-x)*t+amp*Math.cos(v),py=H*.526+y+(Y-y)*t+amp*Math.sin(v)+4*Math.sin(time)
   const f=Math.max(0,1-Math.hypot(px-pointer.x,py-H+pointer.y)/90)*pointer.force
   px+=80*f*Math.cos(v);py+=80*f*Math.sin(v)
   if(j<900){px=seed[j]*W;py=seed[j+1]*H}
   ctx.globalAlpha=Math.min(1,(a+(A-a)*t)*(.6+.2*Math.sin(time+seed[j+3]*9)))
   ctx.fillRect(px,py,W<700?1.1:2,W<700?1.1:2)
  }
 }
}
async function run(){
 const textures=await Promise.all([raster('/contact-mains.webp',1350,900),raster('/poire.png',192,192)])
 const draw=renderer(samples(...textures))
 function resize(){
  W=canvas.clientWidth;H=canvas.clientHeight;dpr=Math.min(devicePixelRatio,2)
  canvas.width=W*dpr;canvas.height=H*dpr
 }
 resize();new ResizeObserver(resize).observe(canvas)
 let last=0
 function loop(now){
  const dt=Math.min(.09,(now-last)/1000);last=now
  if(!quiet)time+=dt
  pointer.force+=(pointer.target-pointer.force)*(1-Math.exp(-dt*9))
  if(transition){
   transition+=quiet?1:dt/2.5
   if(transition>=1){
    scene=next;transition=0;hold=0
    if(queued!==null){const n=queued;queued=null;change(n)}
   }
  }else if(!quiet&&(hold+=dt)>6.3)change((scene+1)%3)
  if(canvas.getBoundingClientRect().bottom>=0)draw()
  requestAnimationFrame(loop)
 }
 requestAnimationFrame(loop)
}
run().catch(error=>{console.error(error);canvas.style.background='center / contain no-repeat url(/contact-mains.webp)';canvas.style.mixBlendMode='screen'})
