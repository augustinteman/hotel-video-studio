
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

// Three live, isolated historical experiments. Only the chosen scene loads.
const lab=document.getElementById('designLab');
if(lab){
 const choices={
  mineral:{src:'/experiences/mineral.html',title:'Minéral — film chromé interactif',desc:'Défilez à l’intérieur de la création ou utilisez son curseur : le film chromé évolue à votre rythme.'},
  solar:{src:'/experiences/solaire.html',title:'Solaire — composition en parallaxe',desc:'Déplacez votre souris ou faites glisser la scène : les plans architecturaux se déplacent à différentes profondeurs.'},
  nocturne:{src:'/experiences/nocturne.html',title:'Nocturne — sculpture liquide interactive',desc:'Effleurez la sculpture : ses particules se dispersent sous vos mouvements, puis retrouvent leur forme.'}
 };
 const buttons=[...lab.querySelectorAll('[data-mood-choice]')],devices=[...lab.querySelectorAll('[data-device-choice]')];
 const iframe=document.getElementById('labFrame'),description=document.getElementById('labDescription'),full=document.getElementById('labFullscreen'),label=document.getElementById('labDeviceLabel');
 function selectMood(value){
  const c=choices[value];if(!c||lab.dataset.mood===value)return;
  lab.dataset.mood=value;
  buttons.forEach(b=>{const on=b.dataset.moodChoice===value;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
  description.textContent=c.desc;iframe.title=c.title;iframe.src=c.src;full.href=c.src;
 }
 buttons.forEach(b=>b.addEventListener('click',()=>selectMood(b.dataset.moodChoice)));
 function selectDevice(value){
  lab.dataset.device=value;
  devices.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.deviceChoice===value)));
  label.textContent=value==='mobile'?'MOBILE':'ORDINATEUR';
 }
 devices.forEach(b=>b.addEventListener('click',()=>selectDevice(b.dataset.deviceChoice)));
 if(matchMedia('(max-width:760px)').matches)selectDevice('mobile');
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
