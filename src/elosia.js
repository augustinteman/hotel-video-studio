
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],rm=matchMedia('(prefers-reduced-motion:reduce)').matches
for(const track of all('.track')){
 const copy=track.firstElementChild.cloneNode(true)
 copy.setAttribute('aria-hidden','true')
 copy.querySelectorAll('a').forEach(a=>a.tabIndex=-1)
 track.append(copy)
}
const opening=document.documentElement.classList.contains('opening')
const animations=new Map()
function assemble(t,delay=0,exit=false){
 animations.get(t)?.()
 const label=t.textContent
 const group=document.createElement('span')
 group.className='cutText'
 const ghost=document.createElement('span')
 ghost.textContent=label;ghost.style.opacity='0'
 group.append(ghost);t.replaceChildren(group)
 const width=Math.ceil(group.getBoundingClientRect().width)
 if(!width){t.textContent=label;return}
 const sw=Math.max(6,26*Math.min(innerWidth/1440,innerHeight/900))
 if(t.closest("h1 .line,#opening"))group.style.whiteSpace="nowrap"
 let seed=label.length*7+label.charCodeAt(0)
 for(let x=0;x<width;x+=sw){
  const mask=document.createElement('span'),part=document.createElement('span')
  mask.className='band';mask.setAttribute('aria-hidden','true')
  mask.style.left=x+'px';mask.style.width=sw+.6+'px'
  part.style.left=-x+'px';part.style.width=(width+0.5)+'px';part.textContent=label
  mask.append(part);group.append(mask)
  seed=(seed*9301+49297)%233280
  const frames=[{transform:'translateY(105%)'},{transform:'none'}]
  if(exit){frames[0].transform='translateY(-105%)';frames.reverse()}
  part.animate(frames,{duration:exit?230:330,delay:delay+seed/233280*(exit?130:260),fill:'both',easing:exit?'cubic-bezier(.6,0,.8,.4)':'cubic-bezier(.22,.8,.3,1)'})
 }
 const reset=()=>{clearTimeout(timer);t.textContent=label;animations.delete(t)}
 const timer=setTimeout(reset,delay+(exit?650:610))
 animations.set(t,reset)
}
addEventListener('resize',()=>{for(const reset of animations.values())reset()})
if(opening){
 const overlay=$('#opening'),logo=$('#opening img'),word=$('#opening div')
 const finish=()=>{document.documentElement.classList.remove('opening');overlay.remove()}
 try{sessionStorage.setItem('elosia-opening','1')}catch{}
 logo.animate([{opacity:0,transform:'scale(.64) rotate(-12deg)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'})
 assemble(word,100)
 word.animate([{transform:'scale(.75)'},{transform:'scale(1.05)',opacity:1,offset:.7},{transform:'scale(1.12)',opacity:0}],{duration:1010,delay:100,fill:'both',easing:'cubic-bezier(.65,0,.35,1)'})
 const b=$('.brand img').getBoundingClientRect()
 const dx=b.left+b.width/2-innerWidth/2,dy=b.top+b.height/2-(innerHeight/2-(word.offsetHeight+18)/2)
 logo.animate([{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale('+b.width/logo.offsetWidth+')'}],{delay:820,duration:670,fill:'forwards',easing:'cubic-bezier(.65,0,.35,1)'})
 overlay.animate([{backgroundColor:'#081425'},{backgroundColor:'transparent'}],{delay:980,duration:380,fill:'forwards'} )
 setTimeout(finish,1520)
 addEventListener('pointerdown',finish,{once:true})
 addEventListener('keydown',finish,{once:true})
}
if(!rm){
 document.addEventListener('click',e=>{
  const link=e.target.closest('a[href]')
  if(!link||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||link.target||link.origin!==location.origin||link.pathname===location.pathname||$('dialog[open]'))return
  const titles=all('h1 [data-type],h1[data-type]')
  if(!titles.length||titles[0].getBoundingClientRect().bottom<0)return
  e.preventDefault()
  titles.forEach(t=>assemble(t,0,true))
  setTimeout(()=>location.assign(link.href),365)
 })
 addEventListener('pageshow',e=>{if(e.persisted)for(const reset of animations.values())reset()})
}

const obs=new IntersectionObserver(entries=>{
 for(const {target:t,isIntersecting:visible} of entries)if(visible){
  obs.unobserve(t)
  if(t.matches('.hello')){
   let n=0,txt='(bonjour)',timer=setInterval(()=>{t.textContent=txt.slice(0,++n);if(n>=txt.length)clearInterval(timer)},88)
  }else if(t.matches('[data-type]')){
   assemble(t,Number(t.dataset.delay||0))
  }else t.animate([{opacity:0,transform:'translateY(40px) scale(.97)',filter:'blur(6px)'},{opacity:1,transform:'none',filter:'blur(0px)'}],{duration:770,delay:Number(t.dataset.delay||0),easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})
 }
},{threshold:.08})
if(!rm){
 all('h1 [data-type]').forEach((el,i)=>el.dataset.delay=(opening?1060:80)+i*95)
 all('.pills button,.qa').forEach((el,i)=>el.dataset.delay=i%6*65)
 all('[data-type],.hello,.pills button,.qa,.columns form,.links,.signature').forEach(el=>obs.observe(el))
 const big=$('.big'),words=big?big.textContent.split(' '):[];if(big)big.textContent=''
 const spans=words.map(w=>{const el=document.createElement('span');el.textContent=w;big.append(el,' ');return el})
 let pending=false
 function update(){
  pending=false
  if(big){const y=big.getBoundingClientRect().top,amount=(innerHeight*1.10-y)/(innerHeight*.36+big.offsetHeight*.45)
  spans.forEach((s,i)=>s.style.color='rgba(241,244,249,'+Math.max(.19,Math.min(1,(amount-i/spans.length)*6))+')')
  }
  if(!$('.panel'))return
  const pos=$('.panel').getBoundingClientRect().top
  $('.panel').style.setProperty('--shift',Math.max(-45,Math.min(45,(pos-innerHeight*.35)*-.1))+'px')
 }
 update()
 for(const e of ['scroll','resize'])addEventListener(e,()=>{if(!pending){pending=true;requestAnimationFrame(update)}},{passive:true})
}else if($('.hello'))$('.hello').textContent='(bonjour)'
function menu(open){$('#nav').classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',open);$('#menu').textContent=open?'Fermer':'Menu'}
$('#menu').onclick=()=>menu(!$('#nav').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)})
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
all('.qa button').forEach(b=>b.onclick=()=>{
 const open=b.ariaExpanded!=='true'
 all('.qa button').forEach(k=>{k.ariaExpanded=String(k===b&&open);k.nextElementSibling.ariaHidden=String(k!==b||!open)})
})
const service=$('#service')
all('dialog').forEach(d=>{d.querySelector('.close').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}})
all('.pills button').forEach(b=>b.onclick=()=>{$('#service h2').textContent=b.textContent;$('#service p').textContent=b.dataset.text;service.showModal()})
if(service)$('#service a').onclick=()=>service.close()
if(location.pathname==='/'&&location.hash==='#contact')location.replace('/contact.html')
const frame=$('iframe')
const demo=new URLSearchParams(location.search).get('demo')
if(frame&&['ambre','ligne','altitude','nocturne'].includes(demo)){
 $('#viewer').hidden=false
 $('header').inert=true
 $('.gallery').inert=true
 $('footer').inert=true
 const back=()=>location.assign('/creations.html')
 const escape=e=>{if(e.key==='Escape')back()}
 addEventListener('keydown',escape)
 frame.onload=()=>{
  frame.contentWindow.postMessage({type:'elosia-visible',visible:true},location.origin)
  frame.contentWindow.addEventListener('keydown',escape)
 }
 frame.src='/experiences/'+demo+'.html'
}
const form=$('form')
if(form){
 form.onreset=()=>$('#fallback').hidden=true
 form.onsubmit=e=>{
  e.preventDefault()
  const data=new FormData(form)
  const msg=data.get('projet')+'\n\n'+data.get('nom')+'\n'+data.get('email')
  $('#fallback').hidden=false
  $('#copy').textContent='copiez le message'
  $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(msg);$('#copy').textContent='Message copié'}catch{$('textarea').select()}}
  location.href='mailto:elosiastudio@gmail.com?subject=Projet%20Studio%20Elosia&body='+encodeURIComponent(msg)
 }
}

