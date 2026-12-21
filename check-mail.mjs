import { list, get, put } from '@vercel/blob'
import { deliver } from './lib/contact-mail.js'
if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'fix/notification-studio') {
  // Seul le message de recette du 21 décembre est éligible.
  const entries = await list({prefix:'demandes/21c932b0ce',limit:2})
  if(entries.blobs.length !== 1) throw new Error('Missing test')
  const path = entries.blobs[0].pathname
  const file = await get(path,{access:'private', useCache:false})
  const record=await new Response(file.stream).json()
  if(record.reference!=='21C932B0CE' || record.nom!=='Test interne Studio Elosia' ||
     record.email!=='elosiastudio@gmail.com' || record.projet!=='Vérification technique de l’enregistrement serveur et de la relance. Aucune réponse nécessaire.') throw new Error('Mismatched test')
  if(record.status === 'pending' && record.lastHttpStatus===403) {
    const ok=await deliver(record)
    if(!ok.accepted) throw new Error('Test mail refused')
    const { lastHttpStatus, ...rest } = record
    await put(path,JSON.stringify({...rest,status:'accepted',acceptedAt:new Date().toISOString(),attempts:record.attempts+1}),
      {access:'private',contentType:'application/json',ttlDays:30,addRandomSuffix:false,allowOverwrite:true,ifMatch:file.blob.etag})
    console.log('CONTACT_TEST_RECOVERED',record.reference)
  }
}