import { deliver } from '../lib/contact-mail.js'
import { QueueClient } from '@vercel/queue'
import { get, put } from '@vercel/blob'

const queue = new QueueClient({ region:'cdg1' })
async function save(path, record, etag) {
  // Garder la date d'expiration proche de celle de l'enregistrement initial.
  const ttlDays = Math.max(1, 30 - Math.floor((Date.now() - Date.parse(record.createdAt)) / 86400000))
  return put(path, JSON.stringify(record), {
    access:'private', contentType:'application/json', ttlDays,
    addRandomSuffix:false, allowOverwrite:true, ifMatch:etag,
    abortSignal:AbortSignal.timeout(6000)
  })
}

export async function notify({ id }, meta) {
  if (typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id)) throw new Error('Invalid event')
  const folder = process.env.VERCEL_ENV === 'production' ? 'demandes' : 'tests'
  const path = folder + '/' + id + '.json'
  const file = await get(path, { access:'private', useCache:false, abortSignal:AbortSignal.timeout(6000) })
  if (!file || file.statusCode !== 200) throw new Error('Unavailable record')
  const record = await new Response(file.stream).json()
  if (record.status === 'accepted') return
  if (record.status === 'sending' && record.leaseUntil > Date.now()) throw new Error('Busy')

  // Une seule livraison à la fois, même si deux événements arrivent ensemble.
  const lock = await save(path, {
    ...record, status:'sending', leaseUntil:Date.now() + 210000, attempts:meta.deliveryCount
  }, file.blob.etag)
  const { nom, email, projet, reference, createdAt } = record
  const fields = { reference, nom, email, projet, createdAt, attempts:meta.deliveryCount }
  let status = 0
  try {
    const result = await deliver(fields)
    status = result.status
    if (result.accepted !== true) throw new Error('Unconfirmed')
  } catch {
    console.warn('Contact notification pending', status, meta.deliveryCount)
    await save(path, {...fields, status:'pending', lastHttpStatus:status}, lock.etag)
    throw new Error('Unconfirmed')
  }
  await save(path, {...fields, status:'accepted', acceptedAt:new Date().toISOString()}, lock.etag)
  console.info('Contact notification accepted', meta.deliveryCount)
}

export default queue.handleNodeCallback(notify, {
  visibilityTimeoutSeconds:220,
  retry: (error, meta) => {
    console.warn('Contact retry', error.name, meta.deliveryCount)
    return { afterSeconds:Math.min(21600, 60 * 2 ** (meta.deliveryCount - 1)) }
  }
})
