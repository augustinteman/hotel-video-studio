const recipient='elosiastudio@gmail.com';
const offers=new Set(['Film signature','Site vivant','Univers complet','Je ne sais pas encore']);
const limits={nom:120,email:254,telephone:40,etablissement:180,offre:100,message:4000};
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({success:false});}
 const origin=req.headers.origin;
 const allowed=new Set(['https://www.elosiastudio.com','https://elosiastudio.com','https://studioelosia.vercel.app',process.env.VERCEL_URL&&'https://'+process.env.VERCEL_URL]);
 if(origin&&!allowed.has(origin))return res.status(403).json({success:false});
 if(Number(req.headers['content-length']||0)>20000)return res.status(413).json({success:false});
 let body=req.body;
 try{if(typeof body==='string')body=JSON.parse(body)}catch{return res.status(400).json({success:false})}
 if(!body||typeof body!=='object'||Array.isArray(body))return res.status(400).json({success:false});
 if(body._honey)return res.status(400).json({success:false});
 const clean={};
 for(const [k,max] of Object.entries(limits)){const value=body[k]??'';if(typeof value!=='string'||value.length>max)return res.status(400).json({success:false});clean[k]=value.trim()}
 if(!clean.nom||!clean.message||!offers.has(clean.offre)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(clean.email)||/[\r\n]/.test(clean.email))return res.status(400).json({success:false});
 try{
  const result=await fetch('https://formsubmit.co/ajax/'+recipient,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json','Referer':'https://www.elosiastudio.com/','Origin':'https://www.elosiastudio.com'},body:JSON.stringify({...clean,_subject:'Nouvelle demande Studio Elosia',_template:'table',_replyto:clean.email}),signal:AbortSignal.timeout(16000)});
  if(!result.ok){console.warn('Contact provider HTTP',result.status);return res.status(502).json({success:false})}
  const payload=await result.json();
  const msg=String(payload?.message??'');
  if(!(payload?.success===true||payload?.success==='true')||/activat|confirm your|verify your|captcha|spam/i.test(msg)){
   console.warn('Contact provider rejection',/activat|confirm your|verify your/i.test(msg)?'activation':/captcha|spam/i.test(msg)?'filter':'other');
   return res.status(502).json({success:false});
  }
  return res.status(200).json({success:true});
 }catch(error){console.warn('Contact provider failure',error instanceof SyntaxError?'invalid JSON':error?.name==='TimeoutError'?'timeout':'network');return res.status(502).json({success:false})}
}
