const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));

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

const offerSelect=document.getElementById('offerSelect');
document.querySelectorAll('[data-offer]').forEach(link=>{
  link.addEventListener('click',()=>{
    if(offerSelect)offerSelect.value=link.dataset.offer||'';
  });
});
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
if (contactForm) {
  const panel = document.getElementById('mailDraft');
  const clearDraft = () => {
    panel.hidden = true;
    document.getElementById('draftText').value = '';
    document.getElementById('emailFallback').href = 'mailto:elosiastudio@gmail.com';
  };
  contactForm.addEventListener('input', clearDraft);
  requestDialog.addEventListener('close', clearDraft);
  contactForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;
    const offer = contactForm.elements.offre.value;
    const body = 'Bonjour Studio Elosia,\r\n\r\n' + contactForm.elements.message.value.trim() + '\r\n\r\nPrestation : ' + offer;
    document.getElementById('draftText').value = body;
    document.getElementById('emailFallback').href = 'mailto:elosiastudio@gmail.com?subject=' +
      encodeURIComponent('Demande de devis — ' + offer) + '&body=' + encodeURIComponent(body);
    panel.hidden = false;
    document.getElementById('draftReady').focus();
  });
}

