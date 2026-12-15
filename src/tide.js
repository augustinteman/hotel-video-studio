import {start} from './lecture.js'
const $=s=>document.querySelector(s),cl=x=>Math.min(1,Math.max(0,x)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)},reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const story=$('#story'),line=$('.line'),film=$('video'),sky=$('#sky'),cam=$('#cam'),head=$('header'),process=$('#process'),plane=$('#plane'),dialog=$('dialog');
let visible=parent===window,t=reduce?6:0,last=0,raf=0;
function sprite(el,name,[x,y,r,b]){el.style.backgroundImage='url(/api/tide?media='+name+')';el.style.backgroundSize=100/(r-x)+'% '+100/(b-y)+'%';el.style.backgroundPosition=100*x/(1-r+x)+'% '+100*y/(1-b+y)+'%'}
sprite(plane,'art',[.594,.613,.891,.816]);sprite(cam,'cam',[.148,.141,.879,.809]);
document.querySelectorAll('u').forEach((el,i)=>{const box=[[.109,.121,.430,.422],[.625,.152,.863,.395],[.094,.656,.418,.793]][i];sprite(el,'small',box);el.style.height=(box[3]-box[1])/(box[2]-box[0])+'em'});
const cards='b3 a1 a2 a3 b0 b1 c1 c0 b2 a0 c2 c3'.split(' ').map(([grid,num],i)=>{
 const el=document.createElement('button');el.className='card';el.ariaLabel='Agrandir : '+['Aube','Coquillage','Port','Plage','Phare rose','Écume','Voilier','Sable','Surfeur','Crépuscule','Haute mer','Rivage'][i];el.style.backgroundImage='url(/api/tide?media='+grid+')';el.style.backgroundPosition=(num%2*100)+'% '+(num>1?100:0)+'%';$('#cards').append(el);
 el.onclick=()=>{const p=$('#print');p.style.backgroundImage=el.style.backgroundImage;p.style.backgroundPosition=el.style.backgroundPosition;dialog.showModal()};return el});