if($('#selection')){
 const demos=[
 ['Altitude','Hôtellerie','Du salon à la terrasse, visitez un chalet dans les Alpes à l’heure bleue.','Visiter le chalet'],
 ['Ambre','Objet d’art','Approchez la loupe pour suivre les reflets dans une poire en verre soufflé.','Observer le verre'],
 ['Ligne','Architecture','Deux maisons, deux matières. Passez de la terre cuite au bois, du soleil aux sous-bois.','Explorer les projets'],
 ['Nocturne','Site immersif','Faites défiler les scènes de Tidewell et suivez le mouvement des marées.','Suivre les marées']
 ]
 const slides=all('.slides img'),tabs=all('.chapters button')
 let selected=0
 function select(i){
  selected=(i+demos.length)%demos.length
  const [name,sector,desc,action]=demos[selected]
  tabs.forEach((b,j)=>{
   b.setAttribute('aria-pressed',j===selected)
   slides[j].classList.toggle('shown',j===selected)
  })
  $('.reel').textContent='0'+(selected+1)+' / 04 · '+sector
  $('.filmInfo h3').textContent=name
  $('.filmInfo p').textContent=desc
  $('.watch').href='/creations.html?demo='+name.toLowerCase()
  $('.watch').firstChild.textContent=action+' '
  if(!rm)$('.filmInfo').animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'})
 }
 tabs.forEach((b,i)=>b.onclick=()=>select(i))
 all('.arrows button').forEach((b,i)=>b.onclick=()=>select(selected+(i?1:-1)))
 $('#selection').onkeydown=e=>{
  if(['ArrowRight','ArrowLeft'].includes(e.key)){
   e.preventDefault();select(selected+(e.key==='ArrowRight'?1:-1))
   if(tabs.includes(e.target))tabs[selected].focus()
  }
 }
 function swipe(el,move){
  let x,y
  el.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true})
  el.addEventListener('touchend',e=>{
   const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y
   if(Math.abs(dx)>Math.max(45,Math.abs(dy)))move(dx<0?1:-1)
  },{passive:true})
 }
 swipe($('.cinema'),d=>select(selected+d))
 const studies=all('.studies button'),images=all('.print img')
 let study=0
 function change(i){
  study=(i+3)%3
  studies.forEach((b,j)=>{
   b.setAttribute('aria-pressed',j===study)
   images[j].classList.toggle('shown',j===study)
   images[j].setAttribute('aria-hidden',j!==study)
  })
  $('.plateLabel span').textContent='Étude 0'+(study+1)+' / 03'
 }
 change(0)
 studies.forEach((b,i)=>b.onclick=()=>change(i))
 swipe($('.print'),d=>change(study+d))
 all('.needs details').forEach(d=>d.name='offres')
}
if(form){
 const topics={site:'Je souhaite créer ou refaire mon site web.',film:'Je souhaite réaliser un film.', '3d':'Je souhaite présenter un produit en 3D.'}
 const topic=new URLSearchParams(location.search).get('projet')
 if(Object.hasOwn(topics,topic)&&!form.elements.projet.value)form.elements.projet.value=topics[topic]+'\n'
}
