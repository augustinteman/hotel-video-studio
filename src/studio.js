
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=window.matchMedia('(pointer: fine)').matches;
const saveData=Boolean(navigator.connection?.saveData);
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));

if(!reduce&&'IntersectionObserver' in window){
  document.documentElement.classList.add('js-motion');
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting){entry.target.classList.add('in');observer.unobserve(entry.target)}
    }
  },{threshold:.08,rootMargin:'0px 0px -15px 0px'});
  document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
}
const progress=document.querySelector('.reading-progress i');
let pending=false;
function pageProgress(){
  pending=false;
  const max=document.documentElement.scrollHeight-innerHeight;
  if(progress)progress.style.transform='scaleX('+clamp(scrollY/Math.max(1,max))+')';
}
function scheduleProgress(){if(!pending){pending=true;requestAnimationFrame(pageProgress)}}
window.addEventListener('scroll',scheduleProgress,{passive:true});
window.addEventListener('resize',scheduleProgress,{passive:true});
scheduleProgress();

const film=document.getElementById('studioFilm');
const filmWindow=document.getElementById('filmWindow');
const filmToggle=document.getElementById('filmToggle');
const filmIcon=document.getElementById('filmIcon');
const filmLabel=document.getElementById('filmLabel');
const scrub=document.getElementById('filmScrub');
const filmTime=document.querySelector('.film-time');
if(film&&filmWindow&&filmToggle){
  let manuallyPaused=false,inView=false,started=false,pendingSeek=null;
  const timeString=seconds=>{
    const s=Math.floor(Math.max(0,Number(seconds)||0));
    return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  };
  function render(){
    const playing=!film.paused&&!film.ended;
    filmWindow.classList.toggle('is-playing',playing);
    if(started)filmWindow.classList.add('has-played');
    filmToggle.setAttribute('aria-pressed',String(playing));
    filmToggle.setAttribute('aria-label',playing?'Mettre le film en pause':'Lire le film');
    if(filmIcon)filmIcon.textContent=playing?'Ⅱ':'▶';
    if(filmLabel)filmLabel.textContent=playing?'Mettre en pause':started?'Reprendre le film':"Lire l'exploration";
    if(filmTime)filmTime.textContent=timeString(film.currentTime)+' / '+timeString(Number.isFinite(film.duration)?film.duration:15);
    if(scrub&&Number.isFinite(film.duration))scrub.max=String(film.duration);
  }
  async function play(){
    if(!film.getAttribute('src')){
      film.src=film.dataset.src;
      film.load();
    }
    try{await film.play()}catch{render()}
  }
  film.addEventListener('playing',()=>{started=true;render()});
  film.addEventListener('pause',render);
  film.addEventListener('ended',render);
  film.addEventListener('loadedmetadata',()=>{
    if(pendingSeek!==null){film.currentTime=Math.min(pendingSeek,film.duration);pendingSeek=null;started=true;}
    render();
  });
  film.addEventListener('seeked',()=>{started=true;render()});
  if(scrub){
    scrub.addEventListener('input',()=>{
      manuallyPaused=true;
      film.pause();
      const position=Number(scrub.value);
      if(!film.getAttribute('src')){
        pendingSeek=position;
        film.preload='metadata';
        film.src=film.dataset.src;
        film.load();
      }else if(Number.isFinite(film.duration)){film.currentTime=Math.min(position,film.duration);started=true;render()}
      else pendingSeek=position;
    });
  }
  film.addEventListener('error',()=>{
    if(!started){filmWindow.classList.remove('has-played','is-playing')}
    render();
    if(filmLabel)filmLabel.textContent='Réessayer la lecture';
    film.removeAttribute('src');
  });
  film.addEventListener('timeupdate',()=>{
    if(scrub&&pendingSeek===null)scrub.value=String(film.currentTime);
    if(filmTime)filmTime.textContent=timeString(film.currentTime)+' / '+timeString(Number.isFinite(film.duration)?film.duration:15);
  });
  filmToggle.addEventListener('click',()=>{
    if(film.paused){manuallyPaused=false;void play()}
    else{manuallyPaused=true;film.pause()}
  });
  if(!reduce&&!saveData&&'IntersectionObserver' in window){
    const movieObserver=new IntersectionObserver(entries=>{
      for(const entry of entries){
        inView=entry.isIntersecting;
        if(inView&&!manuallyPaused&&!document.hidden)void play();
        else if(!film.paused)film.pause();
      }
    },{threshold:.4});
    movieObserver.observe(filmWindow);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)film.pause();
    else if(inView&&!manuallyPaused&&!reduce&&!saveData)void play();
  });
}