dialog.onclick=()=>dialog.close();
const icons=['00100 00100 01110 11111 01110','00100 01110 11111 00100 11111','00010 00101 01000 11101 01110','00100 10101 11111 01110 00100','01110 10001 10101 01110 00100','01110 11111 01110 01010 11011','00100 01110 00100 10101 01110'].map((pat,i)=>{let c=document.createElement('canvas');c.width=c.height=7;let ctx=c.getContext('2d');pat.split(' ').forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1'){ctx.fillStyle=y===2?['#df9473','#6198af','#73a3b8'][i%3]:'#1f2430';ctx.fillRect(x+1,y+1,1,1)}}));$('#icons').append(c);return c});
function letters(el,txt){el.textContent='';return [...txt].map(c=>{let s=document.createElement('span');s.textContent=c;el.append(s);return s})}
const title=['Au','rythme','des','marées'].flatMap((word,i)=>{const el=document.createElement('span');if(i)$('h1').append(' ');$('h1').append(el);return letters(el,word)});
const words=[...line.children].map(el=>({el,chars:el.matches('b,em')?letters(el,el.textContent):[]}));
const length=()=>story.offsetHeight-innerHeight;
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>scrollTo({top:+b.dataset.go===1?story.offsetTop+story.offsetHeight:length()*b.dataset.go,behavior:reduce?'instant':'smooth'}));
function draw(now){
 raf=0;if(!visible||document.hidden)return;
 if(last)t+=Math.min(.1,(now-last)/1000);last=now;
 const w=innerWidth,h=innerHeight,m=w<820&&w<h*1.1,p=cl(scrollY/length()),u=cl((scrollY-story.offsetHeight)/($('#manifesto').offsetHeight-h)),cw=m?Math.min(w*.3,h*.2):Math.min(w/1440,h/780)*218;
 document.body.classList.toggle('dark',p>.955);
 head.style.opacity=1-sm(.008,.045,p);
 title.forEach((s,i)=>{const a=sm(2+i*.129,2.7+i*.129,t);s.style.opacity=a;s.style.transform='translateY('+(1-a)*.45+'em)'});
 icons.forEach((s,i)=>{const a=sm(1.24+i*.07,1.57+i*.07,t)*(1-sm(1.93+i*.35,2.33+i*.35,t));s.style.opacity=a;s.style.transform='scale('+a+')'});
 let flight=cl((t-.33)/.94);plane.style.left=mix(-.08,m?.145:.265,flight)*w+Math.sin(flight*Math.PI*2)*w*.065+'px';plane.style.top=(.72-.33*flight-.14*Math.sin(flight*4.5)*Math.sin(flight*Math.PI))*h+'px';plane.style.opacity=1-sm(1.19,1.36,t);
 const sc=m?[[.06,.6,-20],[.45,.66,12],[.94,.6,16],[.22,.93,-14],[.72,.96,9],[.5,1.3,0]]:[[.08,.46,-20],[.2,.86,-12],[.8,.84,14],[.38,1.04,-8],[.92,.42,16],[.62,1.04,9]];
 const arc=(r,slot,base)=>{let a=slot*2*Math.asin(1.05*cw/(2*r));return [w*.5+r*Math.sin(a),base*h+r*(1-Math.cos(a)),a*180/Math.PI]};
 const blend=(a,b,q)=>a.map((x,j)=>mix(x,b[j],q));
 cards.forEach((el,i)=>{
 const delay=reduce?0:i%6*.002,fan=arc(w*(m?1.35:.868),i-2.5,.84),scatter=sc[i]||[.5,1.45,0],pile=[w*.5,h*.75,(i-5)*2],wheel=arc(w*(m?1.2:.625),((i-3*sm(.41,.57,p)+12)%12)-5.5,m?.75:.79);
 let pose=blend(fan,[scatter[0]*w,scatter[1]*h,scatter[2]],sm(.004+delay,.085,p));pose=blend(pose,pile,sm(.16+delay,.28,p));pose=blend(pose,wheel,sm(.31+delay,.41,p));
 const enter=reduce?1:sm(i*.09,.95+i*.09,t);el.style.width=cw+'px';el.style.height=cw*1.32+'px';el.style.transform='translate3d('+(pose[0]-cw/2)+'px,'+(pose[1]-cw*.66+(1-enter)*h*.5)+'px,0) rotate('+pose[2]+'deg)';el.style.opacity=i<6?enter:sm(.16,.27,p);el.inert=p>.63||pose[1]>h+cw||pose[0]<-cw*.45||pose[0]>w+cw*.45||i>=6&&p<.2;
 });
 process.style.opacity=sm(.05,.075,p)*(1-sm(.6,.69,p));process.inert=p<.055||p>.63;
 const grow=sm(.62,.74,p),zoom=cl((p-.88)/.09)**1.6;
 sky.style.clipPath='inset('+((1-grow)*50)+'% '+((1-grow)*50)+'% round '+(1-grow)*30+'px)';cam.style.transform='translate(-50%,-50%) perspective(900px) rotateY('+mix(-10,10,sm(.74,.88,p))+'deg) scale('+(1+28*zoom*zoom)+')';
 $('#black').style.opacity=sm(.45,.85,zoom);
 if(!reduce&&p>.56&&p<.97){if(!film.src){film.src='/api/tide?media=film';film.playbackRate=.6}if(film.paused&&!film.error)film.play().catch(()=>{})}else film.pause();
 const offset=w*.11-u*(line.scrollWidth-w*.78);line.style.transform='translate('+offset+'px,-50%)';
 if(p>=.98)for(const {el,chars} of words){const d=w-offset-el.offsetLeft;if(chars.length)chars.forEach((c,j)=>{let f=reduce?1:sm(0,w*.16,d-c.offsetLeft+el.offsetLeft);c.style.transform='translateY('+(-1+f)+'em)';c.style.opacity=f});else if(!reduce){const a=sm(0,w*.22,d);el.style.transform='rotate(-8deg) scale('+(a+.18*Math.sin(a*Math.PI))+')'}}
 if(t<5.4)wake()
}
function wake(){if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(draw)}
for(const ev of ['resize','scroll','pageshow'])addEventListener(ev,wake);
function refresh(){last=0;if(!visible||document.hidden)film.pause();else wake()}
document.addEventListener('visibilitychange',refresh);addEventListener('message',e=>{if(e.source===parent&&e.origin===location.origin&&e.data?.type==='elosia-visible'){visible=e.data.visible;refresh()}});
document.fonts.ready.then(wake);start();wake()
