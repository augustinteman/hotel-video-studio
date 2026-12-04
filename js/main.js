'use strict';
/* Maison Elosia — chrome-film art direction. No playback; scroll scrubs cached stills. */
(() => {
  const track=document.getElementById('keel-track');
  const stage=document.getElementById('keel-stage');
  const canvas=document.getElementById('keel-canvas');
  const work=document.getElementById('keel-work');
  if(!track||!stage||!canvas||!work)return;
  const ctx=canvas.getContext('2d',{alpha:true,desynchronized:true});
  if(!ctx)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small=innerWidth<760;
  const lightWidth=small?640:960;
  const sharpenWidth=(small||Math.max(innerWidth,innerHeight*16/9)*Math.min(devicePixelRatio||1,2)<1300)?1280:1920;
  canvas.width=sharpenWidth;
  canvas.height=Math.round(sharpenWidth*1080/1932);
  const N=181;
  const light=new Array(N);
  const loading=new Set();
  const queued=new Set();
  const failed=new Set();
  const sharp=new Map();
  const sharpRequests=new Set();
  const sharpMax=24;
  const queue=[];
  let active=0,shown=0,target=0,previous=performance.now(),lastDraw=-1;
  let stillIndex=-1,stillSince=performance.now(),stillBlend=0,sharpVisible=null;
  let currentLabel='',lastWorkFraction=-1;
  let paintRevision=0,lastPaintRevision=-1;
  const sharpFailed=new Set();
  const opening=document.querySelector('[data-keel-show="opening"]');
  const standard=document.querySelector('[data-keel-show="standard"]');
  const firstCloud=document.querySelector('.keel-first-cloud');
  const clouds=[...document.querySelectorAll('.keel-chrome-cloud')];
  const cards=[...document.querySelectorAll('.keel-item')];
  const indexLinks=[...document.querySelectorAll('.keel-index a')];
  const indexLabel=document.querySelector('.keel-index-label');
  const workPct=document.querySelector('.keel-work-progress');
  const cue=document.querySelector('.keel-scroll-cue');
  const skyImage='https://res.cloudinary.com/ce2yatay/image/upload/keel/cloud.webp';
  const base='https://res.cloudinary.com/ce2yatay/video/upload/';
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  const url=(index,quality)=>{
    const t=Math.max(0,(index-.5)/12).toFixed(3);
    return base+'so_'+t+',w_'+(quality==='light'?lightWidth:sharpenWidth)+',q_'+(quality==='light'?40:80)+'/keel/film.webp';
  };
  // Frames start at the beginning, then cover the entire timeline coarse-to-fine.
  function enqueue(i){if(i<0||i>=N||queued.has(i))return;queued.add(i);queue.push(i)}
  enqueue(0);enqueue(180);
  for(const step of [32,16,8,4,2,1])for(let i=0;i<N;i+=step)enqueue(i);
  for(let i=0;i<N;i++)enqueue(i);
  function pump(){
    while(active<8 && queue.length){
      const i=queue.shift();
      if(light[i]||loading.has(i))continue;
      active++;loading.add(i);
      const img=new Image();
      img.onload=()=>{light[i]=img;paintRevision++;loading.delete(i);active--;pump()};
      img.onerror=()=>{failed.add(i);loading.delete(i);active--;pump()};
      img.decoding='async';img.src=url(i,'light');
    }
  }
  pump();
  function requestSharp(i){
    if(sharp.has(i)||sharpRequests.has(i)||sharpFailed.has(i))return;
    sharpRequests.add(i);
    const img=new Image();
    img.onload=()=>{
      sharpRequests.delete(i);sharp.set(i,img);paintRevision++;
      if(sharp.size>sharpMax){const oldest=sharp.keys().next().value;sharp.delete(oldest)}
      if(stillIndex===i){sharpVisible=i;stillBlend=reduce?1:0}
    };
    img.onerror=()=>{sharpRequests.delete(i);sharpFailed.add(i)};
    img.decoding='async';img.src=url(i,'sharp');
  }
  // Draw cropped to stage aspect; on tall screens prefer framing the statue near 72% x.
  function drawCover(img,xBias){
    if(!img?.naturalWidth)return;
    const iw=img.naturalWidth,ih=img.naturalHeight,cw=canvas.width,ch=canvas.height;
    const fit=Math.max(cw/iw,ch/ih),sw=cw/fit,sh=ch/fit;
    const sx=(iw-sw)*xBias,sy=(ih-sh)*.5;
    ctx.drawImage(img,sx,sy,sw,sh,0,0,cw,ch);
  }
  function nearestFrame(n){
    for(let d=0;d<N;d++){const lo=Math.floor(n)-d,hi=Math.ceil(n)+d;
      if(lo>=0&&light[lo])return light[lo];
      if(hi<N&&light[hi])return light[hi];}
    return null;
  }
  function drawFilm(f,d,dt){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const atRest=Math.abs(target-shown)<.0003;
    const exact=(atRest?Math.round(clamp(f)*180):clamp(f)*180),lo=Math.floor(exact),hi=Math.min(180,lo+1),blend=exact-lo;
    const bias=.72-.22*smooth(0,.3,f);
    const a=light[lo]||nearestFrame(exact);
    if(a)drawCover(a,bias);
    if(!reduce&&light[lo]&&light[hi]&&lo!==hi&&blend>0){
      ctx.globalAlpha=blend;drawCover(light[hi],bias);ctx.globalAlpha=1;
    }
    const index=Math.round(exact);
    if(!atRest||index!==stillIndex){stillIndex=index;stillSince=performance.now();sharpVisible=null;stillBlend=0;}
    else if(performance.now()-stillSince>140 && light[index])requestSharp(index);
    if(sharp.has(index)&&sharpVisible===index){
      stillBlend=reduce?1:Math.min(1,stillBlend+dt/.3);
      ctx.globalAlpha=stillBlend;drawCover(sharp.get(index),bias);ctx.globalAlpha=1;
    }
    if(d>0){
      const cols=150,sz=canvas.width/cols,rows=Math.ceil(canvas.height/sz),cx=.5,cy=.46;
      // Stable deterministic hash; the same cell vanishes at the same progress in both directions.
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const xx=(x+.5)/cols,yy=(y+.5)/rows;
        const distance=Math.min(1,Math.sqrt(Math.pow((xx-cx)/.63,2)+Math.pow((yy-cy)/.57,2)));
        const hash=((Math.sin(x*127.1+y*311.7)*43758.5453)%1+1)%1;
        const gone=.62*distance+.38*hash;
        if(d*1.12>gone){
          ctx.clearRect(x*sz,y*sz,sz+1,sz+1);
          const age=d*1.12-gone;
          if(age<.07&&hash>.48){
            const dx=(xx-cx)*age*canvas.width*.6,dy=(yy-cy)*age*canvas.height*.8;
            ctx.fillStyle=hash>.82?'#f8fbff':hash>.68?'#99baf1':'#163f83';
            ctx.fillRect(x*sz+dx,y*sz+dy,sz*.3,sz*.3);
          }
        }
      }
    }
  }
  function visibility(el,opacity){
    if(!el)return;
    el.style.opacity=opacity.toFixed(3);
    el.style.transform=reduce?'none':'translateY('+((1-opacity)*20).toFixed(1)+'px)';
    el.style.filter=reduce?'none':'blur('+((1-opacity)*10).toFixed(1)+'px)';
    el.style.visibility=opacity<.005?'hidden':'visible';
  }
  function updateCopy(f,d){
    const first=1-smooth(.065,.105,f);
    const second=smooth(.5,.55,f)*(1-smooth(.765,.8,f));
    visibility(opening,first*(1-d));
    visibility(standard,second*(1-d));
    if(firstCloud){
      const a=smooth(.4,.85,d);
      firstCloud.style.opacity=String(a);
      firstCloud.style.transform='translate(-50%,-50%) scale('+(0.78+.22*a)+')';
    }
    const label=work.getBoundingClientRect().top<innerHeight*.5?'THE WORK':f>=.82?'THE SHARE':f>=.30?'THE STANDARD':'';
    if(label!==currentLabel){currentLabel=label;if(indexLabel)indexLabel.textContent=label;}
    const activeTick=label==='THE WORK'?3:label==='THE SHARE'?2:label==='THE STANDARD'?1:0;
    indexLinks.forEach((a,i)=>{a.classList.toggle('current',i===activeTick);if(i===activeTick)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
    if(cue)cue.style.opacity=String(1-smooth(.7,.93,shown));
  }
  function updateWork(t,now){
    const rect=work.getBoundingClientRect();
    const within=rect.top<innerHeight&&rect.bottom>0;
    const progress=clamp((innerHeight-rect.top)/(Math.max(1,rect.height)));
    if(workPct){workPct.classList.toggle('show',within);if(within&&Math.round(progress*100)!==lastWorkFraction){lastWorkFraction=Math.round(progress*100);workPct.textContent=lastWorkFraction+'%';}}
    if(!within)return;
    cards.forEach(card=>{const r=card.getBoundingClientRect();card.classList.toggle('visible',r.top<innerHeight*.84&&r.bottom>0)});
    clouds.forEach((cloud,i)=>{
      if(reduce){cloud.style.transform=i%2?'scaleX(-1)':'none';return;}
      const rates=[-.1,.08,.14,-.07,.24,.05];
      const drift=(rates[i%rates.length])*Math.max(0,-rect.top);
      const bob=Math.sin(now*.00032+i*2)*8;
      cloud.style.transform='translate3d(0,'+(drift+bob).toFixed(1)+'px,0)'+(i%2?' scaleX(-1)':'');
    });
  }
  function frame(now){
    const dt=Math.min(.05,Math.max(0,(now-previous)/1000));previous=now;
    const rect=track.getBoundingClientRect();
    target=clamp(-rect.top/Math.max(1,track.offsetHeight-innerHeight));
    shown=reduce?target:shown+(target-shown)*(1-Math.exp(-dt*7));
    const film=clamp(shown/.9),d=clamp((shown-.9)/.1);
    // The sharp image is requested after a stationary hold, even if the light canvas hasn't moved.
    if(rect.bottom>0&&rect.top<innerHeight){
      const targetIndex=Math.round(film*180);
      if(Math.abs(target-shown)<.0003&&targetIndex===stillIndex&&performance.now()-stillSince>140&&light[targetIndex]){
        requestSharp(targetIndex);
      }
      const drawing=Math.round(film*180*1000)/1000+d*1000+stillBlend;
      const sharpening=sharpVisible===stillIndex&&stillBlend<1;
      if(Math.abs(drawing-lastDraw)>.00001||paintRevision!==lastPaintRevision||Math.abs(target-shown)>.00001||sharpening){
        canvas.style.objectPosition=(72-22*smooth(0,.3,film)).toFixed(2)+'% center';
        drawFilm(film,d,dt);lastDraw=drawing;lastPaintRevision=paintRevision;
      }
    }
    updateCopy(film,d);
    updateWork(shown,now);
    requestAnimationFrame(frame);
  }
  // Ruler: 100px ticks, each third one is longer.
  const ruler=document.querySelector('.keel-ruler-ticks');
  if(ruler){
    function drawTicks(){
      ruler.replaceChildren();
      for(let y=300;y<work.offsetHeight;y+=300){
        const line=document.createElement('i');line.style.top=y+'px';ruler.appendChild(line);
      }
    }
    drawTicks();addEventListener('resize',drawTicks,{passive:true});
  }
  indexLinks.forEach((link,i)=>link.addEventListener('click',event=>{
    event.preventDefault();
    const trackTop=window.scrollY+track.getBoundingClientRect().top;
    const distance=track.offsetHeight-innerHeight;
    const destination=i===3?window.scrollY+work.getBoundingClientRect().top:trackTop+distance*([0,.27,.738][i]||0);
    window.scrollTo({top:destination,behavior:reduce?'instant':'smooth'});
  }));
  requestAnimationFrame(frame);
})();


/* Keep Studio Elosia's established enquiry workflow unchanged. */
const contactForm=document.querySelector('#contactForm');
if(contactForm){
  contactForm.addEventListener('submit',async function(e){
    e.preventDefault();
    const form=e.currentTarget;
    if(!form.reportValidity())return;
    const button=form.querySelector('button[type="submit"]');
    const note=document.querySelector('#formNote');
    if(button){button.disabled=true;button.style.opacity='.6';}
    if(note)note.textContent='Envoi de votre demande en cours…';
    try{
      const response=await fetch(form.action,{
        method:'POST',
        body:new FormData(form),
        headers:{Accept:'application/json'}
      });
      const result=await response.json();
      if(!response.ok||result.success===false||result.success==='false')throw Error('Échec de transmission');
      if(note){note.textContent='Demande transmise ✓ Merci ! Nous vous recontacterons dès que possible.';note.style.color='#9bb8ce';}
      form.reset();
    }catch(error){
      if(note){note.textContent='Impossible de confirmer l’envoi. Réessayez ou écrivez à augustinteman@gmail.com.';note.style.color='#ffd0c6';}
    }finally{
      if(button){button.disabled=false;button.style.opacity='';}
    }
  });
}
