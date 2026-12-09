const $ = id => document.getElementById(id);
const rooms = {
  outside: ['Extérieur',0,52],
  lounge: ['Le salon',46,47,'Onze mètres de verrière face au fjord.','Le poêle à bois, les canapés profonds et le fauteuil en peau de mouton ouvrent sur le paysage.'],
  kitchen: ['La cuisine',22,50,'Quatre places autour de l’îlot en chêne.','Trois suspensions en laiton éclairent le plan de travail face à la baie.'],
  bath: ['La salle de bains',14,68,'Une baignoire de pierre contre la verrière.','Depuis la baignoire, la surface de l’eau se confond avec celle du fjord.']
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pictures = {};
for(const [id,room] of Object.entries(rooms)){
  const img = new Image(); img.className='scene'; img.alt=''; img.src='/deepfrost/'+id+'.webp'; img.style.objectPosition=room[2]+'% center';
  $('pictures').append(img); pictures[id]=img;
}
const clamp = x => Math.max(0,Math.min(1,x));
const smooth = x => { x=clamp(x); return x*x*(3-2*x); };
let place='outside', progress=0, trip=0, walking=false, previous=performance.now();
const distance = () => Math.max(1,$('track').offsetHeight-$('stage').offsetHeight);
function card(id){
  const box=$('room'); box.replaceChildren(); box.hidden=id==='outside';
  if(box.hidden)return;
  const [name,area,,lede,description]=rooms[id];
  box.innerHTML='<h2>'+name+' <small>'+area+' m²</small></h2><p>'+lede+'</p><p>'+description+'</p><nav></nav>';
  for(const key of id==='lounge'?['bath','kitchen']:['lounge']){
    const b=document.createElement('button'); b.textContent=key==='lounge'?'Retour au salon':rooms[key][0]; b.onclick=()=>go(key); box.lastElementChild.append(b);
  }
}
function drawEntry(p){
  const move=smooth((p-.085)/.89), fade=smooth((move-.35)/.53);
  pictures.outside.style.opacity=1-fade; pictures.lounge.style.opacity=fade;
  pictures.outside.style.transform='scale('+(1+(reduced.matches?0:.62*move))+')';
  pictures.lounge.style.transform='scale('+(1+(reduced.matches?0:.17*(1-move)))+')';
  const t=clamp(p/.12);
  $('hero').style.opacity=1-t; $('hero').querySelector('b').style.left=(3.5-82*t)+'%';
  $('hero').querySelector('i').style.left=(3+30*t)+'%'; $('facts').style.opacity=1-t;
  $('enter').hidden=t>.3; $('facts').style.visibility=t===1?'hidden':'visible';
  const next=p>.992?'lounge':'outside';
  if(next!==place){place=next;card(next)}
}
function tick(now){
  if(!walking && (place==='outside'||place==='lounge')){
    const target=clamp(scrollY/distance()), dt=Math.min(.1,(now-previous)/1000);
    progress+= (target-progress)*(reduced.matches?1:1-Math.exp(-dt*8));
    if(Math.abs(target-progress)<.0008)progress=target;
    drawEntry(progress);
  }
  previous=now;requestAnimationFrame(tick);
}
function tween(ms,paint,key){
  return new Promise(resolve=>{const start=performance.now(); function step(now){
    if(key!==trip){resolve(false);return}const p=reduced.matches?1:clamp((now-start)/ms);paint(smooth(p));if(p===1)resolve(true);else requestAnimationFrame(step);
  }requestAnimationFrame(step)});
}
async function go(to){
  if(walking)return;
  const key=++trip;walking=true;$('room').hidden=true;
  const lock=on=>document.documentElement.style.overflowY=on?'hidden':'';
  async function entry(toLounge){
    lock(false);const from=progress,end=toLounge?1:0;
    return tween(2600,t=>{progress=from+(end-from)*t;scrollTo(0,distance()*progress);drawEntry(progress)},key);
  }
  async function walk(from,to){
    lock(true);$('room').hidden=true;
    await tween(2300,t=>{
      pictures[from].style.opacity=1-t;pictures[to].style.opacity=t;
      const back=to==='lounge', shift=reduced.matches?0:.12;
      pictures[from].style.transform='scale('+(1+shift*(back?1-t:t))+')';
      pictures[to].style.transform='scale('+(1+shift*(back?t:1-t))+')';
    },key);place=to;pictures[to].style.transform='none';
  }
  if(place==='kitchen'||place==='bath')await walk(place,'lounge');
  if(to==='outside')await entry(false);
  else {if(progress<.999)await entry(true);if(key===trip&&to!=='lounge')await walk('lounge',to)}
  if(key!==trip)return;
  lock(to==='kitchen'||to==='bath');place=to;walking=false;card(to);
}
function interrupt(){if(walking&&document.documentElement.style.overflowY!=='hidden'){trip++;walking=false;place=progress>.992?'lounge':'outside';card(place)}}
addEventListener('wheel',interrupt,{passive:true});addEventListener('touchstart',interrupt,{passive:true});
$('enter').onclick=()=>go('lounge');$('home').onclick=()=>go('outside');
const panel=$('panel'),content=$('content');
$('close').onclick=()=>panel.close();panel.onclick=e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)panel.close()};
function localDate(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function after(days,from=new Date()){const d=new Date(from);d.setDate(d.getDate()+days);return d}
function booking(){
  content.innerHTML='<p>Maison entière pour quatre. 6 400 NOK par nuit, à partir de trois nuits.</p><form><label>Arrivée<input required name="arrival" type="date"></label><label>Nuits<input required type="number" min="3" max="21" value="4" name="nights"></label><label>Personnes<select name="guests"><option>1</option><option>2</option><option>3</option><option>4</option></select></label><label>Nom<input required name="guest" autocomplete="name"></label><label>E-mail<input required type="email" name="email" autocomplete="email"></label><p id="quote" aria-live="polite"></p><button>Simuler le séjour</button></form>';
  const form=content.querySelector('form'),el=form.elements;
  el.arrival.min=localDate(after(2));el.arrival.value=localDate(after(21));
  function quote(){const n=el.nights.valueAsNumber;if(!el.arrival.validity.valid||!el.nights.validity.valid)return '';return 'Départ le '+after(n,new Date(el.arrival.value+'T12:00:00')).toLocaleDateString('fr-FR')+' · '+(n*6400+1200).toLocaleString('fr-FR')+' NOK, ménage compris.'}
  form.oninput=()=>{$('quote').textContent=quote();el.guest.setCustomValidity('')};form.oninput();
  form.onsubmit=e=>{e.preventDefault();if(!el.guest.value.trim()){el.guest.setCustomValidity('Indiquez votre nom.');el.guest.reportValidity();return}content.textContent='Simulation pour '+el.guest.value+' · '+el.guests.value+' personne(s). Arrivée le '+el.arrival.value+'. '+quote()+' E-mail saisi : '+el.email.value+'. Aucune réservation transmise.'};
}
function openPanel(type){
  $('panelTitle').textContent={house:'La maison',booking:'Simuler un séjour',contact:'Contact'}[type];
  if(type==='booking')booking();
  if(type==='contact')content.innerHTML='<p>Deepfrost est une visite de démonstration de Studio Elosia.</p><p>Accès imaginé depuis Mehamn, à 50 minutes de route.</p><a href="mailto:augustinteman@gmail.com">Écrire au studio</a>';
  if(type==='house'){
    content.innerHTML='<p>120 m² de plain-pied sur la rive nord de Kvitfjord. Épicéa brûlé à l’extérieur, pin et chêne à l’intérieur.</p><ul></ul><p>Chambre nord · 14 m² · lit king size<br>Chambre est · 12 m² · deux lits simples<br>Entrée et séchoir · 12 m²</p><p>Chauffage au bois et arrivée autonome.</p><button id="stay">Simuler un séjour</button>';
    for(const id of ['lounge','kitchen','bath']){const li=document.createElement('li');li.textContent=rooms[id][0]+' · '+rooms[id][1]+' m²';const b=document.createElement('button');b.textContent='Visiter';b.onclick=()=>{panel.close();go(id)};li.append(b);content.querySelector('ul').append(li)}$('stay').onclick=()=>openPanel('booking');
  }
  if(!panel.open)panel.showModal();
}
document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>openPanel(b.dataset.panel));
drawEntry(0);requestAnimationFrame(tick);
