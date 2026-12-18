const $=s=>document.querySelector(s)
function menu(open){
 $('#nav').classList.toggle('open',open)
 $('#menu').setAttribute('aria-expanded',open)
 $('#menu').textContent=open?'Fermer':'Menu'
}
$('#menu').onclick=()=>menu(!$('#nav').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)})
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
if(location.pathname==='/'&&location.hash==='#contact')location.replace('/contact.html')
const frame=$('iframe')
const demo=new URLSearchParams(location.search).get('demo')
if(frame&&['mineral','altitude','nocturne'].includes(demo)){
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
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const title=$('h1')
 title.setAttribute('aria-label',title.innerText.replaceAll('\n',' '))
 let i=0
 for(const n of [...title.childNodes].flatMap(n=>n.nodeName==='EM'?[...n.childNodes]:[n]).filter(n=>n.nodeType===3)){
 const parts=n.textContent.split(/(\s+)/).map(w=>{
 if(!w.trim())return w
 const word=document.createElement('span')
 word.style.whiteSpace='nowrap'
 for(const c of w){
 const letter=document.createElement('span')
 letter.style.display='inline-block';letter.textContent=c;word.append(letter)
 letter.animate([{filter:'blur(9px)',transform:'translateY(12px)',opacity:0},{filter:'none',transform:'none',opacity:1}],{duration:480,delay:i++*17,fill:'backwards',easing:'ease-out'})
 }
 return word
 })
 n.replaceWith(...parts)
 }
}
