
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
const filmProgress=document.querySelector('.film-track i');
const filmTime=document.querySelector('.film-time');
if(film&&filmWindow&&filmToggle){
  let manuallyPaused=false,inView=false,started=false;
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
    if(filmTime)filmTime.textContent=timeString(Number.isFinite(film.duration)?film.duration:15);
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
  film.addEventListener('loadedmetadata',render);
  film.addEventListener('error',()=>{
    if(!started){filmWindow.classList.remove('has-played','is-playing')}
    render();
    if(filmLabel)filmLabel.textContent='Réessayer la lecture';
    film.removeAttribute('src');
  });
  film.addEventListener('timeupdate',()=>{
    if(filmProgress)filmProgress.style.transform='scaleX('+clamp(film.currentTime/Math.max(.1,film.duration||15))+')';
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
