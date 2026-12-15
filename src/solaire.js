import {start} from './lecture.js';
let progress=0;
function render(){
 progress=scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight);
 document.querySelector('h1').style.opacity=Math.max(0,1-progress*6);
 document.querySelector('.intro').style.transform='scale('+(1+.15*Math.min(progress*3,1))+')';
}
addEventListener('scroll',render);render();

const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),layer=document.createElement('canvas'),lc=layer.getContext('2d'),mask=document.createElement('canvas'),mc=mask.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let visible=window.top===window,paused=reduce,w=1,h=1,dpr=1,time=reduce?2:0,last=0,manualUntil=0,tears=[],lastTear=null,pointer=null;

function img(url){const i=new Image();i.src=url;return i}
const sky=img('/solaire/ciel.webp'),portrait=img('/solaire/portrait.webp'),hand=img('/solaire/main.webp');
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
function resize(){w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5);for(const c of [canvas,layer,mask]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}for(const c of [ctx,lc,mc])c.setTransform(dpr,0,0,dpr,0,0)}
function cover(c,i,zoom=1,dx=0,dy=0){if(!i.complete||!i.naturalWidth)return;const s=Math.max(w/i.naturalWidth,h/i.naturalHeight)*zoom,iw=i.naturalWidth*s,ih=i.naturalHeight*s;c.drawImage(i,(w-iw)/2+dx,(h-ih)/2+dy,iw,ih)}
function path(c,x,y,r,seed,sx=1){if(r<1)return;c.beginPath();for(let i=0;i<=100;i++){const a=i/100*Math.PI*2,n=1+.09*Math.sin(a*7+seed)+.065*Math.sin(a*19-seed*2)+.035*Math.sin(a*43+seed*3);const px=x+Math.cos(a)*r*n*sx,py=y+Math.sin(a)*r*n;i===0?c.moveTo(px,py):c.lineTo(px,py)}c.closePath();c.fill()}
function add(x,y,large=false){const scale=Math.min(w,h);if(!large&&lastTear&&Math.hypot(x-lastTear.x,y-lastTear.y)<scale*.055)return;lastTear={x,y};tears.push({x,y,born:time,life:large?4.2:2.8,r:scale*(large?.19:.115),seed:Math.random()*9});if(tears.length>18)tears.shift()}
function move(e){const r=canvas.getBoundingClientRect();pointer={x:e.clientX-r.left,y:e.clientY-r.top};manualUntil=time+3.3;add(pointer.x,pointer.y)}
canvas.addEventListener('pointermove',move,{passive:true});canvas.addEventListener('pointerdown',e=>{move(e);add(pointer.x,pointer.y,true)},{passive:true});canvas.addEventListener('pointerleave',()=>{pointer=null;lastTear=null});canvas.addEventListener('pointerup',()=>{if(matchMedia('(pointer:coarse)').matches)pointer=null});canvas.addEventListener('pointercancel',()=>pointer=null);
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent&&e.data?.type==='elosia-visible')visible=!!e.data.visible});
window.addEventListener('resize',resize);resize();
function draw(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;if(visible&&!document.hidden&&progress<.39){if(!paused&&sky.naturalWidth&&portrait.naturalWidth)time+=dt;
const scale=Math.min(w,h),cx=w*.5,cy=h*.45,opening=smooth(.2,2,time),radius=(scale*(w<480?.34:.32)+smooth(.02,.31,progress)*Math.hypot(w,h))*opening;
if(!paused&&time>manualUntil&&time>2){const a=time*.82;add(cx+Math.sin(a)*w*.29,cy+Math.cos(a*1.3)*h*.22)}
tears=tears.filter(t=>time-t.born<t.life);
ctx.fillStyle='#775a3b';ctx.fillRect(0,0,w,h);cover(ctx,portrait,1.1,pointer?(cx-pointer.x)*.02:0,0);
lc.globalCompositeOperation='source-over';lc.clearRect(0,0,w,h);lc.fillStyle='#79b3de';lc.fillRect(0,0,w,h);cover(lc,sky,1.06,Math.sin(time*.06)*w*.012,0);
mc.globalCompositeOperation='source-over';mc.clearRect(0,0,w,h);mc.fillStyle='#fff';path(mc,cx,cy,radius,2,.86);
for(const t of tears){const age=(time-t.born)/t.life;const r=t.r*smooth(0,.08,age)*(1-smooth(.4,1,age));path(mc,t.x,t.y,r,t.seed)}
if(pointer)path(mc,pointer.x,pointer.y,scale*.075,4);
lc.save();lc.shadowColor='rgba(20,12,8,.75)';lc.shadowBlur=scale*.026;lc.shadowOffsetY=3;lc.drawImage(mask,0,0,w,h);lc.restore();
lc.globalCompositeOperation='destination-out';lc.drawImage(mask,0,0,w,h);lc.globalCompositeOperation='source-over';
// Fine off-white rim follows each torn opening.
lc.save();lc.globalCompositeOperation='source-atop';lc.shadowColor='#faf5e8';lc.shadowBlur=2;lc.shadowOffsetY=-2;lc.drawImage(mask,0,0,w,h);lc.restore();
ctx.drawImage(layer,0,0,w,h);
if(progress<.23&&hand.complete&&hand.naturalWidth&&opening>.55){const size=scale*.49;ctx.save();ctx.globalAlpha=smooth(.55,1,opening)*(1-smooth(.02,.23,progress));ctx.shadowColor='#26190d99';ctx.shadowBlur=9;ctx.shadowOffsetY=6;ctx.drawImage(hand,cx-size*.42,cy+radius*.12,size,size);ctx.restore()}
}requestAnimationFrame(draw)}
requestAnimationFrame(draw);
start();
const lens=document.querySelector('.lens');
lens.onpointermove=e=>{const r=lens.getBoundingClientRect();lens.style.objectPosition=((e.clientX-r.left)/r.width*100)+'% 50%'};
lens.onclick=()=>lens.classList.toggle('zoom');
document.querySelector('.return').onclick=()=>scrollTo({top:0,behavior:reduce?'instant':'smooth'});
