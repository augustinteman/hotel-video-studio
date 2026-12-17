import './atelier.js';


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
  mineral:{src:'/experiences/mineral.html',title:'Minéral — BULLE, collection 3D interactive',desc:'Explorez une collection de boissons BULLE en 3D : choisissez une saveur ou laissez défiler la collection.'},
  solar:{src:'/experiences/solaire.html',title:'Solaire — révélation du portrait',desc:'Déchirez le ciel du bout des doigts, puis explorez le portrait et ses détails.'},
  nocturne:{src:'/experiences/nocturne.html',title:'Nocturne — Tidewell',desc:'Parcourez les illustrations de Tidewell, puis traversez l’objectif de son appareil instantané.'}
 };
 const buttons=[...lab.querySelectorAll('[data-mood-choice]')],devices=[...lab.querySelectorAll('[data-device-choice]')];
 const iframe=document.getElementById('labFrame'),description=document.getElementById('labDescription'),full=document.getElementById('labFullscreen'),label=document.getElementById('labDeviceLabel');
 const launch=document.getElementById('launchDemo');
 function openDemo() {
  iframe.hidden=false;
  launch.hidden=true;
  iframe.src=choices[lab.dataset.mood].src;
 }
 launch.addEventListener('click',openDemo);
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
  description.textContent=c.desc;
  iframe.title=c.title;
  if (!iframe.hidden) iframe.src=c.src;
  full.href=c.src;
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

const requestDialog=document.querySelector('#requestDialog');
function contactOpen(){if(!requestDialog.open)requestDialog.showModal()}
document.addEventListener('click',e=>{
 const trigger=e.target.closest('a[href="#contact"]');
 if(!trigger)return;
 e.preventDefault();contactOpen()
});
requestDialog.querySelector('.dismiss').onclick=()=>requestDialog.close();
requestDialog.onclick=e=>{if(e.target===requestDialog)requestDialog.close()};
if(location.hash==='#contact')contactOpen();
addEventListener('hashchange',()=>{if(location.hash==='#contact')contactOpen()});
const contactForm=document.getElementById('contactForm');
if(contactForm){
  contactForm.addEventListener('submit',async e=>{
    e.preventDefault();
    const form=e.currentTarget;
    if(!form.reportValidity()||form.querySelector('[type=submit]').disabled)return;
    const button=form.querySelector('button[type="submit"]');
    const note=document.getElementById('formNote');
    if(button){button.disabled=true;button.style.opacity='.6'}
    if(note){note.style.color='';note.textContent='Envoi de votre demande en cours…'}
    const data=Object.fromEntries(new FormData(form));
    const fallback=document.getElementById('emailFallback');
    if(fallback)fallback.hidden=true;
    try{
      const response=await fetch(form.action,{method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json',Accept:'application/json'},signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(22000):undefined});
      const result=await response.json();
      if(!response.ok||result.success!==true)throw Error('Échec de transmission');
      if(note){note.textContent='Votre demande a été transmise au service de messagerie. Merci !';note.style.color='#165b47'}
      form.reset();
    }catch{
      if(note){note.textContent='Envoi non confirmé. Ouvrez le courriel prérempli ci-dessous puis appuyez sur Envoyer, ou écrivez à elosiastudio@gmail.com.';note.style.color='#8d2b24'}
      if(fallback){const body=[['Nom',data.nom],['E-mail',data.email],['Téléphone',data.telephone],['Entreprise',data.etablissement],['Prestation',data.offre],['Projet',data.message]].filter(x=>x[1]).map(x=>x.join(' : ')).join('\n\n');fallback.href='mailto:elosiastudio@gmail.com?subject='+encodeURIComponent('Demande de devis Studio Elosia')+'&body='+encodeURIComponent(body);fallback.hidden=false}
    }finally{
      if(button){button.disabled=false;button.style.opacity=''}
      if(requestDialog.open)(fallback&&!fallback.hidden?fallback:note)?.scrollIntoView({block:'nearest'});
    }
  });
}


if (location.pathname === '/' || location.pathname === '/index.html') {
  const followSectionLink = () => {
    const page = { '#univers': '/univers.html', '#methode': '/methode.html' }[location.hash];
    if (page) location.replace(page);
  };
  followSectionLink();
  addEventListener('hashchange', followSectionLink);
}
