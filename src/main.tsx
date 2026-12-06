
const stage=document.getElementById('tideStage');
const canvas=document.getElementById('tideCanvas');
const pause=document.getElementById('tidePause');
if(stage&&canvas){
 const ctx=canvas.getContext('2d',{alpha:true});
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 let reduced=media.matches,paused=reduced,visible=true,frame=0,last=0,t=0,w=1,h=1,dpr=1,mx=0,my=0,tx=0,ty=0;
 const TAU=Math.PI*2;
 function resize(){const r=stage.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);dpr=Math.min(devicePixelRatio||1,1.8);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);draw();}
 function draw(){
  if(!ctx)return;
  ctx.clearRect(0,0,w,h);
  const cx=w*.50+mx*w*.045,cy=h*.47+my*h*.045;
  const scale=Math.min(w*.43,h*.40), count=w<500?38:62, steps=w<500?124:180;
  const rot=.34+Math.sin(t*.21)*.17+mx*.26;
  const cr=Math.cos(rot),sr=Math.sin(rot);
  const drift=.22*Math.sin(t*.39);
  // A continuous woven light field. Each filament is generated mathematically.
  function point(u,v){
    const a=TAU*u,phase=v*TAU;
    const r=1+.19*Math.sin(3*a+phase+t*.72)+.10*Math.cos(5*a-phase-t*.52);
    const x=(r*Math.cos(a)+.21*Math.cos(2*a+phase+t*.42))*(.82+.14*Math.cos(phase));
    const y=(r*Math.sin(a)*.67+.27*Math.sin(2*a-phase-t*.44))*(.88+.12*Math.sin(phase));
    const z=.5+.5*Math.sin(2*a+phase+t*.51);
    return [cx+scale*(x*cr-y*sr+drift+mx*.06*Math.sin(a)),cy+scale*(x*sr+y*cr+my*.10*Math.cos(a)),z];
  }
  ctx.globalCompositeOperation='screen';
  for(let i=0;i<count;i++){
    const v=i/(count-1), glow=.5+.5*Math.sin(v*TAU+t*.38);
    ctx.beginPath();
    for(let k=0;k<=steps;k++){const p=point(k/steps,v);if(k===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);}
    ctx.lineWidth=i%8===0?1.55:.68;
    ctx.strokeStyle=i%11===0?'rgba(246,219,185,'+(.35+glow*.23)+')':'rgba(208,238,255,'+(.14+glow*.28)+')';
    ctx.stroke();
  }
  for(let j=0;j<20;j++){const v=(j*0.173)%1,u=(t*.062+j*.173)%1,p=point(u,v);ctx.beginPath();ctx.fillStyle=j%4===0?'rgba(255,230,197,.9)':'rgba(234,249,255,.82)';ctx.arc(p[0],p[1],j%4===0?2.1:1.3,0,TAU);ctx.fill();}
  ctx.globalCompositeOperation='source-over';
 }
 function loop(now){frame=0;if(!visible||document.hidden||paused)return;const dt=last?Math.min(.045,(now-last)/1000):0;last=now;t+=dt;mx+=(tx-mx)*.055;my+=(ty-my)*.055;draw();frame=requestAnimationFrame(loop);}
 function start(){if(!frame&&!paused&&visible&&!document.hidden){last=0;frame=requestAnimationFrame(loop)}}
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=0}
 function state(){pause.textContent=paused?'▶':'Ⅱ';pause.setAttribute('aria-pressed',String(paused));pause.setAttribute('aria-label',paused?'Reprendre l’animation':'Mettre l’animation en pause');stage.dataset.paused=String(paused);if(paused){stop();draw()}else start()}
 if(ctx){
  stage.classList.add('tide-ready');resize();
  const ro=new ResizeObserver(resize);ro.observe(stage);
  const io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)start();else stop()});io.observe(stage);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else start()});
  stage.addEventListener('pointermove',e=>{const r=stage.getBoundingClientRect();tx=(e.clientX-r.left)/r.width*2-1;ty=(e.clientY-r.top)/r.height*2-1},{passive:true});
  stage.addEventListener('pointerleave',()=>{tx=ty=0});
  stage.addEventListener('pointerup',e=>{if(e.pointerType==='touch')tx=ty=0});
  pause.addEventListener('click',()=>{paused=!paused;state()});
  media.addEventListener?.('change',()=>{reduced=media.matches;paused=reduced;state()});
  state();
 }else pause.hidden=true;
}
