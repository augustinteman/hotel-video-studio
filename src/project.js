const dialog=document.getElementById('requestDialog');
const form=document.getElementById('contactForm');
const content=document.getElementById('stepContent');
const previous=document.getElementById('previous');
const next=document.getElementById('next');
const send=document.getElementById('send');
const validation=document.getElementById('validation');
const note=document.getElementById('formNote');
const fallback=document.getElementById('emailFallback');
const actions=document.getElementById('formActions');
const names=['Votre idée','Votre activité','Les détails','Vos contraintes','Vos coordonnées'];
const types=[
 {id:'web',name:'Site web',desc:'Vitrine, site interactif, e-commerce ou refonte.'},
 {id:'app',name:'Application & outil digital',desc:'Interface, portail client, outil métier ou expérience interactive.'},
 {id:'3d',name:'3D & visualisation',desc:'Modèle, rendu réaliste, animation ou visualisation interactive.'},
 {id:'film',name:'Film & vidéo',desc:'Film de marque, publicité, vidéo explicative ou motion design.'},
 {id:'design',name:'Design & identité',desc:'Direction artistique, identité visuelle ou supports digitaux.'},
 {id:'other',name:'Autre projet / je ne sais pas encore',desc:'Une idée particulière ou besoin d’être conseillé.'}
];
const details={
 web:[
  {key:'webKind',label:'Quel type de site ?',options:['Site vitrine / institutionnel','Site de services ou réservation','Boutique en ligne','Portfolio / site immersif','Refonte d’un site existant','À déterminer']},
  {key:'webFeatures',label:'Fonctionnalités et pages souhaitées',placeholder:'Ex. prise de rendez-vous, devis, catalogue, espace client, langues…',max:550},
  {key:'webContent',label:'Contenu et gestion du site',options:['Nous avons les textes et images','Nous souhaitons être accompagnés','Une partie est prête','À déterminer']}
 ],
 app:[
  {key:'appTarget',label:'Sur quel support ?',options:['Web / navigateur','Mobile iOS ou Android','Ordinateur / outil interne','Plusieurs supports','À déterminer']},
  {key:'appFeatures',label:'Que doit permettre l’application ?',placeholder:'Utilisateurs, comptes, actions principales, données, outils à connecter…',max:650}
 ],
 '3d':[
  {key:'modelKind',label:'Quel résultat attendez-vous ?',options:['Modèle 3D seul','Images / rendus réalistes','Animation 3D','Visualisation ou configurateur interactif','Prototype / représentation technique','Plusieurs résultats / à déterminer']},
  {key:'modelSources',label:'Quels éléments avez-vous ?',options:['Plans ou fichier CAO','Photos / croquis / dimensions','Produit réel ou référence','Une idée à concevoir','À déterminer']},
  {key:'modelUse',label:'Objet, usage et livrables attendus',placeholder:'Ex. architecture, produit, site web, GLB, images, animation…',max:550}
 ],
 film:[
  {key:'filmKind',label:'Quel type de vidéo ?',options:['Présentation de l’entreprise','Film publicitaire / promotionnel','Vidéo explicative','Animation / motion design','Vidéo événementielle','Autre / à déterminer']},
  {key:'filmMedia',label:'Diffusion et durée',placeholder:'Ex. site web, Instagram, salon ; 30 secondes, 2 minutes…',max:350},
  {key:'filmMaterial',label:'Éléments nécessaires',options:['Médias déjà disponibles','Montage et création à partir de références','Besoin d’images ou tournage à étudier','À déterminer']}
 ],
 design:[
  {key:'designKind',label:'Quel est votre besoin ?',options:['Création ou évolution d’identité visuelle','Design d’interface','Supports de communication','Direction artistique','Plusieurs éléments / à déterminer']},
  {key:'designMood',label:'Style et supports souhaités',placeholder:'Ambiance, couleurs, références, usages…',max:550}
 ],
 other:[{key:'otherDetail',label:'Imaginez librement votre résultat idéal',placeholder:'Même si vous ne connaissez pas les termes techniques, décrivez votre idée.',max:650}]
};
const base=[
 {key:'activity',label:'Votre activité / secteur',placeholder:'Ex. cabinet d’architectes, industrie, commerce local…',max:180},
 {key:'audience',label:'À qui s’adresse le projet ?',placeholder:'Ex. clients professionnels, grand public…',max:250},
 {key:'objective',label:'Votre objectif principal',required:true,options:['Présenter mon entreprise ou mon activité','Gagner des clients ou des demandes de devis','Vendre en ligne','Expliquer ou valoriser un produit / service','Créer un nouvel outil ou service numérique','Améliorer mon image de marque','Autre / à définir ensemble']},
 {key:'description',label:'Décrivez votre idée et ce que vous souhaitez obtenir',required:true,placeholder:'Quel est votre besoin ? Qu’aimeriez-vous que le résultat change pour vous ?',max:2500,area:true,full:true}
];
const constraints=[
 {key:'stage',label:'Où en êtes-vous ?',options:['Simple idée','Projet en préparation','Projet déjà lancé / amélioration','Cahier des charges disponible','À définir']},
 {key:'assets',label:'Ce dont vous disposez déjà',options:['Logo / charte graphique','Textes, photos ou vidéos','Plans / fichiers 3D','Site ou application existants','Plusieurs éléments','Rien pour le moment']},
 {key:'budget',label:'Budget indicatif',options:['Moins de 500 €','500 – 1 500 €','1 500 – 3 000 €','3 000 – 6 000 €','Plus de 6 000 €','À définir avec le studio']},
 {key:'timeline',label:'Quand souhaitez-vous lancer le projet ?',options:['Dès que possible','Dans le mois','Dans 1 à 3 mois','Dans 3 mois ou plus','Échéance flexible / à définir']},
 {key:'references',label:'Liens et inspirations',placeholder:'Site actuel, références visuelles, projets qui vous plaisent…',area:true,max:800,full:true},
 {key:'constraints',label:'Contraintes ou besoins spécifiques',placeholder:'Ex. accessibilité, langues, intégrations, formats, échéance précise…',area:true,max:850,full:true}
];
const contacts=[
 {key:'nom',label:'Prénom et nom',required:true,auto:'name',max:120},
 {key:'email',label:'Adresse e-mail',required:true,type:'email',auto:'email',max:254},
 {key:'etablissement',label:'Entreprise / organisation',auto:'organization',max:180},
 {key:'telephone',label:'Téléphone',type:'tel',auto:'tel',max:40},
 {key:'contactPreference',label:'Comment préférez-vous être recontacté ?',options:['Par e-mail','Par téléphone','Visioconférence / rendez-vous à convenir'],full:true},
 {key:'messageComplement',label:'Un message pour le studio ?',area:true,full:true,max:1800,placeholder:'Ajoutez une précision, une question ou ce qui vous tient à cœur.'}
];
let step=0;
let state={types:[]};
let lastTrigger=null,submitting=false,complete=false;
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e};
function heading(title,help){
 const h=el('h2','',title);h.id='requestTitle';h.tabIndex=-1;content.append(h,el('p','step-intro',help));
}
function field(def,container,full=false){
 const label=el('label','field'+(def.full||full?' full':''));
 const caption=el('span','',def.label+' ');caption.append(el('small','',def.required?' *':'(facultatif)'));label.append(caption);
 const input=document.createElement(def.options?'select':def.area?'textarea':'input');
 input.name=def.key;input.id='field-'+def.key;input.required=!!def.required;
 if(def.options){
   const initial=el('option','','Sélectionner…');initial.value='';input.append(initial);
   def.options.forEach(o=>{const option=el('option','',o);option.value=o;input.append(option)});
 }else{
   if(!def.area)input.type=def.type||'text';
   if(def.max)input.maxLength=def.max;
   if(def.placeholder)input.placeholder=def.placeholder;
   if(def.auto)input.autocomplete=def.auto;
   if(def.area)input.rows=4;
 }
 input.value=state[def.key]||'';
 input.addEventListener('input',()=>{state[def.key]=input.value;clearValidation()});
 input.addEventListener('change',()=>{state[def.key]=input.value;clearValidation()});
 label.append(input);container.append(label);
}
function grid(defs,host=content,full=false){
 const g=el('div','field-grid');defs.forEach(d=>field(d,g,full));host.append(g);
}
function clearValidation(){validation.hidden=true;validation.textContent=''}
function showError(message,focus){validation.textContent=message;validation.hidden=false;focus?.focus()}
function dataRows(){
 const selected=types.filter(t=>state.types.includes(t.id));
 const rows=[['Type de projet',selected.map(t=>t.name).join(' | ')]];
 for(const item of [...base,...selected.flatMap(t=>details[t.id]),...constraints,contacts.find(d=>d.key==='contactPreference'),contacts.find(d=>d.key==='messageComplement')]){
   if(state[item.key]?.trim())rows.push([item.label,state[item.key].trim()]);
 }
 return rows;
}
function addSummary(){
 const summary=el('details','summary');summary.append(el('summary','','Relire mes réponses'));
 const dl=el('dl');
 dataRows().forEach(([label,value])=>dl.append(el('dt','',label),el('dd','',value)));
 summary.append(dl);content.append(summary);
}
function render(focus=true){
 clearValidation();note.hidden=true;note.textContent='';fallback.hidden=true;
 document.getElementById('copyFallback')?.remove();
 content.replaceChildren();actions.hidden=false;
 document.getElementById('stepName').textContent=names[step];
 document.getElementById('stepCount').textContent='Étape '+(step+1)+' sur '+names.length;
 const progress=document.querySelector('.progress-track');progress.setAttribute('aria-valuenow',String(step+1));progress.firstElementChild.style.width=((step+1)/names.length*100)+'%';
 previous.hidden=step===0;next.hidden=step===names.length-1;send.hidden=step!==names.length-1;
 if(step===0){
   heading('Quel projet imaginez-vous ?','Choisissez un ou plusieurs domaines. Le questionnaire s’adaptera à vos besoins.');
   const choices=el('div','choice-grid');types.forEach(t=>{
     const label=el('label','choice-card');const input=document.createElement('input');input.type='checkbox';input.name='projectType';input.value=t.id;input.checked=state.types.includes(t.id);
     input.addEventListener('change',()=>{if(input.checked)state.types=[...state.types,t.id];else state.types=state.types.filter(x=>x!==t.id);clearValidation()});
     const text=el('span');text.append(el('b','',t.name),el('small','',t.desc));label.append(input,text);choices.append(label)
   });content.append(choices);
 }else if(step===1){
   heading('Parlez-nous de votre activité.','Pour créer quelque chose qui vous ressemble, commençons par comprendre votre entreprise, votre public et vos ambitions.');
   grid(base);
 }else if(step===2){
   heading('Précisons votre idée.','Quelques questions adaptées à votre projet. Répondez à ce que vous savez déjà ; le reste se précisera ensemble.');
   for(const t of types.filter(t=>state.types.includes(t.id))){
     const section=el('section','detail-group');section.append(el('h3','',t.name));grid(details[t.id],section,true);content.append(section);
   }
 }else if(step===3){
   heading('Pensons à la réalisation.','Ces informations nous aident à vous proposer des options réalistes. Vous pouvez les laisser ouvertes si vous n’avez pas encore décidé.');
   grid(constraints);
 }else{
   heading('Faisons connaissance.','Laissez-nous vos coordonnées et, si vous le souhaitez, une dernière précision. Nous reviendrons vers vous avec une proposition adaptée.');
   grid(contacts);addSummary();
   const privacy=el('p','privacy');privacy.append('Vos réponses et coordonnées seront transmises au studio via FormSubmit pour traiter votre demande et préparer un devis. Ne partagez pas de données sensibles. ',Object.assign(el('a','','Confidentialité'),{href:'/confidentialite.html',target:'_blank',rel:'noopener'}),'.');
   content.append(privacy);
 }
 if(dialog.open&&focus){dialog.scrollTop=0;document.getElementById('requestTitle').focus({preventScroll:true})}
}
function valid(){
 if(step===0&&!state.types.length){showError('Sélectionnez au moins un type de projet, même si votre idée est encore ouverte.',content.querySelector('input'));return false}
 for(const input of content.querySelectorAll('input,textarea,select')){
   if(input.required&&!input.value.trim()){showError('Merci de renseigner les champs obligatoires.',input);return false}
   if(!input.checkValidity()){showError('Vérifiez le champ « '+input.closest('label').querySelector('span').textContent.trim()+' ».',input);return false}
 }
 return true;
}
function openDialog(trigger){
 if(dialog.open)return;
 lastTrigger=trigger||document.activeElement;
 if(complete){state={types:[]};step=0;complete=false}
 dialog.showModal();render();
}
document.querySelectorAll('a[href="#contact"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();openDialog(a)}));
dialog.querySelector('.dismiss').addEventListener('click',()=>{if(!submitting)dialog.close()});
dialog.addEventListener('click',e=>{if(e.target===dialog&&!submitting)dialog.close()});
dialog.addEventListener('cancel',e=>{if(submitting)e.preventDefault()});
dialog.addEventListener('close',()=>lastTrigger?.focus?.());
if(location.hash==='#contact')openDialog();
window.addEventListener('hashchange',()=>{if(location.hash==='#contact')openDialog()});
previous.addEventListener('click',()=>{if(!submitting&&step>0){step--;render()}});
next.addEventListener('click',()=>{if(valid()&&step<4){step++;render()}});
function showFallback(data){
 const rows=[['Nom',data.nom],['E-mail',data.email],['Téléphone',data.telephone],['Entreprise',data.etablissement],['Projet',data.offre],['Réponses',data.message]].filter(x=>x[1]).map(x=>x.join(' : ')).join('\n\n');
 fallback.href='mailto:elosiastudio@gmail.com?subject='+encodeURIComponent('Demande de projet Studio Elosia')+'&body='+encodeURIComponent(rows);
 fallback.hidden=false;
 document.getElementById('copyFallback')?.remove();
 const copy=el('button','secondary-button','Copier toutes mes réponses');copy.type='button';copy.id='copyFallback';
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(rows);copy.textContent='Réponses copiées ✓'}catch{copy.textContent='Copie indisponible : utilisez le courriel prérempli.'}};
 fallback.after(copy);
}
form.addEventListener('submit',async e=>{
 e.preventDefault();
 if(submitting)return;
 if(step!==4){if(valid()){step++;render()}return}
 if(!valid())return;
 // Read only chosen project-specific answers. Unselected branches never leave the browser.
 const rows=dataRows();
 const data={nom:state.nom.trim(),email:state.email.trim(),telephone:(state.telephone||'').trim(),etablissement:(state.etablissement||'').trim(),offre:rows[0][1],message:rows.slice(1).map(x=>x.join(' : ')).join('\n\n'),_honey:form.elements._honey.value};
 submitting=true;send.disabled=true;previous.disabled=true;dialog.querySelector('.dismiss').disabled=true;
 note.hidden=false;note.className='form-note';note.textContent='Transmission de votre demande…';fallback.hidden=true;document.getElementById('copyFallback')?.remove();
 try{
   const response=await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data),signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(24000):undefined});
   const result=await response.json();
   if(!response.ok||result.success!==true)throw new Error('Transmission non confirmée');
   complete=true;state={types:[]};content.replaceChildren();actions.hidden=true;
   document.getElementById('stepName').textContent='Demande transmise';
   const wrap=el('div','success-panel');const heading=el('h2','','Merci pour votre confiance.');heading.id='requestTitle';heading.tabIndex=-1;
   wrap.append(heading,el('p','','Votre demande a été acceptée par notre service de messagerie. Nous reviendrons vers vous pour échanger sur votre projet et vous proposer des options et un devis personnalisé.'));
   const close=el('button','next-button','Retour au studio ↗');close.type='button';close.onclick=()=>dialog.close();wrap.append(close);content.append(wrap);note.hidden=true;heading.focus();dialog.scrollTop=0;
 }catch{
   note.className='form-note error';note.textContent='L’envoi n’a pas pu être confirmé. Vos réponses sont conservées ici : réessayez, ou ouvrez le courriel prérempli et envoyez-le depuis votre messagerie.';showFallback(data);note.scrollIntoView({block:'nearest'});
 }finally{submitting=false;send.disabled=false;previous.disabled=false;dialog.querySelector('.dismiss').disabled=false}
});
render(false);
