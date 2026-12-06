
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
  mineral:{src:'/experiences/mineral.html',title:'Minéral — film chromé interactif',desc:'Après votre accord, le film chromé se joue automatiquement. Utilisez son curseur pour explorer chaque instant.'},
  solar:{src:'/experiences/solaire.html',title:'Solaire — révélation du portrait',desc:'Le ciel se déchire pour révéler un tableau. Déplacez votre souris ou touchez l’image pour créer vos propres ouvertures.'},
  nocturne:{src:'/experiences/nocturne.html',title:'Nocturne — énergie et particules',desc:'Des milliers de particules lumineuses se dispersent et se recomposent en trois structures. Approchez votre curseur pour les faire réagir.'}
 };
 const buttons=[...lab.querySelectorAll('[data-mood-choice]')],devices=[...lab.querySelectorAll('[data-device-choice]')];
 const iframe=document.getElementById('labFrame'),description=document.getElementById('labDescription'),full=document.getElementById('labFullscreen'),label=document.getElementById('labDeviceLabel');
 let onScreen=false;
 function syncVisibility(){iframe.contentWindow?.postMessage({type:'elosia-visible',visible:onScreen&&!document.hidden},location.origin)}
 iframe.addEventListener('load',syncVisibility);
 window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===iframe.contentWindow&&e.data?.type==='elosia-demo-ready')syncVisibility()});
 document.addEventListener('visibilitychange',syncVisibility);
 if('IntersectionObserver' in window){const obs=new IntersectionObserver(entries=>{onScreen=entries[0].isIntersecting;syncVisibility()},{threshold:.2});obs.observe(iframe)}else{onScreen=true;syncVisibility()}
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

const dialog=document.getElementById('projectDialog');
if(dialog&&typeof dialog.showModal==='function'){
 const question=document.getElementById('projectQuestion'),help=document.getElementById('projectHelp'),stepLabel=document.getElementById('projectStep'),answers=document.getElementById('projectAnswers'),input=document.getElementById('projectInput'),textForm=document.getElementById('projectTextForm'),back=document.getElementById('projectBack'),skip=document.getElementById('projectSkip');
 const steps=[
  {q:'Quel projet imaginez-vous ?',help:'Choisissez ce qui vous ressemble. Nous adapterons la suite à vos envies.',options:['Film signature','Site vivant','Univers complet','Je ne sais pas encore'],placeholder:'Ou décrivez votre idée…'},
  {q:'Qu’aimeriez-vous accomplir ?',help:'Votre objectif guide la création.',options:['Attirer de nouveaux clients','Moderniser mon image','Présenter mon savoir-faire','Lancer un nouveau projet'],placeholder:'Un autre objectif…'},
  {q:'Parlez-nous de votre univers.',help:'Votre activité, votre style, vos inspirations… Quelques mots suffisent.',options:[],placeholder:'Mon activité, mes envies, mes idées…'}
 ];
 let step=0,values=['','',''],trigger=null;
 let seenOnce=false;
 function seen(){seenOnce=true}
 function render(){const s=steps[step];question.textContent=s.q;help.textContent=s.help;stepLabel.textContent='0'+(step+1)+' / 03';input.placeholder=s.placeholder;input.value=values[step];answers.replaceChildren();s.options.forEach(value=>{const btn=document.createElement('button');btn.type='button';btn.className='project-choice';btn.textContent=value;btn.addEventListener('click',()=>next(value));answers.appendChild(btn)});back.hidden=step===0;dialog.querySelectorAll('.project-meter i').forEach((el,i)=>el.classList.toggle('filled',i<=step));}
 function open(el){trigger=el||null;if(dialog.open)return;seen();render();dialog.showModal();document.documentElement.classList.add('project-open');question.setAttribute('tabindex','-1');question.focus({preventScroll:true})}
 function close(){seen();dialog.close()}
 function next(value){values[step]=value.trim();if(step<2){step++;render();question.focus({preventScroll:true});return}const form=document.getElementById('contactForm'),select=document.getElementById('offerSelect'),message=form?.querySelector('[name=message]');if(select){select.value=Array.from(select.options).some(o=>o.value===values[0])?values[0]:'Je ne sais pas encore'}if(message){const brief=['Prestation : '+(values[0]||'À définir'),'Objectif : '+(values[1]||'À définir'),values[2]?'Mon univers : '+values[2]:''].filter(Boolean).join('\n');if(message.value.trim())message.value+='\n\n'+brief;else message.value=brief}close();document.getElementById('contact')?.scrollIntoView({behavior:reduce?'instant':'smooth'});}
 textForm.addEventListener('submit',e=>{e.preventDefault();if(step<2&&!input.value.trim()){input.focus();return}next(input.value)});
 back.addEventListener('click',()=>{if(step>0){step--;render();question.focus({preventScroll:true})}});
 skip.addEventListener('click',close);document.getElementById('projectClose').addEventListener('click',close);
 dialog.addEventListener('close',()=>{seen();document.documentElement.classList.remove('project-open');trigger?.focus({preventScroll:true})});
 document.addEventListener('click',e=>{const el=e.target.closest?.('[data-project-open],a[href="#projet"]');if(el){e.preventDefault();open(el)}});
 if(!location.hash&&!document.hidden)window.setTimeout(()=>{if(!seenOnce&&!dialog.open&&scrollY<100&&!document.hidden)open(null)},950);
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
      if(note){note.textContent='Demande transmise. Merci ! Nous vous recontacterons dès que possible.';note.style.color='#21694d'}
      form.reset();
    }catch{
      if(note){note.textContent='Impossible de confirmer l’envoi. Réessayez ou écrivez à augustinteman@gmail.com.';note.style.color='#a33d34'}
    }finally{
      if(button){button.disabled=false;button.style.opacity=''}
    }
  });
}
