import './project.js'
const $ = s=>document.querySelector(s)
const menu=$('#menu')
function toggle(open){
 menu.setAttribute('aria-expanded',open)
 menu.textContent=open?'Fermer':'Menu'
 $('#links').classList.toggle('open',open)
}
menu.onclick=()=>toggle(menu.getAttribute('aria-expanded')!=='true')
$('.mast').addEventListener('click',e=>{if(e.target.closest('a'))toggle(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})
const inks=document.querySelectorAll('.inks button')
inks.forEach((b,i)=>b.onclick=()=>{
 inks.forEach(k=>k.setAttribute('aria-pressed',k===b))
 document.body.dataset.ink=i
 $('#tone').textContent=b.ariaLabel
})
const art=$('.art img')
if(matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches){
 $('.cover').onpointermove=e=>{
 const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5
 art.style.transform='translate('+x*23+'px,'+y*18+'px) rotate('+x*10+'deg)'
 }
 $('.cover').onpointerleave=()=>art.style.transform=''
}
const viewer=$('#viewer'), frame=$('#viewer iframe')
frame.onload=()=>{frame.contentWindow.addEventListener('keydown',e=>{if(e.key==='Escape')viewer.close()});frame.contentWindow.postMessage({type:'elosia-visible',visible:true},location.origin)}
document.querySelectorAll('.gallery a').forEach(a=>a.onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey)return
 e.preventDefault()
 $('#viewer strong').textContent='Studio Elosia  /  '+a.querySelector('h3').firstChild.textContent
 frame.src=a.href
 viewer.showModal()
})
$('#viewer button').onclick=()=>viewer.close()
viewer.onclose=()=>frame.removeAttribute('src')
