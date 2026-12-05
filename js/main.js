'use strict';
/* Studio Elosia — scroll-driven chrome film, progressive loading, gentle interpolation. */
(() => {
  const track=document.getElementById('keel-track');
  const stage=document.getElementById('keel-stage');
  const canvas=document.getElementById('keel-canvas');
  const work=document.getElementById('work');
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
  // Prioritize the frames around the visitor's current scroll position.
  // This avoids waiting for the entire film to download after a fast scroll.
  let lastPriorityIndex=-1;
  function prioritizeFrame(index){
    const focus=Math.max(0,Math.min(N-1,Math.round(index)));
    if(focus===lastPriorityIndex)return;
    lastPriorityIndex=focus;
    const preferred=[focus,focus+1,focus+2,focus+3,focus+4,focus-1,focus-2,focus+6,focus+8,focus+12,focus-4];
    for(let k=preferred.length-1;k>=0;k--){
      const i=preferred[k];
      if(i<0||i>=N||light[i]||loading.has(i)||failed.has(i))continue;
      const pos=queue.indexOf(i);
      if(pos>=0)queue.splice(pos,1);
      else queued.add(i);
      queue.unshift(i);
    }
    pump();
  }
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
  // Select the nearest decoded pair, not only the exact indices. During
  // progressive loading this prevents abrupt freezes at unloaded frames.
  function surroundingFrames(position){
    const lower=Math.floor(position),upper=Math.ceil(position);
    let lo=-1,hi=-1;
    for(let i=lower;i>=0;i--)if(light[i]){lo=i;break}
    for(let i=upper;i<N;i++)if(light[i]){hi=i;break}
    return {lo,hi};
  }
    function nearestFrame(n){
    for(let d=0;d<N;d++){const lo=Math.floor(n)-d,hi=Math.ceil(n)+d;
      if(lo>=0&&light[lo])return light[lo];
      if(hi<N&&light[hi])return light[hi];}
    return null;
  }
  const dissolveSize=canvas.width/150;
  const dissolveCells=[];
  for(let y=0;y<Math.ceil(canvas.height/dissolveSize);y++){
    for(let x=0;x<150;x++){
      const xx=(x+.5)/150,yy=(y+.5)/Math.ceil(canvas.height/dissolveSize);
      const distance=Math.min(1,Math.hypot((xx-.5)/.63,(yy-.46)/.57));
      const hash=((Math.sin(x*127.1+y*311.7)*43758.5453)%1+1)%1;
      dissolveCells.push({
        x:x*dissolveSize,y:y*dissolveSize,
        gone:.62*distance+.38*hash,hash,
        dx:(xx-.5)*canvas.width*.6,
        dy:(yy-.46)*canvas.height*.8,
        color:hash>.82?'#f8fbff':hash>.68?'#99baf1':'#163f83'
      });
    }
  }
    function drawFilm(f,d,dt){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const atRest=!autoPlaying&&Math.abs(target-shown)<.0003;
    const exact=(atRest?Math.round(clamp(f)*180):clamp(f)*180),lo=Math.floor(exact),hi=Math.min(180,lo+1),blend=exact-lo;
    const bias=.72-.22*smooth(0,.3,f);
    const around=surroundingFrames(exact);
    const low=around.lo>=0?light[around.lo]:null;
    const high=around.hi>=0?light[around.hi]:null;
    if(low)drawCover(low,bias);
    else if(high)drawCover(high,bias);
    if(!reduce&&low&&high&&around.hi>around.lo){
      ctx.globalAlpha=clamp((exact-around.lo)/(around.hi-around.lo));
      drawCover(high,bias);
      ctx.globalAlpha=1;
    }
    const index=Math.round(exact);
    if(!atRest||index!==stillIndex){stillIndex=index;stillSince=performance.now();sharpVisible=null;stillBlend=0;}
    else if(performance.now()-stillSince>140 && light[index])requestSharp(index);
    if(sharp.has(index)&&sharpVisible===index){
      stillBlend=reduce?1:Math.min(1,stillBlend+dt/.3);
      ctx.globalAlpha=stillBlend;drawCover(sharp.get(index),bias);ctx.globalAlpha=1;
    }
    if(d>0){
      // Dissolve positions and thresholds are generated once, not 13,000
      // trigonometric/hash calls on every animation frame.
      const threshold=d*1.12;
      for(let i=0;i<dissolveCells.length;i++){
        const c=dissolveCells[i];
        if(threshold<=c.gone)continue;
        ctx.clearRect(c.x,c.y,dissolveSize+1,dissolveSize+1);
        const age=threshold-c.gone;
        if(age<.07&&c.hash>.48){
          ctx.fillStyle=c.color;
          ctx.fillRect(c.x+c.dx*age,c.y+c.dy*age,dissolveSize*.3,dissolveSize*.3);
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
    const first=1-smooth(small?.09:.065,small?.14:.105,f);
    const second=smooth(.5,.55,f)*(1-smooth(.765,.8,f));
    visibility(opening,first*(1-d));
    visibility(standard,second*(1-d));
    if(firstCloud){
      const a=smooth(.4,.85,d);
      firstCloud.style.opacity=String(a);
      firstCloud.style.transform='translate(-50%,-50%) scale('+(0.78+.22*a)+')';
    }
    const label=work.getBoundingClientRect().top<innerHeight*.5?'NOS SAVOIR-FAIRE':f>=.82?'NOTRE SIGNATURE':f>=.30?'NOTRE EXIGENCE':'';
    if(label!==currentLabel){currentLabel=label;if(indexLabel)indexLabel.textContent=label;}
    const activeTick=label==='NOS SAVOIR-FAIRE'?3:label==='NOTRE SIGNATURE'?2:label==='NOTRE EXIGENCE'?1:0;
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
  // Automatic cinematic playback: a single animation loop drives actual page
  // position, and manual interaction immediately returns control to the visitor.
  const autoButton=document.getElementById('autoScroll');
  const autoText=document.getElementById('autoScrollText');
  const autoProgress=document.querySelector('.keel-auto-progress i');
  const playback=document.querySelector('.keel-playback');
  let autoPlaying=false,autoY=0,autoHoldUntil=0,autoStartDeadline=0;
  function setAuto(value){
    autoPlaying=Boolean(value)&&!reduce;
    if(autoPlaying){
      autoY=window.scrollY;
      autoHoldUntil=0;
      document.documentElement.classList.add('auto-scrolling');
    }else document.documentElement.classList.remove('auto-scrolling');
    if(autoButton){
      autoButton.setAttribute('aria-pressed',String(autoPlaying));
      autoButton.setAttribute('aria-label',autoPlaying?'Mettre la lecture automatique en pause':'Lancer le défilement automatique');
      const icon=autoButton.querySelector('.keel-play-icon');
      if(icon)icon.textContent=autoPlaying?'Ⅱ':'▶';
    }
    if(autoText)autoText.textContent=autoPlaying?'Mettre en pause':'Lecture automatique';
  }
  if(autoButton){
    autoButton.disabled=reduce;
    if(reduce)autoText.textContent='Défilement manuel';
    autoButton.addEventListener('click',()=>setAuto(!autoPlaying));
  }
  // Start without requiring a click, only on a fresh visit at the top.
  // Never override a deep link, restored scroll position or reduced-motion preference.
  if(!reduce){
    window.addEventListener('pageshow',()=>{
      if(window.scrollY>5||location.hash||document.hidden)return;
      setAuto(true);
      autoStartDeadline=performance.now()+4000;
      autoHoldUntil=performance.now()+2300;
    },{once:true});
  }
  function stopAuto(){if(autoPlaying)setAuto(false)}
  window.addEventListener('wheel',stopAuto,{passive:true});
  window.addEventListener('touchstart',e=>{if(!e.target.closest?.('#autoScroll'))stopAuto()},{passive:true});
  window.addEventListener('keydown',e=>{if(['Escape','ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key)&&!e.target.closest?.('#autoScroll'))stopAuto()});
  document.addEventListener('pointerdown',e=>{if(!e.target.closest?.('#autoScroll'))stopAuto()},{passive:true});
  document.addEventListener('focusin',e=>{if(e.target.closest?.('#contactForm'))stopAuto()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAuto()});
  function autoStep(dt){
    if(!autoPlaying)return;
    const stopAt=window.scrollY+document.getElementById('contact').getBoundingClientRect().top-68;
    const trackEnd=window.scrollY+track.getBoundingClientRect().bottom-stage.offsetHeight;
    const inFilm=autoY<trackEnd;
    const filmDistance=Math.max(1,track.offsetHeight-stage.offsetHeight);
    const trackStart=trackEnd-filmDistance;
    const p=clamp((autoY-trackStart)/filmDistance);
    // Briefly buffer the opening frames, but never block indefinitely.
    const now=performance.now();
    if(now<autoHoldUntil||(!light[0]&&p<.01&&now<autoStartDeadline))return;
    // Approximately 25 seconds for the intro: slower under readable copy,
    // faster between titles and through the chrome-only sequences.
    const firstSlow=1-smooth(small?.105:.078,small?.15:.12,p);
    const secondSlow=smooth(.42,.49,p)*(1-smooth(.70,.77,p));
    const rate=.086-(.086-.0165)*firstSlow-(.086-.035)*secondSlow;
    // Services advance at a legible pace, with room for each paragraph.
    const speed=inFilm?filmDistance*rate:innerHeight*.15;
    autoY=Math.min(stopAt,autoY+speed*dt);
    window.scrollTo({top:autoY,behavior:'instant'});
    if(autoY>=stopAt-1)setAuto(false);
  }
    function frame(now){
    const dt=Math.min(.05,Math.max(0,(now-previous)/1000));previous=now;
    autoStep(dt);
    const rect=track.getBoundingClientRect();
    target=clamp(-rect.top/Math.max(1,track.offsetHeight-stage.offsetHeight));
    shown=reduce||autoPlaying?target:shown+(target-shown)*(1-Math.exp(-dt*(small?5.8:5.2)));
    const film=clamp(shown/.9),d=clamp((shown-.9)/.1);
    if(autoProgress)autoProgress.style.transform='scaleX('+shown.toFixed(4)+')';
    if(playback){const atContact=document.getElementById('contact').getBoundingClientRect().top<innerHeight*.55;playback.classList.toggle('is-hidden',atContact);}
    if(rect.bottom>0&&rect.top<innerHeight)prioritizeFrame(film*180);
    // The sharp image is requested after a stationary hold, even if the light canvas hasn't moved.
    if(rect.bottom>0&&rect.top<innerHeight){
      const targetIndex=Math.round(film*180);
      if(!autoPlaying&&Math.abs(target-shown)<.0003&&targetIndex===stillIndex&&performance.now()-stillSince>140&&light[targetIndex]){
        requestSharp(targetIndex);
      }
      const drawing=Math.round(film*180*1000)/1000+d*1000+stillBlend;
      const sharpening=!autoPlaying&&sharpVisible===stillIndex&&stillBlend<1;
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
    const distance=track.offsetHeight-stage.offsetHeight;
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
