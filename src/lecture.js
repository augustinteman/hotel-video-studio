import './lecture.css';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let visible=window===parent,playing=!reduced,last=0,frame=0,started=false,t=0;
let inView=true;
if(document.querySelector('#gl')&&window!==parent&&'IntersectionObserver' in window){
 inView=false;
 new IntersectionObserver(([entry])=>{
  inView=entry.intersectionRatio>=.6;
  if(inView)wake()
 },{threshold:[0,.6]}).observe(document.querySelector('#gl'))
}
const btn=document.createElement('button');btn.className='lecture';document.body.append(btn);
const max=()=>document.documentElement.scrollHeight-innerHeight;
function label(){btn.textContent=playing?'Ⅱ  Pause':scrollY>=max()-2?'↻  Revoir':'▶︎  Lecture auto';btn.setAttribute('aria-label',playing?'Suspendre le défilement automatique':'Lancer le défilement automatique')}
function stop(){playing=false;label();cancelAnimationFrame(frame);frame=0}
function run(now){
 frame=0;if(!visible||!inView||!playing||document.hidden||!started)return;
 const dt=last?Math.min(.15,(now-last)/1000):0;last=now;t+=dt;
 const [hold,duration]=document.body.dataset.tour.split(',').map(Number);
 if(t>hold){const p=Math.min(1,(t-hold)/duration);scrollTo(0,p*max());if(p>=1)return stop()}
 frame=requestAnimationFrame(run)
}
function wake(){last=0;if(!frame&&inView&&started&&visible&&playing&&!document.hidden)frame=requestAnimationFrame(run)}
btn.onclick=()=>{if(playing)return stop();const [hold,duration]=document.body.dataset.tour.split(',').map(Number);if(scrollY>=max()-2)scrollTo(0,0);t=scrollY?hold+duration*scrollY/max():0;playing=true;label();wake()};
for(const ev of ['pointerdown','wheel','touchstart','keydown'])addEventListener(ev,e=>{if((ev!=='wheel'&&btn.contains(e.target))||ev==='keydown'&&!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','PageDown','PageUp','Home','End',' '].includes(e.key))return;stop()},{passive:true,capture:true});
addEventListener('click',e=>{if(e.target.closest('button,a')&&!btn.contains(e.target))stop()},true);
addEventListener('scroll',()=>{if(!playing)label()},{passive:true});
addEventListener('message',e=>{if(e.source===parent&&e.origin===location.origin&&e.data?.type==='elosia-visible'){visible=e.data.visible;wake()}});
document.addEventListener('visibilitychange',wake);
export function start(){started=true;label();wake();if(window!==parent)parent.postMessage({type:'elosia-demo-ready'},location.origin)}
label();
