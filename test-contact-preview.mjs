import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {get,list} from '@vercel/blob'
import handler from './api/contact.js'
if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'fix/contact-durable-paris') {
 const prior = await list({prefix:'tests/23bfc7d989',limit:1})
 if(prior.blobs.length) {
   const saved = await get(prior.blobs[0].pathname,{access:'private', useCache:false})
   const data = await new Response(saved.stream).json()
   console.log('CONTACT_PRIOR', data.status, data.attempts, data.lastHttpStatus)
 }
 console.log('CONTACT_SCOPE',Boolean(process.env.VERCEL_DEPLOYMENT_ID))
 const fields={nom:'Studio Elosia — Test interne',email:'elosiastudio@gmail.com',projet:'Vérification de la file d’attente et de la réception. Aucune réponse nécessaire.'}
 const submissionId=randomUUID()
 const id=createHash('sha256').update(JSON.stringify([submissionId,fields])).digest('hex')
 const req={method:'POST',headers:{origin:'https://'+process.env.VERCEL_URL,'content-type':'application/json'},body:{...fields,submissionId}}
 const res={setHeader(){},status(s){this.s=s;return this},json(b){this.b=b}}
 for(const attempt of [1,2]){
   const t=Date.now()
   await handler(req,res)
   console.log('CONTACT_CHECK',attempt,Date.now()-t,res.s,res.b.code||res.b.reference)
   const file=await get('tests/'+id+'.json',{access:'private', useCache:false})
   assert.equal(file?.statusCode,200)
   const stored=await new Response(file.stream).json()
   assert.equal(stored.projet,fields.projet)
   assert.equal(stored.email,fields.email)
   console.log('CONTACT_STORAGE_OK',stored.reference,stored.status)
   assert.equal(res.s,202)
   assert.equal(res.b.reference,stored.reference)
 }
}