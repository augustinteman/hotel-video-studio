
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],rm=matchMedia('(prefers-reduced-motion:reduce)').matches
for(const track of all('.track')){
 const copy=track.firstElementChild.cloneNode(true)
 copy.setAttribute('aria-hidden','true')
 copy.querySelectorAll('a').forEach(a=>a.tabIndex=-1)
 track.append(copy)
}
const obs=new IntersectionObserver(entries=>{
 for(const {target:t,isIntersecting:visible} of entries)if(visible){
  obs.unobserve(t)
  if(t.matches('.hello')){
   let n=0,txt='(bonjour)',timer=setInterval(()=>{t.textContent=txt.slice(0,++n);if(n>=txt.length)clearInterval(timer)},88)
  }else if(t.matches('[data-type]')){
   const label=t.textContent;t.setAttribute('aria-label',label);t.textContent=''
   let n=0
   for(const w of label.split(' ')){
    const word=document.createElement('span');word.style.whiteSpace='nowrap';word.ariaHidden='true'
    for(const c of w){
     const letter=document.createElement('span');letter.style.display='inline-block';letter.textContent=c;word.append(letter)
     letter.animate([{filter:'blur(10px)',transform:'translateY(10px)',opacity:.001},{filter:'blur(0px)',transform:'none',opacity:1}],{duration:570,delay:Number(t.dataset.delay||0)+n++*26,easing:'cubic-bezier(.44,0,.56,1)',fill:'backwards'})
    }
    t.append(word,' ')
   }
  }else t.animate([{opacity:0,transform:'translateY(40px) scale(.97)',filter:'blur(6px)'},{opacity:1,transform:'none',filter:'blur(0px)'}],{duration:770,delay:Number(t.dataset.delay||0),easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})
 }
},{threshold:.08})
if(!rm){
 all('h1 [data-type]').forEach((el,i)=>el.dataset.delay=140+i*200)
 all('.pills button,.qa').forEach((el,i)=>el.dataset.delay=i%6*65)
 all('[data-type],.hello,.pills button,.qa,.columns form,.links,.signature').forEach(el=>obs.observe(el))
 const big=$('.big'),words=big?big.textContent.split(' '):[];if(big)big.textContent=''
 const spans=words.map(w=>{const el=document.createElement('span');el.textContent=w;big.append(el,' ');return el})
 let pending=false
 function update(){
  pending=false
  if(big){const y=big.getBoundingClientRect().top,amount=(innerHeight*1.10-y)/(innerHeight*.36+big.offsetHeight*.45)
  spans.forEach((s,i)=>s.style.color='rgba(12,12,12,'+Math.max(.19,Math.min(1,(amount-i/spans.length)*6))+')')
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