if(!reduce&&fine){
  document.querySelectorAll('[data-tilt]').forEach(card=>{
    const img=card.querySelector('img');
    if(!img)return;
    card.addEventListener('pointermove',e=>{
      const r=card.getBoundingClientRect();
      const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      img.style.transform='translate3d('+x*14+'px,'+y*14+'px,0) scale(1.05)';
    },{passive:true});
    card.addEventListener('pointerleave',()=>{img.style.transform=''});
  });
}
const offerSelect=document.getElementById('offerSelect');
document.querySelectorAll('[data-offer]').forEach(link=>{
  link.addEventListener('click',()=>{
    if(offerSelect)offerSelect.value=link.dataset.offer||'';
  });
});
document.querySelectorAll('.steps details').forEach(detail=>{
  detail.addEventListener('toggle',()=>{
    if(detail.open)document.querySelectorAll('.steps details[open]').forEach(other=>{if(other!==detail)other.open=false});
  });
});

// The studio laboratory updates the actual composition, typography and color
// of a fictional responsive website. Its choices remain local to the visitor.
const lab=document.getElementById('designLab');
if(lab){
  const concepts={
    mineral:{brand:'ATELIER.',kicker:'L’ART DU DÉTAIL',title:'L’essentiel prend forme.',sub:'Un espace pensé pour vous.',desc:'Une composition aérienne, des nuances de pierre et une élégance intemporelle.',src:'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=1200&q=83',alt:'Architecture intérieure contemporaine'},
    solar:{brand:'SOLÉA.',kicker:'LE GOÛT DES INSTANTS',title:'Cultiver le beau.',sub:'Des instants qui se savourent.',desc:'Une palette chaleureuse, des formes organiques et une identité qui invite à prendre le temps.',src:'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900&q=83',alt:'Restaurant à la lumière chaleureuse'},
    nocturne:{brand:'NOVA.',kicker:'AU-DELÀ DE L’ORDINAIRE',title:'La nuit révèle le détail.',sub:'Une expérience qui ne laisse pas indifférent.',desc:'Des contrastes profonds, un visuel immersif et une composition cinématographique.',src:'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=900&q=83',alt:'Composition culinaire élégante'}
  };
  const setText=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=value};
  const moodButtons=[...lab.querySelectorAll('[data-mood-choice]')];
  const deviceButtons=[...lab.querySelectorAll('[data-device-choice]')];
  function mood(value){
    const c=concepts[value];if(!c)return;
    lab.dataset.mood=value;
    moodButtons.forEach(b=>{const on=b.dataset.moodChoice===value;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
    setText('conceptBrand',c.brand);setText('conceptKicker',c.kicker);setText('conceptTitle',c.title);
    setText('conceptSub',c.sub);setText('labDescription',c.desc);
    const img=document.getElementById('conceptImage');
    if(img){img.alt=c.alt;img.src=c.src;}
  }
  moodButtons.forEach(b=>b.addEventListener('click',()=>mood(b.dataset.moodChoice)));
  deviceButtons.forEach(b=>b.addEventListener('click',()=>{
    lab.dataset.device=b.dataset.deviceChoice;
    deviceButtons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    setText('labDeviceLabel',b.dataset.deviceChoice==='mobile'?'MOBILE':'ORDINATEUR');
  }));
}
const contactForm=document.getElementById('contactForm');
if(contactForm){
  contactForm.addEventListener('submit',async e=>{
    e.preventDefault();
    const form=e.currentTarget;
    if(!form.reportValidity())return;
    const button=form.querySelector('button[type="submit"]');
    const note=document.getElementById('formNote');
    if(button){button.disabled=true;button.style.opacity='.6'}
    if(note){note.style.color='';note.textContent='Envoi de votre demande en cours…'}
    try{
      const response=await fetch(form.action,{method:'POST',body:new FormData(form),headers:{Accept:'application/json'}});
      const result=await response.json();
      if(!response.ok||result.success===false||result.success==='false')throw Error('Échec de transmission');
      if(note){note.textContent='Demande transmise. Merci ! Nous vous recontacterons dès que possible.';note.style.color='#c4e6d3'}
      form.reset();
    }catch{
      if(note){note.textContent='Impossible de confirmer l’envoi. Réessayez ou écrivez à augustinteman@gmail.com.';note.style.color='#ffd0c6'}
    }finally{
      if(button){button.disabled=false;button.style.opacity=''}
    }
  });
}
